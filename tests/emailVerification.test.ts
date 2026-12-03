import assert from 'node:assert/strict';
import test from 'node:test';
import { createVerificationHandler } from '../supabase/functions/publishing-verification/handler.ts';

const subject = '00000000-0000-4000-8000-000000000001';
const session = '00000000-0000-4000-8000-000000000002';
const verifiedMailbox = 'publishing-fixture@example.test';
const base = 'https://auth.example.test';
const origin = 'https://x1.example.test';
const config = { url:base, publishableKey:'fixture-public', serviceKey:'fixture-service', mailKey:'fixture-mail', from:'x1@example.test', pepper:'dc'.repeat(32), origin };
const token = 'header.' + Buffer.from(JSON.stringify({sub:subject,session_id:session,role:'authenticated'})).toString('base64url') + '.signature';
const post = (data:object, bearer = token, site = origin) => new Request(origin, {
  method:'POST', headers:{ Authorization:'Bearer ' + bearer, Origin:site }, body:JSON.stringify(data),
});

test('mail delivery sends only to the trusted address and verifies a separate MAC', async () => {
  let digest = '';
  let code = '';
  let nonce = '';
  let checkedUser = false;
  const handler = createVerificationHandler(config, async (url, request) => {
    const headers = new Headers(request?.headers);
    if (String(url).endsWith('/auth/v1/user')) {
      assert.equal(headers.get('Authorization'),'Bearer ' + token);
      checkedUser = true;
      return Response.json({id:subject});
    }
    const body = JSON.parse(String(request?.body));
    assert.equal(checkedUser,true);
    if (String(url) === 'https://api.resend.com/emails') {
      assert.deepEqual(body.to,[verifiedMailbox]);
      assert.equal(headers.get('Authorization'),'Bearer ' + config.mailKey);
      code = body.text.match(/\b\d{6}\b/)[0];
      return Response.json({id:'fixture-message'});
    }
    assert.equal(headers.get('Authorization'),'Bearer ' + config.serviceKey);
    assert.equal(body.auth_session,session);
    if (body.operation === 'reserve') {
      assert.match(body.mac,/^[\da-f]{64}$/);
      digest = body.mac;
      nonce = body.challenge;
      return Response.json({status:'reserved',mailbox:verifiedMailbox});
    }
    assert.equal(body.challenge,nonce);
    if (body.operation === 'verify') {
      assert.equal(body.code,undefined);
      return Response.json({status:body.mac === digest ? 'verified' : 'invalid'});
    }
    return Response.json({status:'delivered'});
  });
  const sent = await handler(post({action:'send',email:'other@example.test'}));
  assert.equal(sent.status,200);
  const envelope = await sent.json();
  assert.deepEqual(envelope,{challenge:nonce,expiresIn:300,resendAfter:60});
  const wrong = code === '000000' ? '000001' : '000000';
  assert.equal((await handler(post({action:'verify',challenge:nonce,code:wrong}))).status,400);
  assert.deepEqual(await (await handler(post({action:'verify',challenge:nonce,code}))).json(),{verified:true});
});

test('unconfigured delivery, off-origin and rejected credentials have no side effects', async () => {
  let calls = 0;
  const network = async () => { calls++; return new Response(null,{status:401}); };
  assert.equal((await createVerificationHandler({...config,mailKey:''},network)(post({action:'send'}))).status,503);
  const handler = createVerificationHandler(config,network);
  assert.equal((await handler(post({action:'send'},token,'https://elsewhere.example.test'))).status,403);
  assert.equal((await handler(post({action:'send'},''))).status,401);
  assert.equal(calls,0);
  assert.equal((await handler(post({action:'send'}))).status,401);
  assert.equal(calls,1);
});

test('failed provider delivery is cancelled and the provider response stays private', async () => {
  const operations: string[] = [];
  const handler = createVerificationHandler(config,async (url,request) => {
    if (String(url).endsWith('/auth/v1/user')) return Response.json({id:subject});
    if (String(url).startsWith('https://api.resend.com')) return Response.json({detail:'private provider information'},{status:422});
    const {operation} = JSON.parse(String(request?.body));
    operations.push(operation);
    return operation === 'reserve'
      ? Response.json({status:'reserved',mailbox:verifiedMailbox})
      : Response.json({status:'cancelled'});
  });
  const response = await handler(post({action:'send'}));
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{code:'verification_delivery'});
  assert.deepEqual(operations,['reserve','cancel']);
});

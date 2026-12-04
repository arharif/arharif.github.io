import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const admin = '00000000-0000-4000-8000-000000000001';
const member = '00000000-0000-4000-8000-000000000002';
const adminSession = '00000000-0000-4000-8000-000000000003';
const memberSession = '00000000-0000-4000-8000-000000000004';
const factor = '00000000-0000-4000-8000-000000000005';
const second = '00000000-0000-4000-8000-000000000006';
const secondSession = '00000000-0000-4000-8000-000000000007';
const secondFactor = '00000000-0000-4000-8000-000000000008';
const item = '00000000-0000-4000-8000-000000000009';
const objectName = item + '.webp';
const collection = '00000000-0000-4000-8000-000000000010';

const publish = "insert into content(slug,title,content_type,body,status) values('approved-story','Submission','article','Draft body','draft')";

test('IAM migration enforces live sessions, role isolation, bound TOTP, inactivity and protected editorial objects', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth;
      create function auth.jwt() returns jsonb language sql stable as
        $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
      create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt()->>'sub')::uuid $$;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,banned_until timestamptz,is_anonymous bool,encrypted_password text);
      create table auth.identities(user_id uuid, provider text, identity_data jsonb);
      create table auth.mfa_factors(id uuid primary key,user_id uuid,status text,factor_type text,created_at timestamptz);
      create table auth.sessions(id uuid primary key,user_id uuid,aal text,factor_id uuid,created_at timestamptz,not_after timestamptz);
      create table auth.mfa_amr_claims(session_id uuid,authentication_method text,updated_at timestamptz);
      create schema storage;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(bucket_id text,name text);
      alter table storage.objects enable row level security;
      grant usage on schema auth,storage to anon,authenticated;
      insert into auth.users values ('${admin}','x731072000@gmail.com',now(),null,false,'isolated-fixture-verifier'),
        ('${member}','member@example.test',now(),null,false,'isolated-member-verifier');
      insert into auth.sessions values ('${adminSession}','${admin}','aal1',null,now(),null), ('${memberSession}','${member}','aal2',null,now(),null);
    `);
    const baseline = await readFile(new URL('../docs/supabase.sql', import.meta.url),'utf8');
    await db.exec(baseline.replaceAll('<OWNER_UUID>',admin).replace(/create extension[^;]+;/gi,'')
      .replace(/create trigger[^;]+extensions\.moddatetime\(updated_at\);/gi,''));
    await db.exec(`create policy "previous email grant" on public.content for all to authenticated
      using ((auth.jwt()->>'email') = 'x731072000@gmail.com')
      with check ((auth.jwt()->>'email') = 'x731072000@gmail.com');`);
    const migration = await readFile(new URL('../supabase/migrations/20261203024449_x1_iam_preserve_legacy_policies.sql',import.meta.url),'utf8');
    await db.exec('begin; ' + migration + ' commit;');
    const followup = await readFile(new URL('../supabase/migrations/20261203103511_x1_publishing_identity_and_media.sql',import.meta.url),'utf8');
    await db.exec('begin; ' + followup + ' commit;');
    await db.exec(`
      insert into x1_private.publishing_identities values(1,'x731072000@gmail.com'),(2,'second@example.test');
      insert into auth.users values ('${second}','second@example.test',null,null,false,'isolated-second-verifier');
      insert into auth.identities select id,'email',jsonb_build_object('email',email) from auth.users;
    `);
    assert.deepEqual((await db.query("select x1_private.authorize_publishing_identity('second@example.test') as allowed")).rows,[{allowed:false}]);
    await db.exec(`update auth.users set email_confirmed_at=now() where id='${second}'`);
    assert.deepEqual((await db.query("select x1_private.authorize_publishing_identity('second@example.test') as allowed")).rows,[{allowed:true}]);
    assert.deepEqual((await db.query("select x1_private.authorize_publishing_identity('member@example.test') as allowed")).rows,[{allowed:false}]);
    assert.equal((await db.query("select policyname from pg_policies where policyname='previous email grant' and qual ilike '%@gmail.com%'")).rows.length,0);
    await db.exec(`grant select,insert,update,delete on all tables in schema public to anon,authenticated;
      grant select,insert,update,delete on storage.objects to anon,authenticated;
      insert into content(slug,title,content_type,body,status,cover_image_url) values
      ('public','Public','article','Public','published',null),('private','Private','article','Draft','draft','https://x1.example/storage/v1/object/x1-editorial/private.webp');
      insert into storage.objects values('x1-editorial','private.webp');`);
    async function login(user: string, session: string, aal: string) {
      await db.exec('reset role; set role authenticated');
      await db.query("select set_config('request.jwt.claims',$1,false)", [JSON.stringify({sub:user, session_id:session, aal, user_metadata:{role:'administrator'}})]);
    }
    const access = async () => (await db.query<{access:{role:string,publishing:boolean}}>('select x1_account_access() as access')).rows[0].access;
    const activate = async () => (await db.query<{ok:boolean}>('select x1_touch_privileged_session() as ok')).rows[0].ok;
    const visible = async () => (await db.query('select slug from content order by slug')).rows;
    await login(member, memberSession, 'aal2');
    assert.deepEqual(await access(),{role:'registered',publishing:false});
    assert.deepEqual(await visible(),[{slug:'public'}]);
    assert.equal((await db.query('select * from storage.objects')).rows.length,0);
    assert.equal(await activate(),false);
    await assert.rejects(db.exec(publish),{code:'42501'});
    await assert.rejects(db.exec(`select x1_private.set_access('${member}','administrator',false)`),{code:'42501'});
    await login(admin, adminSession, 'aal1');
    assert.deepEqual(await access(),{role:'administrator',publishing:false});
    assert.equal(await activate(),false);
    await assert.rejects(db.exec(publish),{code:'42501'});
    await db.exec(`reset role;
      insert into auth.mfa_factors values('${factor}','${admin}','verified','totp',now());
      update auth.sessions set aal='aal2',factor_id='${factor}' where id='${adminSession}';
      insert into auth.mfa_amr_claims values('${adminSession}','totp',now()),('${adminSession}','recovery',now());`);
    await login(admin, adminSession, 'aal2');
    assert.equal(await activate(),false, 'Recovery plus a newly enrolled factor cannot open publishing');
    await db.exec(`reset role; insert into auth.mfa_amr_claims values('${adminSession}','password',now());
       update auth.users set encrypted_password='changed-verifier' where id='${admin}'`);
    await login(admin, adminSession, 'aal2');
    assert.equal(await activate(),false, 'A changed password cannot use the initial authenticator authorization');
    await db.exec(`reset role; update auth.users set encrypted_password='isolated-fixture-verifier' where id='${admin}'`);
    await login(admin, adminSession, 'aal2');
    assert.equal(await activate(),true);
    assert.deepEqual(await access(),{role:'administrator',publishing:true,factor_id:factor});
    assert.equal((await db.query('select * from storage.objects')).rows.length,1);
    await db.exec(publish);
    await db.exec(`reset role; insert into storage.objects values('x1-editorial','${objectName}')`);
    await login(admin,adminSession,'aal2');
    await db.exec(`
      insert into public.collections(id,slug,title,universe) values('${collection}','fixture-series','Fixture Series','professional');
      insert into public.content(id,slug,title,content_type,status,body,collection_ids)
        values('${item}','fixture-cover','Fixture Cover','blog','draft','![cover](https://example.test/storage/v1/object/x1-editorial/${objectName})',array['${collection}']);
    `);
    assert.equal((await db.query(`select collection_id from public.content_collections where content_id='${item}'`)).rows.length,1);
    assert.equal((await db.query(`delete from public.collections where id='${collection}' returning id`)).rows.length,0);
    assert.equal((await db.query(`delete from storage.objects where name='${objectName}' returning name`)).rows.length,0);
    await db.exec(`update public.content set body='',collection_ids=array[]::text[] where id='${item}'`);
    assert.equal((await db.query(`delete from public.collections where id='${collection}' returning id`)).rows.length,1);
    assert.equal((await db.query(`delete from storage.objects where name='${objectName}' returning name`)).rows.length,1);
    await db.exec("reset role; update x1_private.privileged_sessions set last_activity_at=now()-interval '16 minutes'");
    await login(admin, adminSession, 'aal2');
    assert.equal((await access()).publishing,false);
    assert.equal(await activate(),false);
    await db.exec(`reset role; select x1_private.set_access('${admin}','registered',false); select x1_private.set_access('${member}','registered',true);`);
    await login(admin, adminSession, 'aal2');
    assert.deepEqual(await access(),{role:'expired',publishing:false});
    await login(member, memberSession, 'aal2');
    assert.deepEqual(await access(),{role:'suspended',publishing:false});
    await db.exec(`reset role; delete from auth.sessions where id='${adminSession}';`);
    await login(admin, adminSession, 'aal2');
    assert.deepEqual(await access(),{role:'expired',publishing:false});

    await db.exec(`reset role;
      insert into auth.mfa_factors values('${secondFactor}','${second}','verified','totp',now());
      insert into auth.sessions values ('${secondSession}','${second}','aal2','${secondFactor}',now(),null);
      insert into auth.mfa_amr_claims values('${secondSession}','password',now()),('${secondSession}','totp',now());
    `);
    await login(second,secondSession,'aal2');
    assert.equal(await activate(),true);
    assert.deepEqual(await access(),{role:'administrator',publishing:true,factor_id:secondFactor});
    assert.equal((await db.query('select x1_revoke_privileged_session() as revoked')).rows[0].revoked,true);
    assert.equal(await activate(),false);
    await db.exec(`reset role; update auth.users set email='changed@example.test' where id='${second}'`);
    await login(second,secondSession,'aal2');
    assert.deepEqual(await access(),{role:'expired',publishing:false});
    await assert.rejects(db.exec(publish),{code:'42501'});

    const emailMigration = await readFile(new URL('../supabase/migrations/20261203162749_x1_publishing_email_verification.sql',import.meta.url),'utf8');
    await db.exec('reset role; begin; ' + emailMigration + ' commit;');
    const emailSession = '00000000-0000-4000-8000-000000000011';
    const recoverySession = '00000000-0000-4000-8000-000000000012';
    const newSession = '00000000-0000-4000-8000-000000000013';
    const nonce = '00000000-0000-4000-8000-000000000014';
    const replacement = '00000000-0000-4000-8000-000000000015';
    const mac = 'fa'.repeat(32);
    const incorrect = 'ab'.repeat(32);

    await db.exec(`
      update auth.users set email='second@example.test' where id='${second}';
      select x1_private.authorize_publishing_identity('second@example.test');
      insert into auth.sessions values ('${emailSession}','${second}','aal1',null,now(),null),
        ('${recoverySession}','${second}','aal1',null,now(),null), ('${newSession}','${second}','aal1',null,now(),null);
      insert into auth.mfa_amr_claims values ('${emailSession}','password',now()),('${recoverySession}','recovery',now()),
        ('${newSession}','password',now());
    `);
    const verifyStep = (op: string, session = emailSession, digest?: string, state = nonce, subject = second) =>
      db.query<{result:{status:string;mailbox?:string}}>(
        'select x1_publishing_email_step($1,$2,$3,$4,$5) as result', [op,subject,session,state,digest ?? null],
      ).then(value => value.rows[0].result);
    await login(second,emailSession,'aal1');
    assert.equal(await activate(), false);
    await assert.rejects(verifyStep('reserve',emailSession,mac),{code:'42501'});
    await assert.rejects(db.exec(publish),{code:'42501'});
    assert.deepEqual(await visible(),[{slug:'public'}]);
    await db.exec('reset role; set role service_role');
    assert.equal((await verifyStep('reserve',memberSession,mac,nonce,member)).status,'denied');
    assert.equal((await verifyStep('reserve',recoverySession,mac)).status,'denied');
    assert.deepEqual(await verifyStep('reserve',emailSession,mac),{status:'reserved',mailbox:'second@example.test'});
    assert.equal((await verifyStep('reserve',newSession,mac,replacement)).status,'rate');
    assert.equal((await verifyStep('verify',emailSession,mac)).status,'invalid','Delivery must succeed before checking a code');
    assert.equal((await verifyStep('delivered')).status,'delivered');
    assert.equal((await verifyStep('verify',newSession,mac)).status,'invalid');
    for (let attempt = 0; attempt < 5; attempt++) {
      assert.equal((await verifyStep('verify',emailSession,incorrect)).status,'invalid');
    }
    assert.equal((await verifyStep('verify',emailSession,mac)).status,'rate');
    await db.exec("reset role; update x1_private.email_challenges set expires_at=now()-interval '1 second', last_sent_at=now()-interval '61 seconds'");
    await db.exec('set role service_role');
    assert.equal((await verifyStep('verify',emailSession,mac)).status,'invalid');
    assert.equal((await verifyStep('reserve',emailSession,mac,replacement)).status,'reserved');
    assert.equal((await verifyStep('delivered',emailSession,undefined,replacement)).status,'delivered');
    const double = await Promise.all([
      verifyStep('verify',emailSession,mac,replacement),
      verifyStep('verify',emailSession,mac,replacement),
    ]);
    assert.deepEqual(double.map(value => value.status).sort(),['denied','verified']);
    await login(second,newSession,'aal1');
    assert.equal((await access()).publishing,false);
    await login(second,emailSession,'aal1');
    assert.equal((await access()).publishing,true);
    assert.equal((await db.query('select * from storage.objects')).rows.length,1);
    assert.equal(await activate(),true);
    await db.exec("update content set title='Email-verified draft' where slug='approved-story'");
    await db.exec("reset role; update x1_private.email_sessions set last_activity_at=now()-interval '16 minutes'");
    await login(second,emailSession,'aal1');
    assert.equal(await activate(),false);
    assert.equal((await access()).publishing,false);
    await db.exec(`reset role;
      update x1_private.email_challenges set last_sent_at=now()-interval '61 seconds';
      update x1_private.email_sessions set last_activity_at=now();
    `);
    await login(second,emailSession,'aal1');
    assert.equal((await db.query('select x1_revoke_privileged_session() as revoked')).rows[0].revoked,true);
    assert.equal((await access()).publishing,false);
    assert.equal(await activate(),false);

    await db.exec("reset role; select x1_private.require_publishing_rotation('second@example.test'); set role service_role");
    assert.equal((await verifyStep('reserve',newSession,mac)).status,'denied');
    await db.exec(`reset role;
      update auth.users set encrypted_password='rotated-isolated-credential' where id='${second}';
      update auth.sessions set created_at=clock_timestamp() where id='${newSession}';
      set role service_role;
    `);
    assert.equal((await verifyStep('reserve',newSession,mac)).status,'reserved');
    assert.equal((await verifyStep('delivered',newSession)).status,'delivered');
    assert.equal((await verifyStep('verify',newSession,mac)).status,'verified');
    await login(second,newSession,'aal1');
    assert.equal((await access()).publishing,true);
    await db.exec(`reset role; update auth.users set encrypted_password='another-new-credential' where id='${second}';`);
    await login(second,newSession,'aal1');
    assert.equal((await access()).publishing,false);
    await db.exec("reset role; alter table auth.users add column phone text; alter table auth.users add column phone_confirmed_at timestamptz;");
    const nativeMigration = await readFile(new URL('../supabase/migrations/20261203180942_x1_native_email_otp_publishing.sql',import.meta.url),'utf8');
    await db.exec("alter table auth.sessions add column oauth_client_id uuid;");
    await db.exec(nativeMigration);
    const emailOtp = '00000000-0000-4000-8000-000000000016';
    const phoneOtp = '00000000-0000-4000-8000-000000000017';
    const passwordOtp = '00000000-0000-4000-8000-000000000018';
    const preempted = '00000000-0000-4000-8000-000000000019';
    const otherOtp = '00000000-0000-4000-8000-000000000020';
    await db.exec(`
      update auth.users set encrypted_password=null where id='${second}';
      delete from x1_private.accounts where user_id='${second}';
      select x1_private.set_access('${member}','registered',false);
      insert into auth.sessions(id,user_id,aal,factor_id,created_at,not_after) values
        ('${emailOtp}','${second}','aal1',null,clock_timestamp(),null),
        ('${phoneOtp}','${second}','aal1',null,clock_timestamp(),null),
        ('${passwordOtp}','${second}','aal1',null,clock_timestamp(),null),
        ('${preempted}','${second}','aal1',null,clock_timestamp(),null),
        ('${otherOtp}','${member}','aal1',null,clock_timestamp(),null);
      insert into auth.mfa_amr_claims values
        ('${emailOtp}','otp',now()),('${phoneOtp}','otp',now()),
        ('${passwordOtp}','password',now()),('${passwordOtp}','otp',now()),
        ('${preempted}','otp',now()),('${otherOtp}','otp',now());
      set role service_role;
    `);
    await assert.rejects(verifyStep('reserve', emailOtp, mac), {code:'42501'});
    await login(second, newSession, 'aal1');
    assert.equal(await activate(), false, 'Custom verification sessions are retired');
    await login(second, secondSession, 'aal2');
    assert.equal(await activate(), false, 'Previously enrolled factors cannot activate Studio');
    await login(second, passwordOtp, 'aal1');
    assert.equal(await activate(), false, 'OTP markers mixed with password authentication do not qualify');
    await login(member, otherOtp, 'aal1');
    assert.equal(await activate(), false);
    assert.deepEqual(await visible(), [{slug:'public'}]);
    await db.exec(`reset role;
      update auth.users set phone='15550100001',phone_confirmed_at=now() where id='${second}';
    `);
    await login(second, phoneOtp, 'aal1');
    assert.equal(await activate(), false, 'SMS cannot open Publishing Studio');
    await db.exec(`reset role; update auth.users set phone=null,phone_confirmed_at=null where id='${second}'`);
    await login(second, emailOtp, 'aal1');
    assert.deepEqual(await access(),{role:'registered',publishing:false});
    assert.equal((await db.query('select * from storage.objects')).rows.length,0);
    assert.equal(await activate(),true);
    assert.deepEqual(await access(),{role:'administrator',publishing:true});
    assert.equal((await db.query('select * from storage.objects')).rows.length,1);
    await db.exec("update content set title='Native OTP draft' where slug='approved-story'");
    assert.equal((await db.query<{title:string}>("select title from content where slug='approved-story'")).rows[0].title,"Native OTP draft");
    await login(second, preempted, 'aal1');
    assert.equal((await db.query('select x1_revoke_privileged_session() as revoked')).rows[0].revoked,true);
    assert.equal(await activate(), false);

    await db.exec("reset role; update x1_private.privileged_sessions set last_activity_at=now()-interval '16 minutes'");
    await login(second,emailOtp,'aal1');
    assert.equal(await activate(),false);
    assert.equal((await access()).publishing,false);
    await db.exec('reset role');
    const passwordMigration = await readFile(new URL('../supabase/migrations/20261203220623_x1_publishing_password_and_email.sql',import.meta.url),'utf8');
    await db.exec("alter table auth.users add column recovery_sent_at timestamptz;");
    await db.exec(passwordMigration);
    const freshPassword = '00000000-0000-4000-8000-000000000021';
    const freshCode = '00000000-0000-4000-8000-000000000022';
    await db.exec(`
      insert into auth.sessions(id,user_id,aal,created_at) values ('${freshPassword}','${second}','aal1',clock_timestamp());
      insert into auth.mfa_amr_claims values ('${freshPassword}','password',clock_timestamp());
    `);
    const begin = async () => (await db.query<{proof:string | null}>('select x1_begin_publishing_email() as proof')).rows[0].proof;
    const finish = async (proof: string) => (await db.query<{ok:boolean}>('select x1_finish_publishing_email($1) as ok',[proof])).rows[0].ok;
    await login(second, emailOtp, 'aal1');
    assert.equal(await begin(), null, 'An email session cannot produce a password proof');
    assert.equal(await activate(), false, 'Existing email-only sessions cannot regain publishing');
    await login(second, freshPassword, 'aal1');
    assert.equal(await activate(), false, 'A password session alone cannot publish');
    const proof = await begin();
    assert.ok(proof);
    assert.equal(await begin(), null, 'A new resend proof has a cooldown');
    await login(member, otherOtp, 'aal1');
    assert.equal(await finish(proof),false);
    await db.exec(`reset role;
      update auth.users set recovery_sent_at=clock_timestamp()-interval '6 minutes' where id='${second}';
      insert into auth.sessions(id,user_id,aal,created_at) values ('${freshCode}','${second}','aal1',clock_timestamp());
      insert into auth.mfa_amr_claims values ('${freshCode}','otp',clock_timestamp());
    `);
    await login(second, freshCode, 'aal1');
    assert.equal(await finish(proof),false, 'A code issued before password proof cannot publish');
    await db.exec(`reset role;
      update auth.users set recovery_sent_at=clock_timestamp() where id='${second}';
      update auth.sessions set created_at=clock_timestamp() where id='${freshCode}';
    `);
    await login(second, freshCode, 'aal1');
    assert.equal((await db.query('select x1_can_set_publishing_password() as allowed')).rows[0].allowed,true);
    assert.equal(await finish(proof),true);
    assert.equal(await finish(proof),false, 'Password proofs are single use');
    assert.equal(await activate(),true);
    assert.equal((await access()).publishing,true);
    await db.exec('reset role');
    const finalMigration = await readFile(new URL('../supabase/migrations/20261204095429_x1_native_email_studio_access.sql', import.meta.url), 'utf8');
    await db.exec(finalMigration);
    const openPublishing = async () => (await db.query<{ok:boolean}>('select x1_activate_publishing_email() as ok')).rows[0].ok;
    await login(second, freshPassword, 'aal1');
    assert.equal(await openPublishing(), false, 'Password sessions cannot activate the email-only gate');
    await assert.rejects(db.query('select x1_begin_publishing_email()'), { code: '42501' });
    await login(member, otherOtp, 'aal1');
    assert.equal(await openPublishing(), false, 'Unapproved native email sessions cannot activate');
    await login(second, freshCode, 'aal1');
    assert.equal(await openPublishing(), false, 'Superseded privileged sessions require a new code');
    const newOtp = '00000000-0000-4000-8000-000000000023';
    await db.exec(`reset role;
      update auth.users set recovery_sent_at=clock_timestamp()-interval '6 minutes' where id='${second}';
      insert into auth.sessions(id,user_id,aal,created_at) values ('${newOtp}','${second}','aal1',clock_timestamp());
      insert into auth.mfa_amr_claims values ('${newOtp}','otp',clock_timestamp());
    `);
    await login(second, newOtp, 'aal1');
    assert.equal(await activate(), false, 'Touch cannot grant a publishing session');
    assert.equal(await openPublishing(), false, 'Old email issuance is denied');
    await db.exec(`reset role;
      update auth.users set recovery_sent_at=clock_timestamp() where id='${second}';
      update auth.sessions set created_at=clock_timestamp() where id='${newOtp}';
    `);
    await login(second, newOtp, 'aal1');
    assert.equal(await openPublishing(), true);
    assert.equal((await access()).publishing, true);
    assert.equal(await activate(), true);
    await db.exec('select x1_revoke_privileged_session()');
    assert.equal(await openPublishing(), false, 'Revoked publishing grants cannot be issued again');
    await db.exec('reset role');
    const pairedMigration = await readFile(new URL('../supabase/migrations/20261204114317_x1_require_password_before_publishing_email.sql', import.meta.url), 'utf8');
    await db.exec(pairedMigration);
    await login(second, newOtp, 'aal1');
    assert.equal((await access()).publishing, false);
    await assert.rejects(openPublishing(), { code: '42501' });
    const pairedPassword = '00000000-0000-4000-8000-000000000024';
    const pairedOtp = '00000000-0000-4000-8000-000000000025';
    await db.exec(`reset role;
      insert into auth.sessions(id,user_id,aal,created_at) values ('${pairedPassword}','${second}','aal1',clock_timestamp());
      insert into auth.mfa_amr_claims values ('${pairedPassword}','password',clock_timestamp());
      update x1_private.publishing_password_proofs set issued_at=now()-interval '65 seconds' where subject_id='${second}';
    `);
    await login(second, pairedPassword, 'aal1');
    const pairedProof = await begin();
    assert.ok(pairedProof);
    assert.equal(await activate(), false, 'A fresh password is insufficient for publishing');
    await db.exec(`reset role;
      update auth.users set recovery_sent_at=clock_timestamp() where id='${second}';
      insert into auth.sessions(id,user_id,aal,created_at) values ('${pairedOtp}','${second}','aal1',clock_timestamp());
      insert into auth.mfa_amr_claims values ('${pairedOtp}','otp',clock_timestamp());
    `);
    await login(second, pairedOtp, 'aal1');
    assert.equal((await access()).publishing, false, 'A fresh code is insufficient for publishing');
    assert.equal((await db.query('select x1_can_set_publishing_password() as allowed')).rows[0].allowed, false);
    await assert.rejects(db.exec(publish), { code: '42501' });
    assert.equal(await finish(pairedProof), true);
    assert.equal(await finish(pairedProof), false, 'A paired proof cannot be reused');
    assert.equal((await access()).publishing, true);
    await db.exec("reset role; update x1_private.privileged_sessions set last_activity_at=now()-interval '16 minutes' where session_id='" + pairedOtp + "'");
    await login(second, pairedOtp, 'aal1');
    assert.equal(await activate(), false, 'Idle grants cannot be revived');
    assert.equal((await access()).publishing, false);
    await db.exec('reset role');
    const pairedRollback = await readFile(new URL('../supabase/rollback/x1_require_password_before_publishing_email.sql', import.meta.url), 'utf8');
    await db.exec(pairedRollback);
    await login(second, pairedOtp, 'aal1');
    await assert.rejects(finish(pairedProof), { code: '42501' });
    assert.equal((await access()).publishing, false);
    await db.exec('reset role');
    const finalRollback = await readFile(new URL('../supabase/rollback/x1_native_email_studio_access.sql', import.meta.url), 'utf8');
    await db.exec(finalRollback);
    await login(second, newOtp, 'aal1');
    await assert.rejects(openPublishing(), { code: '42501' });
    await db.exec('reset role');
    const nativeRollback = await readFile(new URL('../supabase/rollback/x1_native_email_otp_publishing.sql',import.meta.url),'utf8');
    await db.exec(nativeRollback);
    await login(second,emailOtp,'aal1');
    assert.equal((await access()).publishing,false);
    await db.exec('reset role');
    const rollback = await readFile(new URL('../supabase/rollback/x1_publishing_email_verification.sql',import.meta.url),'utf8');
    await db.exec(rollback);
    await login(second,newSession,'aal1');
    assert.equal((await access()).publishing,false);
    await assert.rejects(db.exec(publish),{code:'42501'});
  } finally { await db.close(); }
});

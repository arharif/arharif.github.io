// Read-only production preflight using the same public settings as Pages.
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: key } = process.env;
if (!url || !key) throw new Error('Pages public Supabase configuration is incomplete.');
const origin = new URL(url);
if (origin.protocol !== 'https:') throw new Error('An HTTPS Supabase project is required.');
const headers = { apikey:key, 'Content-Type':'application/json' };
if (!key.startsWith('sb_publishable_')) headers.Authorization = 'Bearer '+key;
const failed = [];
for (const rpc of ['is_x1_owner','can_publish_x1']) {
  const response = await fetch(new URL('/rest/v1/rpc/'+rpc,origin), {method:'POST',headers,body:'{}',signal:AbortSignal.timeout(12000)});
  const ok = response.ok && await response.json() === false;
  console.log(rpc+' anonymous authorization check returned HTTP '+response.status+' and '+(ok?'passed':'failed'));
  if (!ok) failed.push(rpc);
}
for (const rpc of ['x1_account_access','x1_touch_privileged_session','x1_revoke_privileged_session']) {
  const response = await fetch(new URL('/rest/v1/rpc/'+rpc,origin), {method:'POST',headers,body:'{}',signal:AbortSignal.timeout(12000)});
  const ok = response.status === 401 || response.status === 403;
  console.log(rpc+' anonymous authorization check returned HTTP '+response.status+' and '+(ok?'passed':'failed'));
  if (!ok) failed.push(rpc);
}
const fields = await fetch(new URL('/rest/v1/content?select=id,reading_minutes,tags&status=eq.published&limit=12',origin),{headers,signal:AbortSignal.timeout(12000)});
console.log('Published article projection returned HTTP '+fields.status);
if (!fields.ok) failed.push('article schema');
else {
  const rows = await fields.json();
  console.log('Public published articles visible to the preflight: ' + rows.length);
}
const fn = await fetch(new URL('/functions/v1/editorial-upload',origin),{method:'OPTIONS',headers:{Origin:'https://arharif.github.io','Access-Control-Request-Method':'POST'},signal:AbortSignal.timeout(12000)});
console.log('Editorial upload preflight returned HTTP '+fn.status);
if (!fn.ok) failed.push('editorial-upload');
const edgeOrigin = 'https://arharif.github.io';
const emailEndpoint = new URL('/functions/v1/publishing-verification', origin);
const emailCors = await fetch(emailEndpoint, {method:'OPTIONS',headers:{Origin:edgeOrigin,'Access-Control-Request-Method':'POST'},signal:AbortSignal.timeout(12000)});
const emailGuest = await fetch(emailEndpoint, {method:'POST',headers:{apikey:key,Origin:edgeOrigin,'Content-Type':'application/json'},body:'{"action":"send"}',signal:AbortSignal.timeout(12000)});
console.log('Email verification preflight returned HTTP '+emailCors.status+' and anonymous request returned HTTP '+emailGuest.status);
if (!emailCors.ok || emailCors.headers.get('Access-Control-Allow-Origin') !== edgeOrigin || emailGuest.status !== 401) failed.push('publishing-verification');
const invalidSession = await fetch(emailEndpoint, {
  method:'POST',
  headers:{apikey:key,Origin:edgeOrigin,Authorization:'Bearer e30.e30.fixture','Content-Type':'application/json'},
  body:'{"action":"send"}',
  signal:AbortSignal.timeout(12000),
});
if (invalidSession.status === 503) console.log('Production email delivery is unavailable. Verify the Edge Function mail configuration.');
else if (invalidSession.status === 401) console.log('Production email verification rejected the invalid session.');
else failed.push('publishing-verification invalid session check');
const emailRpc = await fetch(new URL('/rest/v1/rpc/x1_publishing_email_step',origin), {
  method:'POST',headers,body:JSON.stringify({operation:'reserve',subject:null,auth_session:null,challenge:null}),signal:AbortSignal.timeout(12000),
});
console.log('Email verification service RPC denied anonymous access with HTTP '+emailRpc.status);
if (emailRpc.status !== 401 && emailRpc.status !== 403) failed.push('x1_publishing_email_step');
const authSettings = await fetch(new URL('/auth/v1/settings',origin),{headers,signal:AbortSignal.timeout(12000)});
if (!authSettings.ok) {
  failed.push('Auth settings');
} else {
  const { disable_signup: signupDisabled } = await authSettings.json();
  console.log('Public sign-up disabled: ' + (typeof signupDisabled === 'boolean' ? signupDisabled : 'not reported'));
  if (signupDisabled !== true) failed.push('public sign-up');
}
if (failed.length) throw new Error('Production prerequisites still pending: '+failed.join(', '));

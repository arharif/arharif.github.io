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
for (const rpc of ['x1_account_access','x1_touch_privileged_session','x1_revoke_privileged_session',
  'x1_activate_publishing_email','x1_begin_publishing_email','x1_finish_publishing_email','x1_can_set_publishing_password']) {
  const body = rpc === 'x1_finish_publishing_email' ? '{"password_proof":null}' : '{}';
  const response = await fetch(new URL('/rest/v1/rpc/'+rpc,origin), {method:'POST',headers,body,signal:AbortSignal.timeout(12000)});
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
const retiredIssuer = await fetch(new URL('/functions/v1/publishing-verification',origin), {
  headers, signal:AbortSignal.timeout(12000),
});
console.log('Retired verification endpoint returned HTTP '+retiredIssuer.status);
if (![404,410].includes(retiredIssuer.status)) failed.push('custom verification endpoint still enabled');
const emailRpc = await fetch(new URL('/rest/v1/rpc/x1_publishing_email_step',origin), {
  method:'POST',headers,body:JSON.stringify({operation:'reserve',subject:null,auth_session:null,challenge:null}),signal:AbortSignal.timeout(12000),
});
console.log('Email verification service RPC denied anonymous access with HTTP '+emailRpc.status);
if (emailRpc.status !== 401 && emailRpc.status !== 403) failed.push('x1_publishing_email_step');
const authSettings = await fetch(new URL('/auth/v1/settings',origin),{headers,signal:AbortSignal.timeout(12000)});
if (!authSettings.ok) {
  failed.push('Auth settings');
} else {
  const { disable_signup: signupDisabled, external } = await authSettings.json();
  console.log('Public sign-up disabled: ' + (typeof signupDisabled === 'boolean' ? signupDisabled : 'not reported'));
  if (signupDisabled !== true) failed.push('public sign-up');
  console.log('Native email provider enabled: ' + (external?.email === true));
  if (external?.email !== true) failed.push('email provider');
}
if (failed.length) throw new Error('Production prerequisites still pending: '+failed.join(', '));

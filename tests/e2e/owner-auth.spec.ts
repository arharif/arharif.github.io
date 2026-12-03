import { expect, test, type Page } from '@playwright/test';

test.skip(process.env.X1_AUTH_FIXTURE !== '1', 'Requires isolated synthetic Supabase Auth');
const origin = 'https://x1-auth.example';
const adminEmail = 'owner@example.test';
const memberEmail = 'member@example.test';
const password = 'synthetic-password-1';
const token = '543210';
const factorId = 'fixture-factor';

async function install(page: Page, initiallyEnrolled = false) {
  let enrolled = initiallyEnrolled;
  let denyRefresh = false;
  let suspended = false;
  let recoveryRedirect = '';
  let resets = 0;
  let refreshes = 0;
  let logoutScope = '';
  const user = (admin: boolean) => ({id:admin ? 'admin-fixture' : 'member-fixture', email:admin ? adminEmail : memberEmail, aud:'authenticated', role:'authenticated', created_at:'2024-01-01'});
  const session = (admin: boolean, verified = false) => ({
    access_token:admin ? verified ? 'admin-aal2-fixture' : 'admin-aal1-fixture' : 'member-aal1-fixture',
    refresh_token:admin ? 'admin-refresh-fixture' : 'member-refresh-fixture',
    token_type:'bearer', expires_in:3600, expires_at:Math.floor(Date.now()/1000)+3600, user:user(admin),
  });
  await page.context().route(origin + '/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const bearer = request.headers().authorization ?? '';
    const admin = bearer.includes('admin-aal');
    const privileged = bearer.includes('admin-aal2');
    const body = request.postDataJSON();
    const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*','Access-Control-Expose-Headers':'x-supabase-api-version','x-supabase-api-version':'2024-01-01'};
    const send = (data:unknown, status = 200) => route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)});
    if (request.method() === 'OPTIONS') return route.fulfill({status:204,headers});
    if (path.endsWith('/token')) {
      const grant = url.searchParams.get('grant_type');
      if (grant === 'password') return body.password === password ? send(session(body.email === adminEmail)) : send({code:'invalid_credentials',message:'Invalid credentials'},400);
      if (grant === 'pkce') return body.auth_code === 'recovery-fixture' && body.code_verifier ? send(session(false)) : send({code:'otp_expired'},400);
      refreshes++;
      return denyRefresh ? send({code:'refresh_token_not_found',message:'Refresh token expired'},400) : send(session(body.refresh_token.startsWith('admin'),true));
    }
    if (path.endsWith('/x1_account_access')) return send({role:suspended ? 'suspended' : admin ? 'administrator' : 'registered', publishing:privileged, ...(admin && enrolled ? {factor_id:factorId} : {})});
    if (path.endsWith('/x1_touch_privileged_session')) return send(privileged && !suspended);
    if (path.endsWith('/user') && request.method() === 'PUT') { resets++; return send(user(false)); }
    if (path.endsWith('/user')) return send({...user(admin), factors:admin && enrolled ? [{id:factorId, factor_type:'totp', status:'verified', friendly_name:'X1 Publishing'}] : []});
    if (path.endsWith('/factors')) return send({id:factorId,type:'totp',totp:{secret:'SYNTHETICSETUPKEY',qr_code:'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40"/></svg>',uri:'otpauth://totp/test'}});
    if (path.endsWith('/challenge')) return send({id:'challenge-fixture',expires_at:Math.floor(Date.now()/1000)+60});
    if (path.endsWith('/verify')) {
      if (body.code !== token) return send({code:body.code === '000000' ? 'mfa_challenge_expired' : 'mfa_verification_failed', message:'Invalid code'},422);
      enrolled = true; return send(session(true,true));
    }
    if (path.endsWith('/recover')) { recoveryRedirect = url.searchParams.get('redirect_to') ?? ''; return send({}); }
    if (path.endsWith('/logout')) { logoutScope = url.searchParams.get('scope') ?? ''; return route.fulfill({status:204,headers}); }
    return send([]);
  });
  return { recovery:() => recoveryRedirect, resets:() => resets, scope:() => logoutScope,
    expire:() => { denyRefresh = true; }, refreshes:() => refreshes, suspend:() => { suspended = true; } };
}
async function signIn(page: Page, email: string, supplied = password) {
  await page.getByLabel('Email',{exact:true}).fill(email);
  await page.getByLabel('Password',{exact:true}).fill(supplied);
  await page.getByRole('button',{name:'Continue',exact:true}).click();
}
async function verify(page: Page, value: string) {
  await page.getByLabel('One-time code').fill(value);
  await page.getByRole('button',{name:'Verify',exact:true}).click();
}

test('administrator enrolment, expired and wrong codes, verified renewal and sign-out', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const auth = await install(page);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page,adminEmail,'incorrect');
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
  await signIn(page,adminEmail);
  await expect(page.getByRole('img',{name:'Scan with your authenticator app'})).toBeVisible();
  await verify(page,'000000');
  await expect(page.getByRole('alert')).toContainText('verification expired');
  await verify(page,'000001');
  await expect(page.getByRole('alert')).toContainText('fresh six-digit code');
  await verify(page,token);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('button',{name:'Logout',exact:true})).toBeVisible();
  const expireStoredSession = () => page.evaluate(() => {
    const key = 'x1-identity-v1';
    const session = JSON.parse(sessionStorage.getItem(key)!);
    sessionStorage.setItem(key,JSON.stringify({...session,expires_at:1}));
  });
  await expireStoredSession();
  await page.reload();
  await expect(page.getByRole('button',{name:'Logout',exact:true})).toBeVisible();
  expect(auth.refreshes()).toBeGreaterThan(0);
  await page.getByRole('button',{name:'Logout',exact:true}).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect.poll(auth.scope).toBe('local');
  await signIn(page,adminEmail);
  await expect(page.getByRole('img',{name:'Scan with your authenticator app'})).toHaveCount(0);
  await verify(page,token);
  await expect(page).toHaveURL(/\/admin$/);
  auth.expire();
  await expireStoredSession();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
});

test('new member can sign in, cannot open studio and is rejected after suspension', async ({page}) => {
  const auth = await install(page, true);
  await page.goto('/login');
  await signIn(page,memberEmail);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText('Registered user')).toBeVisible();
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole('status')).toContainText('requires administrator access');
  auth.suspend();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
});

test('PKCE recovery opens in a new tab and revokes sessions after password update', async ({page,context}) => {
  const auth = await install(page);
  await page.goto('/login');
  await page.getByRole('button',{name:'Forgot your password?'}).click();
  await page.getByLabel('Email',{exact:true}).fill(memberEmail);
  await page.getByRole('button',{name:'Send reset link'}).click();
  await expect(page.getByRole('status')).toContainText('If the address is eligible');
  expect(new URL(auth.recovery()).pathname).toBe('/account/recovery/');
  const newTab = await context.newPage();
  const callback = new URL(auth.recovery());
  callback.searchParams.set('code','recovery-fixture');
  // Exercise the Site URL fallback used when recovery returns to the home document.
  callback.pathname = '/';
  await newTab.goto(callback.toString());
  await newTab.getByLabel('New password',{exact:true}).fill('new-synthetic-password');
  await newTab.getByLabel('Confirm password',{exact:true}).fill('new-synthetic-password');
  await newTab.getByRole('button',{name:'Update password'}).click();
  await expect(newTab.getByRole('status')).toContainText('Your password was updated');
  expect(auth.resets()).toBe(1);
  expect(auth.scope()).toBe('global');
  callback.pathname = '/account/recovery/';
  await newTab.goto(callback.toString());
  await expect(newTab.getByRole('alert')).toContainText('has expired');
});

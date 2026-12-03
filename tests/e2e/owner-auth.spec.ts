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
  let emailVerified = false;
  let sends = 0;
  let denyDelivery = false;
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
    const privileged = admin && (emailVerified || bearer.includes('admin-aal2'));
    const body = request.postDataJSON();
    const headers = {'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*','Access-Control-Expose-Headers':'x-supabase-api-version','x-supabase-api-version':'2024-01-01'};
    const send = (data:unknown, status = 200) => route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)});
    if (request.method() === 'OPTIONS') return route.fulfill({status:204,headers});
    if (path.endsWith('/token')) {
      const grant = url.searchParams.get('grant_type');
      if (grant === 'password') {
        emailVerified = false;
        return body.password === password ? send(session(body.email === adminEmail)) : send({code:'invalid_credentials',message:'Invalid credentials'},400);
      }
      if (grant === 'pkce') return body.auth_code === 'recovery-fixture' && body.code_verifier ? send(session(false)) : send({code:'otp_expired'},400);
      refreshes++;
      return denyRefresh ? send({code:'refresh_token_not_found',message:'Refresh token expired'},400) : send(session(body.refresh_token.startsWith('admin')));
    }
    if (path.endsWith('/publishing-verification')) {
      if (!admin || suspended) return send({code:'verification_session'},403);
      if (body.action === 'send') {
        sends++;
        return denyDelivery ? send({code:'verification_delivery'},503)
          : send({challenge:'fixture-challenge',expiresIn:300,resendAfter:60});
      }
      if (body.code !== token) return send({code:'verification_invalid'},400);
      emailVerified = true;
      return send({verified:true});
    }
    if (path.endsWith('/x1_account_access')) return send({role:suspended ? 'suspended' : admin ? 'administrator' : 'registered', publishing:privileged, ...(admin && enrolled ? {factor_id:factorId} : {})});
    if (path.endsWith('/x1_touch_privileged_session')) return send(privileged && !suspended);
    if (path.endsWith('/user') && request.method() === 'PUT') { resets++; return send(user(false)); }
    if (path.endsWith('/user')) return send({...user(admin), factors:admin && enrolled ? [{id:factorId, factor_type:'totp', status:'verified', friendly_name:'X1 Publishing'}] : []});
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
    sends:() => sends, verified:() => emailVerified, stopDelivery:() => { denyDelivery = true; },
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

test('administrator email verification, invalid code, verified renewal and sign-out', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const auth = await install(page);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login$/);
  await signIn(page,adminEmail,'incorrect');
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
  await signIn(page,adminEmail);
  await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();
  await expect(page.getByText(/setup key/i)).toHaveCount(0);
  expect(auth.sends()).toBe(1);
  await expect(page.getByRole('button',{name:/Send another code in/})).toBeDisabled();
  await verify(page,'000001');
  await expect(page.getByRole('alert')).toContainText('incorrect or has expired');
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
  await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();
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

test('mail failure keeps Studio private and offers an already approved authenticator', async ({page}) => {
  const auth = await install(page, true);
  auth.stopDelivery();
  await page.goto('/login');
  await signIn(page,adminEmail);
  await expect(page.getByRole('alert')).toContainText('could not send or check');
  await expect(page.getByRole('heading',{name:'Verify your email'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Logout',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Use approved authenticator'}).click();
  await verify(page, token);
  await expect(page).toHaveURL(/\/admin$/);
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

test("a verified publisher manages a collection and image, previews, publishes and unpublishes", async ({
  page,
}) => {
  const auth = await install(page, true);
  const topic = {
    id: "fixture-topic",
    slug: "technology",
    title: "Technology",
    status: "published",
    universe: "professional",
    display_style: "article",
    order_index: 0,
  };
  const collections: Record<string, unknown>[] = [];
  const rows: Record<string, unknown>[] = [];
  const objectName = "10000000-0000-4000-8000-000000000000.webp";
  let images: string[] = [];
  let sequence = 0;
  await page.context().route(origin + "/{rest,storage,functions}/v1/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const authenticated = request.headers().authorization === "Bearer admin-aal1-fixture" && auth.verified();
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*",
    };
    const send = (data: unknown, status = 200) => route.fulfill({ status, headers, json: data });
    const body = request.headers()["content-type"]?.includes("application/json")
      ? request.postDataJSON()
      : null;
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers });
    if (url.pathname === "/rest/v1/topics") return send([topic]);
    if (url.pathname === "/rest/v1/collections") {
      if (method === "POST" && authenticated) collections.push({ ...body, id: "collection-fixture" });
      return send(collections);
    }
    if (url.pathname === "/rest/v1/content") {
      const id = url.searchParams.get("id")?.slice(3);
      if (authenticated && method === "POST")
        rows.push({ ...body, created_at: "2026-12-01T00:00:00Z", updated_at: "revision-" + ++sequence });
      if (authenticated && method === "PATCH") {
        const edit = rows.find((row) => row.id === id);
        if (edit) Object.assign(edit, body, { updated_at: "revision-" + ++sequence });
      }
      const visible = rows.filter(
        (row) => (!id || id === row.id) && (authenticated || row.status === "published"),
      );
      return send(visible.map((row) => ({ ...row, topic })));
    }
    if (url.pathname === "/functions/v1/editorial-upload" && authenticated) {
      images = [objectName];
      return send({ key: objectName });
    }
    if (url.pathname === "/storage/v1/object/list/x1-editorial" && authenticated)
      return send(images.map((name) => ({ name, created_at: "2026-12-01" })));
    if (url.pathname.endsWith("/" + objectName) && authenticated)
      return route.fulfill({
        status: 200,
        headers,
        contentType: "image/webp",
        path: "public/art/arcade/neon-racing.webp",
      });
    if (url.pathname.endsWith("/x1_can_remove_editorial_image") && authenticated)
      return send(!rows.some((row) => String(row.cover_image_url).includes(objectName)));
    if (url.pathname === "/storage/v1/object/x1-editorial" && authenticated && method === "DELETE") {
      images = [];
      return send([{ name: objectName }]);
    }
    return route.fallback();
  });

  await page.goto("/login");
  await signIn(page, adminEmail);
  await verify(page, token);
  await expect(page).toHaveURL(/\/admin$/);
  await page
    .locator("summary")
    .filter({ hasText: /^Collections$/ })
    .click();
  await page.getByRole("button", { name: "New collection" }).click();
  await page.getByLabel("Collection title", { exact: true }).fill("Fixture collection");
  await page.getByRole("button", { name: "Save collection" }).click();
  await expect(page.getByRole("button", { name: "Edit collection Fixture collection" })).toBeVisible();
  await page.getByLabel("Article title", { exact: true }).fill("X1 publishing fixture");
  await page
    .getByLabel("Article Markdown", { exact: true })
    .fill("The fixture content is visible only after publication.");
  await page.getByLabel("Cover image", { exact: true }).setInputFiles("public/art/arcade/neon-racing.webp");
  await expect(page.getByRole("img", { name: "Cover preview" })).toBeVisible();
  await page
    .locator("summary")
    .filter({ hasText: /^Publishing details$/ })
    .click();
  await page.getByRole("combobox", { name: "Content type", exact: true }).selectOption("blog");
  await page.getByRole("checkbox", { name: "Fixture collection" }).check();
  await page
    .getByRole("navigation", { name: "Publishing workflow" })
    .getByRole("button", { name: "Preview", exact: true })
    .click();
  await expect(page.getByRole("region", { name: "Live preview" })).toContainText("The fixture content");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Draft saved privately and verified." }),
  ).toBeVisible();
  await page.getByRole("searchbox", { name: "Search publications" }).fill("does not match");
  await expect(page.getByText("No publications match.")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search publications" }).fill("X1 publishing fixture");
  await page
    .getByRole("combobox", { name: "Filter collection", exact: true })
    .selectOption("collection-fixture");
  await expect(
    page.getByRole("button", { name: "X1 publishing fixture (draft)", exact: true }),
  ).toBeVisible();

  const visitor = await page.context().newPage();
  await visitor.goto("/insights-innovation");
  await expect(visitor.getByRole("link", { name: /X1 publishing fixture/ })).toHaveCount(0);
  await page
    .getByRole("group", { name: "Publishing actions" })
    .getByRole("button", { name: "Publish", exact: true })
    .click();
  await expect(page.getByRole("status").filter({ hasText: "Published and verified" })).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByRole("link", { name: /X1 publishing fixture/ })).toBeVisible();
  await page.getByRole("button", { name: "Unpublish to draft", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Draft saved privately" })).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByRole("link", { name: /X1 publishing fixture/ })).toHaveCount(0);
  await page
    .locator("summary")
    .filter({ hasText: /^Image library$/ })
    .click();
  await expect(page.getByRole("button", { name: "Image 1 as cover" })).toBeVisible();
});

import { expect, test, type Page } from "@playwright/test";

test.skip(process.env.X1_AUTH_FIXTURE !== "1", "Requires isolated synthetic Supabase Auth");
const origin = "https://x1-auth.example";
const administrator = "owner@example.test";
const secondAdministrator = "second@example.test";
const member = "member@example.test";
const token = "547382";
const password = "isolated-test-password";
const proof = "00100000-0000-4000-8000-000000000000";

async function install(page: Page, isolated = false) {
  let refreshDenied = false;
  let deliveryDenied = false;
  let limited = false;
  let latestCode = token;
  let suspended = false;
  let verified = false;
  let passwordVerified = "";
  let publishing = false;
  let requested = "";
  let sent = 0;
  let refreshes = 0;
  let logoutScope = "";
  const authRequests: string[] = [];
  const permissions = (email: string) => email === administrator || email === secondAdministrator;
  const session = (email: string) => ({
    access_token: permissions(email) ? "admin-otp-fixture" : "member-otp-fixture",
    refresh_token: "native-refresh-fixture",
    token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now()/1000)+3600,
    user: { id: permissions(email) ? "admin-fixture" : "member-fixture", email,
      aud: "authenticated", role: "authenticated", created_at: "2024-01-01", email_confirmed_at: "2025-01-01" },
  });
  const requests = isolated ? page : page.context();
  await requests.route(origin + "/**", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const authHeader = request.headers().authorization;
    const admin = authHeader === "Bearer admin-otp-fixture";
    const passwordSession = authHeader === "Bearer password-fixture";
    const body = request.postDataJSON();
    const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*",
      "Access-Control-Allow-Methods": "*", "Access-Control-Expose-Headers": "x-supabase-api-version",
      "x-supabase-api-version": "2024-01-01" };
    const send = (data: unknown, status = 200) => route.fulfill({status,headers,contentType:"application/json",body:JSON.stringify(data)});
    if (request.method() === "OPTIONS") return route.fulfill({status:204,headers});
    if (path.startsWith("/auth/v1/")) authRequests.push(path.slice("/auth/v1/".length));
    if (path === "/auth/v1/otp") {
      expect(body.create_user).toBe(false);
      latestCode = requested === body.email ? "815621" : token;
      requested = body.email;
      sent++;
      verified = publishing = false;
      if (limited) return send({code:"over_email_send_rate_limit",message:"Synthetic limit"},429);
      if (deliveryDenied) return send({code:"unexpected_failure",message:"Synthetic mail service failure"},500);
      return send({});
    }
    if (path === "/auth/v1/verify") {
      expect(body.type).toBe("email");
      if (verified || deliveryDenied || body.email !== requested || body.token !== latestCode)
        return send({code:"otp_expired",message:"Invalid code"},403);
      verified = true;
      return send(session(body.email));
    }
    if (path === "/auth/v1/token") {
      const grant = url.searchParams.get("grant_type");
      if (grant === "password") {
        expect(body.password).toBeDefined();
        if (body.password !== password || body.email === "unknown@example.test")
          return send({code:"invalid_credentials",message:"Invalid credentials"},400);
        passwordVerified = body.email;
        return send({ ...session(body.email), access_token: "password-fixture" });
      }
      if (grant === "pkce") return send(session(secondAdministrator));
      expect(grant).toBe("refresh_token");
      refreshes++;
      return refreshDenied ? send({code:"refresh_token_not_found",message:"Refresh token expired"},400) : send(session(requested));
    }
    if (path === "/auth/v1/recover") {
      expect(body.email).toBe(secondAdministrator);
      expect(body.code_challenge).toBeTruthy();
      return send({});
    }
    if (path === "/auth/v1/user" && request.method() === "PUT") {
      expect(body.password).toBe("disposable-custom-password");
      return send(session(secondAdministrator).user);
    }
    if (path.endsWith("/x1_can_set_publishing_password")) return send(admin);
    if (path.endsWith("/x1_begin_publishing_email")) return send(passwordSession && permissions(passwordVerified) ? proof : null);
    if (path.endsWith("/x1_finish_publishing_email")) {
      publishing = admin && passwordVerified === requested && verified && body.password_proof === proof && !suspended;
      return send(publishing);
    }
    if (path.endsWith("/x1_account_access"))
      return send({role:suspended ? "suspended" : admin ? "administrator" : "registered", publishing:admin && publishing && !suspended});
    if (path.endsWith("/x1_touch_privileged_session")) {
      return send(admin && publishing && !suspended);
    }
    if (path.endsWith("/x1_revoke_privileged_session")) { publishing = false; return send(true); }
    if (path.endsWith("/logout")) {
      if (!passwordSession) logoutScope = url.searchParams.get("scope") ?? "";
      return route.fulfill({status:204,headers});
    }
    return send([]);
  });
  return {
    scope: () => logoutScope, sends: () => sent, verified: () => publishing, requests: () => authRequests,
    limitDelivery: () => { limited = true; },
    stopDelivery: () => { deliveryDenied = true; },
    suspend: () => { suspended = true; },
    expire: () => { refreshDenied = true; }, refreshes: () => refreshes,
  };
}
async function signIn(page: Page, email: string) {
  await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name:"Continue", exact:true }).click();
}
async function verify(page: Page, value: string) {
  await page.getByLabel("Verification code").fill(value);
  await page.getByRole("button", { name:"Verify and sign in", exact:true }).click();
}

test("Password and email verification open Studio directly, rejects an invalid code and restores only a live session", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const auth = await install(page);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('input[type="password"]')).toHaveCount(1);
  await expect(page.getByRole("link", {name:"Forgot your password?"})).toHaveAttribute("href","/account/recovery/");
  if(process.env.ASTRA_EVIDENCE) await page.screenshot({path:process.env.ASTRA_EVIDENCE+"/fixture-signin.jpg",fullPage:true,mask:[page.locator("input, #owner-code-address")]});
  await page.getByLabel("Email address").fill(administrator);
  const passwordField = page.getByLabel("Password", { exact: true });
  await passwordField.fill("wrong-password");
  await page.getByRole("button", { name: "Show password", exact: true }).click();
  await expect(passwordField).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password", exact: true }).click();
  await expect(passwordField).toHaveAttribute("type", "password");
  await page.getByRole("button", {name:"Continue",exact:true}).click();
  await expect(page.getByRole("alert")).toContainText("Check your email and password");
  expect(auth.sends()).toBe(0);
  await signIn(page, administrator);
  await expect(page.getByRole("heading",{name:"Check your inbox"})).toBeVisible();
  if(process.env.ASTRA_EVIDENCE) await page.screenshot({path:process.env.ASTRA_EVIDENCE+"/fixture-verify.jpg",fullPage:true,mask:[page.locator("input, #owner-code-address")]});
  expect(auth.sends()).toBe(1);
  expect(auth.verified()).toBe(false);
  await expect(page.getByRole("button",{name:/Resend in/})).toBeDisabled();
  await verify(page,"000001");
  await expect(page.getByRole("alert")).toContainText("incorrect or has expired");
  await verify(page,token);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("button",{name:"Logout",exact:true})).toBeVisible();
  const expireStoredSession = () => page.evaluate(() => {
    const key = "x1-identity-v1";
    const session = JSON.parse(sessionStorage.getItem(key)!);
    sessionStorage.setItem(key,JSON.stringify({...session,expires_at:1}));
  });
  await expireStoredSession();
  await page.reload();
  await expect(page.getByRole("button",{name:"Logout",exact:true})).toBeVisible();
  expect(auth.refreshes()).toBeGreaterThan(0);
  await page.getByRole("button",{name:"Logout",exact:true}).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect.poll(auth.scope).toBe("local");
  expect(auth.verified()).toBe(false);
  await signIn(page, secondAdministrator);
  await verify(page,token);
  await expect(page).toHaveURL(/\/admin$/);
  auth.expire();
  await expireStoredSession();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  expect(auth.requests()).not.toContain("recover");
  expect(auth.requests()).not.toContain("factors");
});

test("an unapproved identity and an unknown address get the same error without an email", async ({page}) => {
  const auth = await install(page);
  await page.goto("/login");
  await signIn(page,member);
  await expect(page.getByRole("alert")).toContainText("Check your email and password");
  const message = await page.getByRole("alert").textContent();
  await signIn(page,"unknown@example.test");
  await expect(page.getByRole("alert")).toHaveText(message!);
  expect(auth.sends()).toBe(0);
  expect(auth.verified()).toBe(false);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
});

test("signing out of one Studio tab preserves another tab's session and draft", async ({page}) => {
  await install(page, true);
  await page.goto("/login");
  await signIn(page, administrator);
  await verify(page, token);
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByLabel("Article title", {exact:true}).fill("Draft in the original tab");

  const other = await page.context().newPage();
  await install(other, true);
  await other.goto("/login");
  await signIn(other, secondAdministrator);
  await verify(other, token);
  await expect(other).toHaveURL(/\/admin$/);
  await page.evaluate(() => {
    const listener = new BroadcastChannel("x1-identity-v1");
    listener.addEventListener("message", ({data}) => {
      if (data.event !== "SIGNED_OUT") return;
      document.documentElement.dataset.logoutReceived = "true";
      listener.close();
    });
  });
  await other.getByRole("button", {name:"Logout", exact:true}).click();
  await expect(other).toHaveURL(/\/login$/);
  await expect(page.locator("html")).toHaveAttribute("data-logout-received", "true");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByLabel("Article title", {exact:true})).toHaveValue("Draft in the original tab");
});

test("an unavailable mail service does not open Studio", async ({page}) => {
  const auth = await install(page);
  auth.stopDelivery();
  await page.goto("/login");
  await signIn(page,administrator);
  await expect(page.getByRole("alert")).toContainText("The code could not be sent");
  await expect(page.getByLabel("Verification code")).toHaveCount(0);
  expect(auth.verified()).toBe(false);
});

test("a failed resend returns to password sign-in once the old proof is replaced", async ({page}) => {
  await page.clock.install();
  const auth = await install(page);
  await page.goto("/login");
  await signIn(page, administrator);
  await expect(page.getByLabel("Verification code")).toBeVisible();
  auth.stopDelivery();
  await page.clock.fastForward(61_000);
  await page.getByRole("button", {name:"Resend code",exact:true}).click();
  await expect(page.getByRole("alert")).toContainText("The code could not be sent");
  await expect(page.getByLabel("Password", {exact:true})).toBeVisible();
  await expect(page.getByLabel("Verification code")).toHaveCount(0);
});

test("password setup accepts the recovery email link and returns to regular sign-in", async ({page}) => {
  const auth = await install(page);
  await page.goto("/account/recovery/");
  if(process.env.ASTRA_EVIDENCE) await page.screenshot({path:process.env.ASTRA_EVIDENCE+"/fixture-recovery.jpg",fullPage:true,mask:[page.locator("input, #owner-code-address")]});
  await page.getByLabel("Email address").fill(secondAdministrator);
  await page.getByRole("button", {name:"Send setup email"}).click();
  await expect(page.getByRole("heading", {name:"Check your inbox"})).toBeVisible();
  expect(auth.requests()).toContain("recover");
  const mailboxTab = await page.context().newPage();
  await mailboxTab.goto("/?code=synthetic-authorization-code");
  await expect(mailboxTab.getByLabel("New password")).toBeVisible();
  await mailboxTab.reload();
  await mailboxTab.getByLabel("New password").fill("disposable-custom-password");
  await mailboxTab.getByRole("button", {name:"Save password"}).click();
  await expect(mailboxTab).toHaveURL(/\/login$/);
  await expect(mailboxTab.getByText(/Password saved/)).toBeVisible();
  expect(auth.scope()).toBe("global");
  expect(auth.verified()).toBe(false);
});

test("a pending code survives a page reload without storing the password", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  const auth = await install(page);
  await page.goto("/login");
  await signIn(page, administrator);
  await expect(page.getByLabel("Verification code")).toBeVisible();
  expect(await page.evaluate(() => Object.values(sessionStorage))).not.toContainEqual(expect.stringContaining(password));
  await page.reload();
  await expect(page.getByLabel("Verification code")).toBeVisible();
  await verify(page, token);
  await expect(page).toHaveURL(/\/admin$/);
  expect(auth.sends()).toBe(1);
  expect(auth.verified()).toBe(true);
  await page.getByRole("button", {name:"Logout", exact:true}).click();
  await expect(page.getByLabel("Verification code")).toHaveCount(0);
});

test("a verified publisher manages a collection and image, previews, publishes and unpublishes", async ({
  page,
}) => {
  const auth = await install(page);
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
    const authenticated = request.headers().authorization === "Bearer admin-otp-fixture" && auth.verified();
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
  await signIn(page, administrator);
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

test("a role withdrawn during code entry cannot open Studio", async ({page}) => {
  const auth = await install(page);
  await page.goto("/login");
  await signIn(page, administrator);
  await expect(page.getByLabel("Verification code")).toBeVisible();
  auth.suspend();
  await verify(page, token);
  await expect(page.getByRole("alert")).toContainText("could not open Publishing Studio");
  expect(auth.verified()).toBe(false);
  await expect(page.getByLabel("Password", {exact:true})).toBeVisible();
  expect(await page.evaluate(() => Boolean(sessionStorage.getItem("x1-publishing-password-email-v2")))).toBe(false);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
});

test("expired pending verification stops submission and is discarded on reload", async ({page}) => {
  await page.clock.install();
  const auth = await install(page);
  await page.goto("/login");
  await signIn(page,administrator);
  await page.getByLabel("Verification code").fill(token);
  await page.clock.fastForward(301_000);
  await expect(page.getByRole("button",{name:"Verify and sign in"})).toBeDisabled();
  expect(auth.requests()).not.toContain("verify");
  await page.reload();
  await expect(page.getByLabel("Password",{exact:true})).toBeVisible();
  expect(auth.verified()).toBe(false);
});

test("Studio removes access on server revocation at the next check", async ({page}) => {
  await page.clock.install();
  const auth = await install(page);
  await page.goto("/login");
  await signIn(page,administrator);
  await verify(page,token);
  await expect(page.getByRole("button",{name:"Logout",exact:true})).toBeVisible();
  auth.suspend();
  await page.clock.fastForward(61_000);
  await expect(page).toHaveURL(/\/login$/);
  await expect.poll(auth.verified).toBe(false);
  await page.reload();
  await expect(page.getByLabel("Password",{exact:true})).toBeVisible();
});

test("delayed mail allows a single resend after cooldown and accepts only the newest code", async ({page}) => {
  await page.clock.install();
  await page.setViewportSize({width:360,height:800});
  const auth = await install(page);
  await page.goto("/login");
  await signIn(page, administrator);
  await expect(page.getByLabel("Verification code")).toBeFocused();
  await page.getByText("Didn't receive a code?").click();
  await expect(page.getByText(/Delivery is unconfirmed/)).toContainText("UTC");
  await expect(page.getByRole("button",{name:/Resend in/})).toBeDisabled();
  expect(auth.sends()).toBe(1);
  await page.clock.fastForward(61_000);
  await page.getByRole("button",{name:"Resend code",exact:true}).click();
  await expect.poll(auth.sends).toBe(2);
  await verify(page,token);
  await expect(page.getByRole("alert")).toContainText("incorrect or has expired");
  expect(auth.verified()).toBe(false);
  await verify(page,"815621");
  await expect(page).toHaveURL(/\/admin$/);
});

test("a rate-limited code request returns to password sign-in without claiming delivery",async ({page})=>{
  const auth=await install(page);
  auth.limitDelivery();
  await page.goto("/login");
  await signIn(page, administrator);
  await expect(page.getByRole("alert")).toContainText("Too many attempts");
  await expect(page.getByLabel("Verification code")).toHaveCount(0);
  expect(auth.verified()).toBe(false);
});

test("offline password request offers retry and cannot open Studio",async ({page})=>{
  const auth=await install(page);
  await page.goto("/login");
  await page.route(origin+"/auth/v1/token**",route=>route.abort("internetdisconnected"));
  await signIn(page,administrator);
  await expect(page.getByRole("alert")).toContainText("connection",{timeout:18000});
  const field=page.getByLabel("Password",{exact:true});
  await expect(field).toHaveValue("");
  await expect(field).toBeEnabled();
  expect(auth.sends()).toBe(0);
  expect(auth.verified()).toBe(false);
  await page.unroute(origin+"/auth/v1/token**");
  await field.fill(password);
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(page.getByLabel("Verification code")).toBeVisible();
  expect(auth.sends()).toBe(1);
  expect(auth.verified()).toBe(false);
});

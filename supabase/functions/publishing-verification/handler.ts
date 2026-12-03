export type VerificationConfig = {
  url: string;
  publishableKey: string;
  serviceKey: string;
  mailKey: string;
  from: string;
  pepper: string;
  origin: string;
};

const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/;
const rejectAbove = 4_294_000_000;
const previewOrigin = 'https://arharif.github.io';

export function verificationCode() {
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= rejectAbove);
  return String(buffer[0] % 1_000_000).padStart(6, '0');
}

async function macFor(pepper: string, subject: string, session: string, challenge: string, code: string) {
  const keyBytes = Uint8Array.from(pepper.match(/../g)!, pair => Number.parseInt(pair, 16));
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const message = new TextEncoder().encode(['x1-email-v1', subject, session, challenge, code].join(':'));
  const digest = new Uint8Array(await crypto.subtle.sign('HMAC', key, message));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function command(request: Request): Promise<Record<string, unknown>> {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Invalid request');
  const bytes = new Uint8Array(768);
  let offset = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (offset + value.length > bytes.length) throw new Error('Invalid request');
      bytes.set(value, offset);
      offset += value.length;
    }
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)));
    if (typeof data !== 'object' || !data || Array.isArray(data)) throw new Error('Invalid request');
    return data as Record<string, unknown>;
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export function createVerificationHandler(config: VerificationConfig, send: typeof fetch = fetch) {
  const origin = config.origin || previewOrigin;
  const cors = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
  };
  const reply = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), {
    status, headers: { ...cors, 'Content-Type': 'application/json' },
  });
  const confidential = { apikey: config.serviceKey, Authorization: 'Bearer ' + config.serviceKey, 'Content-Type': 'application/json' };
  const configured = Boolean(config.url && config.publishableKey && config.serviceKey && config.mailKey && config.from && /^[\da-f]{64}$/i.test(config.pepper));

  return async (request: Request) => {
    if (request.headers.has('Origin') && request.headers.get('Origin') !== origin) return reply(403);
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST') return reply(405);
    const bearer = request.headers.get('Authorization');
    const jwt = bearer?.match(/^Bearer ([\w-]+\.([\w-]+)\.[\w-]+)$/);
    if (!jwt || jwt[1].length > 8192) return reply(401, { code: 'verification_session' });
    if (!configured) return reply(503, { code: 'verification_delivery' });
    const data = await command(request).catch(() => null);
    if (!data || (data.action !== 'send' && data.action !== 'verify')) return reply(400, { code: 'verification_invalid' });
    if (data.action === 'verify' && (typeof data.challenge !== 'string' || !uuid.test(data.challenge)
      || typeof data.code !== 'string' || !/^\d{6}$/.test(data.code))) return reply(400, { code: 'verification_invalid' });

    try {
      // Auth validates the token before we use any claim to identify a database session.
      const check = await send(config.url + '/auth/v1/user', {
        headers: { apikey: config.publishableKey, Authorization: 'Bearer ' + jwt[1] },
        signal: AbortSignal.timeout(4_000),
      });
      if (!check.ok) return reply(check.status >= 500 ? 503 : 401, { code: 'verification_session' });
      const user = await check.json() as { id?: string };
      const claims = JSON.parse(atob(jwt[2].replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: string; session_id?: string; role?: string };
      const subject = user.id;
      const session = claims.session_id;
      if (!subject || !uuid.test(subject) || claims.sub !== subject || !session || !uuid.test(session) || claims.role !== 'authenticated') {
        return reply(401, { code: 'verification_session' });
      }
      const step = async (operation: string, challenge: string, mac?: string) => {
        const r = await send(config.url + '/rest/v1/rpc/x1_publishing_email_step', {
          method: 'POST', headers: confidential, signal: AbortSignal.timeout(4_000),
          body: JSON.stringify({ operation, subject, auth_session: session, challenge, mac }),
        });
        if (!r.ok) throw new Error('Verification unavailable');
        return await r.json() as { status: string; mailbox?: string };
      };
      const reject = (status: string) => status === 'rate'
        ? reply(429, { code: 'verification_rate' })
        : status === 'denied' ? reply(403, { code: 'verification_session' })
          : reply(400, { code: 'verification_invalid' });

      if (data.action === 'verify') {
        const challenge = data.challenge as string;
        const result = await step('verify', challenge, await macFor(config.pepper, subject, session, challenge, data.code as string));
        return result.status === 'verified' ? reply(200, { verified: true }) : reject(result.status);
      }

      const challenge = crypto.randomUUID();
      const code = verificationCode();
      const result = await step('reserve', challenge, await macFor(config.pepper, subject, session, challenge, code));
      if (result.status !== 'reserved' || !result.mailbox) return reject(result.status);
      try {
        const delivery = await send('https://api.resend.com/emails', {
          method: 'POST', signal: AbortSignal.timeout(5_000),
          headers: { Authorization: 'Bearer ' + config.mailKey, 'Content-Type': 'application/json', 'Idempotency-Key': 'x1-' + challenge },
          body: JSON.stringify({
            from: config.from, to: [result.mailbox], subject: 'Your X1 Publishing verification code',
            text: 'Your X1 Publishing verification code is ' + code
              + '. It expires in five minutes and can be used once. If you did not request this code, you can ignore this email.',
          }),
        });
        if (delivery.ok && (await step('delivered', challenge)).status === 'delivered') {
          return reply(200, { challenge, expiresIn: 300, resendAfter: 60 });
        }
      } catch {
        // The delivery provider can include recipient information in its response.
      }
      await step('cancel', challenge).catch(() => undefined);
      return reply(503, { code: 'verification_delivery' });
    } catch {
      return reply(503, { code: 'verification_delivery' });
    }
  };
}

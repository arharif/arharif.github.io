import { config } from './config';

type PostgrestError = { code?: string; details?: string; hint?: string; message?: string };

export class SupabaseRequestError extends Error {
  constructor(public readonly status: number, public readonly code?: string, message?: string) {
    super(message || `Supabase request failed (${status}).`);
    this.name = 'SupabaseRequestError';
  }
}

const REQUEST_TIMEOUT_MS = 10_000;
export class SupabaseConnectionError extends Error {
  override name = 'SupabaseConnectionError';
}

async function request(input: string, init: RequestInit = {}, timeoutMs = REQUEST_TIMEOUT_MS): Promise<Response> {
  const timeout = new AbortController();
  const timer = window.setTimeout(() => timeout.abort(), timeoutMs);
  const abort = () => timeout.abort(init.signal?.reason);
  if (init.signal?.aborted) abort();
  else init.signal?.addEventListener('abort', abort, { once: true });
  try {
    return await fetch(input, { ...init, signal: timeout.signal });
  } catch {
    throw new SupabaseConnectionError('Unable to complete request.');
  } finally {
    window.clearTimeout(timer);
    init.signal?.removeEventListener('abort', abort);
  }
}

export async function supabaseRest<T>(path: string, options?: RequestInit, accessToken?: string): Promise<T> {
  const h = new Headers(options?.headers || {});
  h.set('apikey', config.supabaseAnonKey ?? '');
  h.set('Content-Type', 'application/json');
  // PostgREST requires a bearer identity as well as the project API key. Public
  // reads use the anonymous role; authenticated mutations use the user's JWT.
  const bearer = accessToken || (config.supabaseAnonKey?.startsWith('sb_publishable_') ? undefined : config.supabaseAnonKey);
  if (bearer) h.set('Authorization', `Bearer ${bearer}`);
  const res = await request(`${config.supabaseUrl}/rest/v1/${path}`, { ...options, headers: h });
  if (!res.ok) {
    const payload = await res.json().catch(() => null) as PostgrestError | null;
    const error = new SupabaseRequestError(res.status, payload?.code);
    if (import.meta.env.DEV) console.error('[supabase-rest] Request failed', { resource: path.split('?')[0], status: res.status, code: payload?.code });
    throw error;
  }
  const body = await res.text();
  return body ? JSON.parse(body) as T : null as T;
}

export type EmailVerification = { challenge: string; expiresIn: number; resendAfter: number };
export async function verifyPublishingEmail<T>(action: { action: 'send' } | { action: 'verify'; challenge: string; code: string }, accessToken: string): Promise<T> {
  const response = await request(config.supabaseUrl + '/functions/v1/publishing-verification', {
    method: 'POST',
    headers: { apikey: config.supabaseAnonKey ?? '', Authorization: 'Bearer ' + accessToken, 'Content-Type': 'application/json' },
    body: JSON.stringify(action),
  }, 23_000);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new SupabaseRequestError(response.status, data?.code);
  return data as T;
}

export const privateMediaPrefix = config.supabaseUrl + '/storage/v1/object/x1-editorial/';
export async function supabaseUpload(file: File, accessToken: string): Promise<string> {
  const res = await request(config.supabaseUrl + '/functions/v1/editorial-upload', {
    method: 'POST', headers: {apikey: config.supabaseAnonKey ?? '', Authorization: 'Bearer ' + accessToken, 'Content-Type':file.type}, body:file,
  });
  if (!res.ok) throw new Error('Upload failed.');
  const {key} = await res.json();
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp|gif)$/.test(key)) throw new Error('Invalid media response.');
  return privateMediaPrefix + key;
}
export async function loadPrivateImage(url: string, token?: string, signal?: AbortSignal) {
  const headers = new Headers({apikey:config.supabaseAnonKey ?? ''});
  const bearer = token || (config.supabaseAnonKey?.startsWith('sb_publishable_') ? undefined : config.supabaseAnonKey);
  if (bearer) headers.set('Authorization','Bearer ' + bearer);
  const res = await request(url, {signal,headers});
  if (!res.ok) throw new Error('Image unavailable.');
  return res.blob();
}

export const editorialImageKey = (name: string) => /^[a-f0-9-]{36}\.(jpg|png|webp|gif)$/.test(name);
export type EditorialObject = { name: string; created_at: string };
const mediaPageSize = 24;
function storageHeaders(token: string) {
  return { apikey:config.supabaseAnonKey ?? '', Authorization:'Bearer ' + token, 'Content-Type':'application/json' };
}
export async function listEditorialMedia(token: string, page: number) {
  const response = await request(config.supabaseUrl + '/storage/v1/object/list/x1-editorial', {
    method:'POST', headers:storageHeaders(token),
    body:JSON.stringify({prefix:'',limit:mediaPageSize,offset:page*mediaPageSize,sortBy:{column:'created_at',order:'desc'}}),
  });
  if (!response.ok) throw new Error('Media library unavailable.');
  const rows = await response.json() as EditorialObject[];
  return { items:rows.filter(row=>editorialImageKey(row.name)), more:rows.length===mediaPageSize };
}
export async function removeEditorialMedia(name: string, token: string) {
  if (!editorialImageKey(name)) throw new Error('Invalid media reference.');
  const permitted = await supabaseRest<boolean>('rpc/x1_can_remove_editorial_image', {
    method:'POST',body:JSON.stringify({object_name:name}),
  },token);
  if (!permitted) throw new Error('media-in-use');
  const response=await request(config.supabaseUrl + '/storage/v1/object/x1-editorial', {
    method:'DELETE',headers:storageHeaders(token),body:JSON.stringify({prefixes:[name]}),
  });
  if (!response.ok) throw new Error('Media deletion failed.');
  if (!(await response.json() as EditorialObject[]).some(row=>row.name===name)) throw new Error('Media was not removed.');
}

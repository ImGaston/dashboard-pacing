// Web Crypto is available in the Next.js middleware and the login route.
export const SESSION_COOKIE = "revfactor_auth";
export const SESSION_SECONDS = 7 * 24 * 60 * 60;
const encoder = new TextEncoder();

function signingKey(secret: string) {
  return crypto.subtle.importKey("raw", encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function makeSession(secret: string, now = Date.now()) {
  const expires = Math.floor(now / 1000) + SESSION_SECONDS;
  const payload = `v1.${expires}.${crypto.randomUUID()}`;
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await signingKey(secret), encoder.encode(payload)));
  const hex = Array.from(signature, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${payload}.${hex}`;
}

export async function validSession(token: string | undefined, secret: string | undefined, now = Date.now()) {
  if (!token || !secret || secret.length < 32) return false;
  const match = /^(v1\.(\d{10})\.[0-9a-f-]{36})\.([0-9a-f]{64})$/.exec(token);
  if (!match || Number(match[2]) <= Math.floor(now / 1000)) return false;
  const bytes = Uint8Array.from(match[3].match(/../g)!, pair => parseInt(pair, 16));
  return crypto.subtle.verify("HMAC", await signingKey(secret), bytes, encoder.encode(match[1]));
}

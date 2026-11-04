/** Admin sessions: a signed, expiring token in an httpOnly cookie. Works in Proxy and on the server. */
export const SESSION_COOKIE = "trc_admin";
export const SESSION_HOURS = 12;

const encoder = new TextEncoder();

function secret() {
  const value = process.env.ADMIN_SECRET;
  if (!value || value.length < 32) throw new Error("ADMIN_SECRET must be set (32+ characters) in .env.local");
  return value;
}

async function sign(payload: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function sameString(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken() {
  const expires = Date.now() + SESSION_HOURS * 3600_000;
  return `${expires}.${await sign(String(expires))}`;
}

export async function verifySessionToken(token: string | undefined) {
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return false;
  return sameString(signature, await sign(expires));
}

/** The main admin's email, from ADMIN_EMAIL in .env.local. */
export const adminEmail = () => (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();

export async function checkCredentials(email: string, password: string) {
  const expectedEmail = adminEmail();
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedEmail || !expectedPassword) return false;
  // Compare digests so the check takes the same time whatever the input length; check both before answering.
  const [emailOk, passwordOk] = await Promise.all([
    sign(`email:${email.trim().toLowerCase()}`).then(async (digest) => sameString(digest, await sign(`email:${expectedEmail}`))),
    sign(`pw:${password}`).then(async (digest) => sameString(digest, await sign(`pw:${expectedPassword}`))),
  ]);
  return emailOk && passwordOk;
}

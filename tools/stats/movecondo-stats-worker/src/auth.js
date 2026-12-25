const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const encoder = new TextEncoder();

function b64url(bytes) {
  let s = "";
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) s += String.fromCharCode(arr[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlToBytes(s) {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function timingSafeEqualText(a, b) {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(String(a))),
    crypto.subtle.digest("SHA-256", encoder.encode(String(b))),
  ]);
  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(ha, hb);
  }
  const aa = new Uint8Array(ha);
  const bb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < aa.length; i++) diff |= aa[i] ^ bb[i];
  return diff === 0;
}

async function hmacKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function issueToken(secret, now = Date.now()) {
  const nonce = b64url(crypto.getRandomValues(new Uint8Array(16)));
  const exp = now + TOKEN_TTL_MS;
  const payload = `${exp}.${nonce}`;
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return { token: `${payload}.${b64url(sig)}`, exp };
}

export async function verifyToken(secret, token, now = Date.now()) {
  if (!secret || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < now) return false;
  if (!/^[A-Za-z0-9_-]{16,32}$/.test(nonce)) return false;
  const payload = `${expStr}.${nonce}`;
  const key = await hmacKey(secret);
  let sigBytes;
  try {
    sigBytes = b64urlToBytes(sig);
  } catch {
    return false;
  }
  return crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(payload));
}

export function bearerToken(request) {
  const h = request.headers.get("Authorization") || "";
  const m = /^Bearer\s+(\S+)$/i.exec(h);
  return m ? m[1] : "";
}

export async function requireAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const token = bearerToken(request);
  return verifyToken(env.ADMIN_PASSWORD, token);
}

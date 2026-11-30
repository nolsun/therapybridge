// Codes, hashing and encryption. Everything uses WebCrypto, available in Workers.
const enc = new TextEncoder(), dec = new TextDecoder();

// 32 letters: A-Z and 2-9 without I and O (easy to read aloud and type).
// Must match CODE_PATTERN in journey/delivery.js.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** A tracking code like ABCD-EFGH-JKLM-NPQR: 16 random characters, 80 bits. */
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const chars = [...bytes].map(b => ALPHABET[b & 31]).join('');   // 256 is a multiple of 32: no bias
  return chars.match(/.{4}/g).join('-');
}

export const CODE_PATTERN = /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/;

/** A random id for an application (what the admin page links to; never shown to visitors). */
export function newId() {
  return [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
}

const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

/** HMAC-SHA256 of a value with a server secret, hex encoded. Used for codes and e-mails. */
export async function keyedHash(secret, value) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(value));
  return [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Compares two strings in time that does not depend on where they differ. */
export function sameText(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function aesKey(base64Key) {
  const raw = unb64(base64Key || '');
  if (raw.length !== 32) throw new Error('ENC_KEY must be 32 random bytes, base64 encoded');
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/** Encrypts a JSON-able value with AES-256-GCM. Returns "iv.ciphertext" in base64. */
export async function seal(base64Key, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await aesKey(base64Key), enc.encode(JSON.stringify(value)));
  return `${b64(iv)}.${b64(data)}`;
}

export async function open(base64Key, sealed) {
  const [iv, data] = String(sealed).split('.');
  const plain = await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(iv)}, await aesKey(base64Key), unb64(data));
  return JSON.parse(dec.decode(plain));
}

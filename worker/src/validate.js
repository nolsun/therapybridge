// Input checks for the visitor API. Kept apart from index.js so they can be unit tested.

export const LIMITS = {answers: 40, question: 400, answer: 3000, total: 30000, body: 64 * 1024};

// A plain, deliverable address: one @, no spaces, commas or quotes, a dotted domain with a
// letter TLD. Stricter than RFC 5322 on purpose: what passes can be handed to the mail service
// as a single recipient, nothing more.
const EMAIL = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;

// Only real strings are read: JSON can carry objects whose toString is not a function.
export const text = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';

export function normaliseEmail(raw) {
  const email = (typeof raw === 'string' ? raw : '').trim().toLowerCase();
  return email.length <= 254 && EMAIL.test(email) && email.split('@')[0].length <= 64 ? email : '';
}

export function cleanAnswers(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > LIMITS.answers) return null;
  const out = [];
  let total = 0;
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const question = text(item.question).replace(/\s+/g, ' ').trim().slice(0, LIMITS.question);
    const answer = text(item.answer).replace(/\r\n?/g, '\n').trim().slice(0, LIMITS.answer);
    if (!question || !answer) continue;
    total += question.length + answer.length;
    out.push({question, answer});
  }
  return out.length && total <= LIMITS.total ? out : null;
}

// Sending to a domain that takes no mail means a bounce, and bounces cost the sender's
// reputation (the main reason later mails land in spam). So before storing an application
// the domain is looked up over DNS-over-HTTPS: it needs an MX record that is not the
// "null MX" (RFC 7505), or at least an address record. When the lookup itself fails or is
// slow, the address is accepted: a visitor is never turned away because of our DNS.
const DOH = 'https://cloudflare-dns.com/dns-query';
const cache = new Map();

async function dnsAnswers(fetcher, name, type, signal) {
  const res = await fetcher(`${DOH}?name=${encodeURIComponent(name)}&type=${type}`, {headers: {accept: 'application/dns-json'}, signal});
  if (!res.ok) throw new Error(`DoH ${res.status}`);
  const data = await res.json();
  if (data.Status === 3) return [];                 // NXDOMAIN: the domain does not exist
  if (data.Status !== 0) throw new Error(`DNS status ${data.Status}`);
  return (data.Answer || []).filter(a => a.type === (type === 'MX' ? 15 : type === 'A' ? 1 : 28)).map(a => String(a.data));
}

/** true when the domain can receive mail, or when that cannot be checked right now. */
export async function domainTakesMail(domain, {fetcher = fetch, timeoutMs = 1500, skip = false} = {}) {
  if (skip) return true;
  const hit = cache.get(domain);
  if (hit && Date.now() - hit.at < 3600e3) return hit.ok;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const mx = await dnsAnswers(fetcher, domain, 'MX', controller.signal);
    let ok;
    if (mx.length) ok = !mx.every(r => /^0\s+\.?$/.test(r.trim()));   // only "0 ." = refuses all mail
    else ok = (await dnsAnswers(fetcher, domain, 'A', controller.signal)).length > 0
           || (await dnsAnswers(fetcher, domain, 'AAAA', controller.signal)).length > 0;
    cache.set(domain, {ok, at: Date.now()});
    return ok;
  } catch {
    return true;
  } finally {
    clearTimeout(timer);
  }
}

export function clearDomainCache() { cache.clear(); }

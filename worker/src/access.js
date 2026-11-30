// Cloudflare Access in front of /admin. Access signs in the counselor (one-time code by
// e-mail) and adds a signed JWT to every request; the worker checks it again here, so the
// admin page stays closed even if the Access rule were missing or misconfigured.
// https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/

let certCache = {team: '', keys: null, fetchedAt: 0};

async function accessKeys(team) {
  if (certCache.team === team && certCache.keys && Date.now() - certCache.fetchedAt < 3600e3) return certCache.keys;
  const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`Access certs ${res.status}`);
  const {keys} = await res.json();
  certCache = {team, keys, fetchedAt: Date.now()};
  return keys;
}

const b64url = text => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

/** Returns the signed-in e-mail, or null when the request is not allowed. */
export async function adminIdentity(request, env) {
  // local runs only (`wrangler dev` with ADMIN_DEV_BYPASS=true in .dev.vars): no Access there
  // Never once Access is configured: a live deployment can't be opened by a forged Host header.
  const host = new URL(request.url).hostname;
  if (env.ADMIN_DEV_BYPASS === 'true' && !env.ACCESS_AUD && !env.ACCESS_TEAM_DOMAIN && (host === 'localhost' || host === '127.0.0.1')) return 'yerel-deneme';

  const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!team || !aud || !token) return null;
  try {
    const [h, p, s] = token.split('.');
    const header = JSON.parse(new TextDecoder().decode(b64url(h)));
    const payload = JSON.parse(new TextDecoder().decode(b64url(p)));
    const jwk = (await accessKeys(team)).find(k => k.kid === header.kid);
    if (!jwk || header.alg !== 'RS256') return null;
    const key = await crypto.subtle.importKey('jwk', jwk, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(s), new TextEncoder().encode(`${h}.${p}`));
    const audOk = Array.isArray(payload.aud) ? payload.aud.includes(aud) : payload.aud === aud;
    const now = Date.now() / 1000;
    if (!ok || !audOk || payload.iss !== `https://${team}` || !(payload.exp > now)) return null;
    return payload.email || 'access';
  } catch {
    return null;
  }
}

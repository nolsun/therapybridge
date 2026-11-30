// End-to-end check against a running local worker:  npm run dev  (in another terminal), then  npm test
// Uses only fetch; talks to http://127.0.0.1:8787 unless BASE is set.
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
let failed = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log(`${ok ? '✓' : '✗'} ${name}${ok || !extra ? '' : `  → ${extra}`}`); };
// each request from its own address, so the per-IP limits only bite where the test means them to
let ip = 0;
const post = (path, body, headers = {}) => fetch(BASE + path, {method: 'POST', headers: {'Content-Type': 'application/json', 'CF-Connecting-IP': `10.0.0.${++ip % 250}`, ...headers}, body: JSON.stringify(body)});
const answers = [
  {question: 'Bugün destek almak isteseydin, hangi konuda destek almak isterdin?', answer: 'Kaygı ve zihinsel yoğunluk'},
  {question: 'Birkaç cümleyle detaylandırabilir misin?', answer: 'Son aylarda uyumakta zorlanıyorum.'},
];

// the site is served with the API address in it (this also turns the demo mode off)
const home = await (await fetch(BASE + '/')).text();
check('site carries <meta name="truesupport-api" content="/api">', home.includes('<meta name="truesupport-api" content="/api">'));
for (const path of ['/CLAUDE.md', '/worker/wrangler.toml', '/.claude/memory/backend-requirements.md', '/.dev.vars']) {
  const r = await fetch(BASE + path);
  check(`not published: ${path}`, r.status === 404, r.status);
}

// validation
check('missing consent → 400', (await post('/api/applications', {email: 'a@b.com', consent: false, answers})).status === 400);
check('bad e-mail → 400', (await post('/api/applications', {email: 'nope', consent: true, answers})).status === 400);
check('no answers → 400', (await post('/api/applications', {email: 'a@b.com', consent: true, answers: []})).status === 400);
check('other site (Origin) → 403', (await post('/api/applications', {email: 'a@b.com', consent: true, answers}, {Origin: 'https://evil.example'})).status === 403);
check('GET on the API → 405', (await fetch(BASE + '/api/status')).status === 405);

// a real application
const email = `Deneme.${Date.now()}@Ornek.com`;
const res = await post('/api/applications', {email, consent: true, website: '', answers});
const data = await res.json();
check('application accepted', res.ok, res.status);
check('code looks like XXXX-XXXX-XXXX-XXXX', /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$/.test(data.code), data.code);
check('validHours is 72', data.validHours === 72);
const hoursAhead = (new Date(data.replyBy) - Date.now()) / 3600e3;
check('replyBy is 24 working hours ahead (≥ 24 h)', hoursAhead >= 23.9, hoursAhead.toFixed(1));

// status
check('wrong e-mail → 404', (await post('/api/status', {code: data.code, email: 'baska@ornek.com'})).status === 404);
check('unknown code → 404', (await post('/api/status', {code: 'AAAA-BBBB-CCCC-DDDD', email})).status === 404);
let st = await (await post('/api/status', {code: data.code.toLowerCase(), email: email.toUpperCase()})).json();
check('right code + e-mail (any letter case) → waiting', st.state === 'waiting', JSON.stringify(st));

// the bot trap answers like a success but stores nothing
const bot = await (await post('/api/applications', {email: 'bot@ornek.com', consent: true, website: 'http://spam', answers})).json();
check('honeypot: looks accepted', !!bot.code);
check('honeypot: nothing stored', (await post('/api/status', {code: bot.code, email: 'bot@ornek.com'})).status === 404);

// admin (local runs open it without Cloudflare Access; ADMIN_DEV_BYPASS in .dev.vars)
const list = await (await fetch(BASE + '/admin')).text();
const id = [...list.matchAll(/href="\/admin\/([0-9a-f]{24})"/g)].map(m => m[1])[0];
check('admin list shows the application', !!id);
const detail = await (await fetch(`${BASE}/admin/${id}`)).text();
check('admin page shows the answers', detail.includes('Son aylarda uyumakta zorlanıyorum.'));
check('admin page masks the e-mail', !detail.includes(email.toLowerCase()) && detail.includes('•••'));
check('admin reply from another site → 403', (await fetch(`${BASE}/admin/${id}`, {method: 'POST', headers: {Origin: 'https://evil.example', 'Content-Type': 'application/x-www-form-urlencoded'}, body: 'reply=x'})).status === 403);
const reply = 'Merhaba,\n\nCevaplarını okudum. <b>Bu bir deneme</b> yol haritasıdır.';
const saved = await fetch(`${BASE}/admin/${id}`, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', Origin: BASE}, body: new URLSearchParams({reply})});
check('admin reply saved', saved.ok && (await saved.text()).includes('kaydedildi'));
st = await (await post('/api/status', {code: data.code, email})).json();
check('status now answered with the roadmap', st.state === 'answered' && st.reply === reply, JSON.stringify(st));

// rate limit: 5 applications a minute per address
let limited = false;
for (let i = 0; i < 8 && !limited; i++) limited = (await post('/api/applications', {email: 'x@ornek.com', consent: true, answers}, {'CF-Connecting-IP': '10.9.9.9'})).status === 429;
check('too many applications → 429', limited);

console.log(`\n${passed} geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);

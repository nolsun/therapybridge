// End-to-end check against a running local worker:  npm run dev  (in another terminal), then  npm test
// Uses only fetch; talks to http://127.0.0.1:8787 unless BASE is set.
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
let failed = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log(`${ok ? '✓' : '✗'} ${name}${ok || !extra ? '' : `  → ${extra}`}`); };
// each request from its own address, so the per-IP limits only bite where the test means them to
const net = 1 + Math.floor(Math.random() * 200);   // fresh addresses on every run
let ip = 0;
const post = (path, body, headers = {}) => fetch(BASE + path, {method: 'POST', headers: {'Content-Type': 'application/json', 'CF-Connecting-IP': `10.${net}.${Math.floor(++ip / 250)}.${ip % 250}`, ...headers}, body: JSON.stringify(body)});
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
check('iletişim formu: geçerli mesaj → gönderildi', (await post('/api/contact', {email: 'yazan@ornek.com', message: 'Merhaba, bir sorum olacaktı.', consent: true})).status === 200);
check('iletişim formu: açık rıza yoksa → 400', (await post('/api/contact', {email: 'yazan@ornek.com', message: 'Merhaba, bir sorum olacaktı.', consent: false})).status === 400);
check('iletişim formu: çok kısa mesaj → 400', (await post('/api/contact', {email: 'yazan@ornek.com', message: 'kısa', consent: true})).status === 400);
check('missing consent → 400', (await post('/api/applications', {email: 'a@b.com', consent: false, adult: true, answers})).status === 400);
check('18 yaş onayı yoksa → 400', (await post('/api/applications', {email: 'a@b.com', consent: true, answers})).status === 400);
check('yaş onayı "true" metni (boolean değil) → 400', (await post('/api/applications', {email: 'a@b.com', consent: true, adult: 'true', answers})).status === 400);
check('bad e-mail → 400', (await post('/api/applications', {email: 'nope', consent: true, adult: true, answers})).status === 400);
check('no answers → 400', (await post('/api/applications', {email: 'a@b.com', consent: true, adult: true, answers: []})).status === 400);
check('other site (Origin) → 403', (await post('/api/applications', {email: 'a@b.com', consent: true, adult: true, answers}, {Origin: 'https://evil.example'})).status === 403);
check('GET on the API → 405', (await fetch(BASE + '/api/status')).status === 405);

// a real application
const email = `Deneme.${Date.now()}@Ornek.com`;
const res = await post('/api/applications', {email, consent: true, adult: true, website: '', answers});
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
const bot = await (await post('/api/applications', {email: 'bot@ornek.com', consent: true, adult: true, website: 'http://spam', answers})).json();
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

// erasure: wrong e-mail can't delete, right code + e-mail deletes everything at once
check('başka e-postayla silinemiyor', (await post('/api/delete', {code: data.code, email: 'baska@ornek.com'})).status === 404);
check('başvuru sahibi silebiliyor', (await post('/api/delete', {code: data.code, email})).ok);
check('silindikten sonra sorgu → 404', (await post('/api/status', {code: data.code, email})).status === 404);
check('ikinci silme → 404', (await post('/api/delete', {code: data.code, email})).status === 404);
const after = await (await fetch(`${BASE}/admin/${id}`)).text();
check('silinen başvuru yönetim sayfasından da kalktı', after.includes('Bu başvuru artık yok'));

// rate limit: 5 applications a minute per address
let limited = false;
for (let i = 0; i < 8 && !limited; i++) limited = (await post('/api/applications', {email: 'x@ornek.com', consent: true, adult: true, answers}, {'CF-Connecting-IP': `10.250.${net}.9`})).status === 429;
check('too many applications → 429', limited);

// ---- attacks ----
const raw = (path, body, headers = {}) => fetch(BASE + path, {method: 'POST', headers: {'CF-Connecting-IP': `10.${net}.200.${++ip % 250}`, ...headers}, body});
check('form olarak gönderilen istek (CSRF) → 415', (await raw('/api/applications', 'email=a@b.com', {'Content-Type': 'application/x-www-form-urlencoded'})).status === 415);
check('text/plain ile JSON (CORS atlatma) → 415', (await raw('/api/applications', JSON.stringify({email: 'a@b.com', consent: true, adult: true, answers}), {'Content-Type': 'text/plain'})).status === 415);
check('100 KB istek → 413', (await raw('/api/applications', JSON.stringify({email: 'a@b.com', consent: true, adult: true, answers, pad: 'x'.repeat(100 * 1024)}), {'Content-Type': 'application/json'})).status === 413);
check('bozuk JSON → 400', (await raw('/api/applications', '{"email":', {'Content-Type': 'application/json'})).status === 400);
check('JSON dizi → 400', (await raw('/api/applications', '[1,2]', {'Content-Type': 'application/json'})).status === 400);
check('virgülle ikinci alıcı → 400', (await post('/api/applications', {email: 'a@b.com,kurban@ornek.com', consent: true, adult: true, answers})).status === 400);
check('satır sonuyla başlık enjeksiyonu → 400', (await post('/api/applications', {email: 'a@b.com\nBcc: kurban@ornek.com', consent: true, adult: true, answers})).status === 400);
check('e-posta yerine nesne → 400', (await post('/api/applications', {email: {toString: 'x'}, consent: true, adult: true, answers})).status === 400);
check('onay "true" metni (boolean değil) → 400', (await post('/api/applications', {email: 'a@b.com', consent: 'true', answers})).status === 400);
check('__proto__ ile kirletme denemesi zararsız', (await post('/api/applications', JSON.parse('{"email":"proto@ornek.com","consent":true,"adult":true,"answers":[{"question":"q","answer":"a"}],"__proto__":{"admin":true}}'))).ok);
check('kodda SQL/joker karakter → 404', (await post('/api/status', {code: "' OR 1=1 --", email})).status === 404 && (await post('/api/status', {code: '*', email: '*'})).status === 404);
check('kod alanında nesne → 404', (await post('/api/status', {code: {length: 19}, email})).status === 404);

// stored XSS: what a visitor writes is shown to the counselor as text, never as markup
const xss = '<script>alert(1)</script><img src=x onerror=alert(2)>';
const xr = await (await post('/api/applications', {email: `xss.${Date.now()}@ornek.com`, consent: true, adult: true, answers: [{question: 'Soru' + xss, answer: 'Cevap' + xss}]})).json();
const xlist = await (await fetch(BASE + '/admin')).text();
const xid = [...xlist.matchAll(/href="\/admin\/([0-9a-f]{24})"/g)].map(m => m[1])[0];
const xpage = await (await fetch(`${BASE}/admin/${xid}`)).text();
check('yönetim sayfasında zararlı kod çalışmıyor (kaçışlanmış)', !!xr.code && !xpage.includes('<script>alert') && !/<img src=x/i.test(xpage) && xpage.includes('&lt;script&gt;'));
check('yönetim yolu: kimlik biçimi dışında → 404', (await fetch(BASE + '/admin/../../etc/passwd')).status !== 200 && (await fetch(BASE + '/admin/xyz')).status === 404);
check('yönetim formu Origin olmadan → 403', (await fetch(`${BASE}/admin/${xid}`, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'reply=x'})).status === 403);
// Node's fetch won't change Host; a raw request can
const {request: httpRequest} = await import('node:http');
const hostStatus = await new Promise(res => { const u = new URL(BASE); httpRequest({host: u.hostname, port: u.port, path: '/admin', headers: {Host: 'therapybridge.example'}}, r => { r.resume(); res(r.statusCode); }).end(); });
check('yönetime başka alan adından (Host) erişim → 403', hostStatus === 403, hostStatus);
check('toString\'i bozuk nesneler sunucuyu çökertmiyor', (await post('/api/status', {code: {toString: 'x'}, email: {toString: 'x'}})).status === 404
  && (await post('/api/applications', {email: 'a@b.com', consent: true, adult: true, answers: [{question: {toString: 'x'}, answer: 'a'}]})).status === 400);

// fuzz: hundreds of odd bodies; whatever comes in, the server answers 4xx/2xx, never crashes
{
  const values = [null, true, false, 0, -1, 1e308, NaN, '', ' ', 'x'.repeat(5000), '\u0000', '\ud800', '<script>', [], [[]], {}, {toString: 'x'}, {valueOf: 'x'}, {__proto__: null}, {length: 3}, [{}], [null], [{question: [], answer: {}}], [{question: 'q', answer: 'a'}]];
  const pick = () => values[Math.floor(Math.random() * values.length)];
  let crashes = 0, statuses = new Set();
  for (let i = 0; i < 300; i++) {
    const path = i % 2 ? '/api/status' : '/api/applications';
    const body = {email: pick(), consent: pick(), answers: pick(), website: pick(), code: pick()};
    const r = await post(path, body);
    statuses.add(r.status);
    if (r.status >= 500) crashes++;
  }
  check('300 rastgele bozuk istekte sunucu hiç çökmüyor', crashes === 0, `${crashes} çökme, durumlar: ${[...statuses].join(',')}`);
}

// headers
const hHome = (await fetch(BASE + '/')).headers, hStatic = (await fetch(BASE + '/journey/app.js')).headers, hAdmin = (await fetch(BASE + '/admin')).headers;
const hApi = (await post('/api/status', {code: 'AAAA-BBBB-CCCC-DDDD', email})).headers;
for (const [name, h] of [['ana sayfa', hHome], ['statik dosya', hStatic]]) {
  check(`${name}: CSP, nosniff, çerçeve yasağı, HSTS`, (h.get('content-security-policy') || '').includes("frame-ancestors 'none'") && h.get('x-content-type-options') === 'nosniff' && h.get('x-frame-options') === 'DENY' && (h.get('strict-transport-security') || '').includes('max-age'));
}
check('yönetim: sıkı CSP, önbelleksiz, arama motoruna kapalı', (hAdmin.get('content-security-policy') || '').startsWith("default-src 'none'") && hAdmin.get('cache-control') === 'no-store' && (hAdmin.get('x-robots-tag') || '').includes('noindex'));
check('API: önbelleksiz, nosniff', hApi.get('cache-control') === 'no-store' && hApi.get('x-content-type-options') === 'nosniff');
// therapybridge/doctors: same API; the page carries the API address too, applications are tagged
const docHome = await (await fetch(BASE + '/doctors/')).text();
check('/doctors sayfası API adresiyle sunuluyor', docHome.includes('data-variant="doctors"') && docHome.includes('<meta name="truesupport-api" content="/api">'));
const docApp = await post('/api/applications', {email: `hekim.${Date.now()}@ornek.com`, consent: true, adult: true, answers, variant: 'doctors'});
const docList = await (await fetch(BASE + '/admin')).text();
check('hekim başvurusu yönetim sayfasında "Hekim" etiketiyle', docApp.ok && docList.includes('tag doctors'));
check('bilinmeyen sayfa adı kabul edilmiyor (main sayılıyor)', (await post('/api/applications', {email: `x.${Date.now()}@ornek.com`, consent: true, adult: true, answers, variant: '<script>'})).ok);
for (const page of ['/aydinlatma-metni.html', '/acik-riza-metni.html']) {
  const r = await fetch(BASE + page), body = await r.text();
  check(`yayında: ${page}`, r.ok && body.includes('Freu Eğitim Danışmanlık Teknoloji Limited Şirketi'));
}
check('_headers ve .assetsignore yayında değil', (await fetch(BASE + '/_headers')).status === 404 && (await fetch(BASE + '/.assetsignore')).status === 404);

console.log(`\n${passed} geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);

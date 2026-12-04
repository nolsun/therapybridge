// Unit checks that need no running worker:  node test/unit.test.mjs
import {newCode, newId, keyedHash, sameText, seal, open, CODE_PATTERN} from '../src/crypto.js';
import {normaliseEmail, cleanAnswers, domainTakesMail, clearDomainCache, LIMITS} from '../src/validate.js';
import {adminIdentity} from '../src/access.js';
import {send, sendConfirmation, sendRoadmap, sendNewApplicationNotice, sendContactMessage} from '../src/mail.js';
import {SITE_HEADERS} from '../src/headers.js';
import {readFileSync} from 'node:fs';

let failed = 0, passed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log(`${ok ? '✓' : '✗'} ${name}${ok || extra === '' ? '' : `  → ${extra}`}`); };
const throwsAsync = async fn => { try { await fn(); return false; } catch { return true; } };
const KEY = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');

console.log('— takip kodu ve şifreleme');
{
  const codes = new Set(); let allMatch = true;
  const counts = {};
  for (let i = 0; i < 20000; i++) {
    const c = newCode(); codes.add(c); if (!CODE_PATTERN.test(c)) allMatch = false;
    for (const ch of c.replace(/-/g, '')) counts[ch] = (counts[ch] || 0) + 1;
  }
  check('20.000 kodun hepsi XXXX-XXXX-XXXX-XXXX biçiminde', allMatch);
  check('20.000 kodda tekrar yok', codes.size === 20000);
  check('I ve O harfleri hiç kullanılmıyor', !counts.I && !counts.O);
  const values = Object.values(counts), mean = 320000 / 32;
  check('32 karakter eşit dağılıyor (±5%)', values.length === 32 && values.every(v => Math.abs(v - mean) / mean < 0.05), JSON.stringify(values.map(v => Math.round(v / mean * 100))));
  check('başvuru kimliği 24 haneli onaltılık sayı', /^[0-9a-f]{24}$/.test(newId()));
  const h1 = await keyedHash('pepper-1', 'ABCD'), h2 = await keyedHash('pepper-1', 'ABCD'), h3 = await keyedHash('pepper-2', 'ABCD');
  check('özet (HMAC) aynı girdide aynı', h1 === h2);
  check('özet farklı gizli anahtarla farklı', h1 !== h3);
  check('özet 64 haneli, kodun kendisini içermiyor', h1.length === 64 && !h1.includes('ABCD'));
  check('sabit süreli karşılaştırma: eşit', sameText('abc', 'abc'));
  check('sabit süreli karşılaştırma: farklı / uzunluk / tür', !sameText('abc', 'abd') && !sameText('abc', 'abcd') && !sameText('abc', null));
  const record = {email: 'a@b.com', answers: [{question: 'q', answer: 'çok özel bir cevap'}]};
  const sealed = await seal(KEY, record);
  check('şifreli kayıt düz metni içermiyor', !sealed.includes('özel') && !sealed.includes('a@b.com'));
  check('şifre çözülünce aynı kayıt', JSON.stringify(await open(KEY, sealed)) === JSON.stringify(record));
  check('aynı kayıt iki kez şifrelenince farklı çıktı (rastgele IV)', sealed !== await seal(KEY, record));
  const [iv, data] = sealed.split('.'), flipped = data.slice(0, 10) + (data[10] === 'A' ? 'B' : 'A') + data.slice(11);
  check('kurcalanmış kayıt reddediliyor (GCM)', await throwsAsync(() => open(KEY, `${iv}.${flipped}`)));
  const other = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');
  check('yanlış anahtarla açılmıyor', await throwsAsync(() => open(other, sealed)));
  check('kısa / boş anahtar kabul edilmiyor', await throwsAsync(() => seal('kisa', record)) && await throwsAsync(() => seal('', record)));
}

console.log('— e-posta adresi doğrulama');
{
  const good = ['a@b.co', 'Ayse.Yilmaz@Gmail.com', 'x+etiket@alt.alan.com.tr', 'o\'neil@ornek.org', 'a@xn--bcher-kva.com'];
  const bad = ['', 'a', 'a@b', 'a@b.c', 'a b@c.com', 'a@b.com,c@d.com', 'a@b.com, c', 'a@b.com\nBcc: x@y.com', 'a@b.com\r\nBcc: x@y.com', 'a@b\n.com', '"a"@b.com',
    '<a@b.com>', 'a@-b.com', 'a@b-.com', 'a..b@c.com', '.a@b.com', 'a.@b.com', 'a@b..com', 'a@b.com.', 'a@[127.0.0.1]', 'a@192.168.1.1',
    'a@b.c0m', `${'a'.repeat(65)}@b.com`, `a@${'b'.repeat(250)}.com`, 'ayşe@ornek.com', 'a@örnek.com', 'javascript:alert(1)@x.com', null, undefined, 42, {}];
  check('geçerli adresler kabul ediliyor', good.every(e => normaliseEmail(e)), good.filter(e => !normaliseEmail(e)).join(' | '));
  check('adresler küçük harfe çevriliyor ve baştaki/sondaki boşluk kırpılıyor', normaliseEmail('  Ayse@GMAIL.com ') === 'ayse@gmail.com' && normaliseEmail('a@b.com\r\n') === 'a@b.com');
  const passedBad = bad.filter(e => normaliseEmail(e));
  check(`${bad.length} hatalı / saldırı amaçlı adresin hepsi reddediliyor`, !passedBad.length, passedBad.map(String).join(' | '));
}

console.log('— cevapların temizlenmesi');
{
  check('dizi değilse reddediliyor', cleanAnswers('x') === null && cleanAnswers({}) === null && cleanAnswers(null) === null);
  check('boş dizi reddediliyor', cleanAnswers([]) === null);
  check(`${LIMITS.answers + 1} madde reddediliyor`, cleanAnswers(Array.from({length: LIMITS.answers + 1}, () => ({question: 'q', answer: 'a'}))) === null);
  check('nesne olmayan madde reddediliyor', cleanAnswers([{question: 'q', answer: 'a'}, 'x']) === null);
  check('boş maddeler atlanıyor', cleanAnswers([{question: 'q', answer: ''}, {question: 'q2', answer: 'a'}]).length === 1);
  const long = cleanAnswers([{question: 'q'.repeat(1000), answer: 'a'.repeat(10000)}])[0];
  check('uzun soru ve cevap kırpılıyor', long.question.length === LIMITS.question && long.answer.length === LIMITS.answer);
  check('toplam sınırı aşınca reddediliyor', cleanAnswers(Array.from({length: 20}, () => ({question: 'q', answer: 'a'.repeat(2000)}))) === null);
  const weird = cleanAnswers([{question: {toString: () => 'nesne'}, answer: ['dizi']}, {question: 'q', answer: 'a', __proto__: {x: 1}}]);
  check('tuhaf türler (nesne/dizi) yok sayılıyor, fazladan alan taşınmıyor', weird && weird.length === 1 && Object.keys(weird[0]).join() === 'question,answer');
  check('toString\'i bozuk nesne çökertmiyor', cleanAnswers([{question: {toString: 'x'}, answer: {toString: 'y'}}, {question: 'q', answer: 'a'}])?.length === 1 && normaliseEmail({toString: 'x'}) === '');
}

console.log('— e-posta alan adı kontrolü (DNS)');
{
  const dns = table => async url => {
    const u = new URL(url), name = u.searchParams.get('name'), type = u.searchParams.get('type');
    const entry = table[`${name}/${type}`];
    if (entry === 'throw') throw new Error('net');
    if (entry === 'hang') return new Promise(() => {});
    if (entry === 'nx') return new Response(JSON.stringify({Status: 3}));
    const code = {MX: 15, A: 1, AAAA: 28}[type];
    return new Response(JSON.stringify({Status: 0, Answer: (entry || []).map(data => ({type: code, data}))}));
  };
  clearDomainCache();
  check('MX kaydı olan alan adı kabul', await domainTakesMail('gmail.com', {fetcher: dns({'gmail.com/MX': ['5 gmail-smtp-in.l.google.com.']})}));
  check('"null MX" (0 .) olan alan adı reddediliyor', !await domainTakesMail('example.com', {fetcher: dns({'example.com/MX': ['0 .']})}));
  check('var olmayan alan adı reddediliyor', !await domainTakesMail('yokboyle-alanadi.com', {fetcher: dns({'yokboyle-alanadi.com/MX': 'nx'})}));
  check('MX yok ama adres kaydı var: kabul', await domainTakesMail('kucuk.com', {fetcher: dns({'kucuk.com/MX': [], 'kucuk.com/A': ['1.2.3.4']})}));
  check('MX de adres de yok: reddediliyor', !await domainTakesMail('bos.com', {fetcher: dns({'bos.com/MX': [], 'bos.com/A': [], 'bos.com/AAAA': []})}));
  check('DNS hatasında ziyaretçi geri çevrilmiyor', await domainTakesMail('hata.com', {fetcher: dns({'hata.com/MX': 'throw'})}));
  const t0 = Date.now();
  check('DNS yanıt vermezse 1,5 sn içinde kabul', await domainTakesMail('yavas.com', {fetcher: (u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(new Error('abort')))), timeoutMs: 300}) && Date.now() - t0 < 1000);
  check('sonuç önbellekte tutuluyor', !await domainTakesMail('example.com', {fetcher: () => { throw new Error('should not be called'); }}));
}

console.log('— yönetim sayfası girişi (Cloudflare Access imzası)');
{
  const team = 'ekip.cloudflareaccess.com', aud = 'aud-tag-123';
  const pair = await crypto.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
  const evil = await crypto.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
  const jwk = {...await crypto.subtle.exportKey('jwk', pair.publicKey), kid: 'k1', alg: 'RS256', use: 'sig'};
  globalThis.fetch = async url => url === `https://${team}/cdn-cgi/access/certs` ? new Response(JSON.stringify({keys: [jwk]})) : new Response('', {status: 404});
  const b64u = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
  const sign = async (header, payload, key = pair.privateKey) => {
    const body = `${b64u(header)}.${b64u(payload)}`;
    const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body));
    return `${body}.${Buffer.from(sig).toString('base64url')}`;
  };
  const now = Math.floor(Date.now() / 1000);
  const good = {aud: [aud], iss: `https://${team}`, exp: now + 600, email: 'danisman@ornek.com'};
  const env = {ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: aud};
  const req = (token, host = 'therapybridge.example') => new Request(`https://${host}/admin`, {headers: token ? {'Cf-Access-Jwt-Assertion': token} : {}});
  check('geçerli imza: giriş açık', await adminIdentity(req(await sign({alg: 'RS256', kid: 'k1'}, good)), env) === 'danisman@ornek.com');
  check('imza yoksa: kapalı', await adminIdentity(req(null), env) === null);
  check('başka anahtarla imzalanmış: kapalı', await adminIdentity(req(await sign({alg: 'RS256', kid: 'k1'}, good, evil.privateKey)), env) === null);
  const parts = (await sign({alg: 'RS256', kid: 'k1'}, good)).split('.');
  check('içeriği değiştirilmiş (e-posta): kapalı', await adminIdentity(req(`${parts[0]}.${b64u({...good, email: 'saldirgan@x.com'})}.${parts[2]}`), env) === null);
  check('"alg: none" hilesi: kapalı', await adminIdentity(req(`${b64u({alg: 'none', kid: 'k1'})}.${b64u(good)}.`), env) === null);
  check('HS256 hilesi: kapalı', await adminIdentity(req(await sign({alg: 'HS256', kid: 'k1'}, good)), env) === null);
  check('süresi dolmuş: kapalı', await adminIdentity(req(await sign({alg: 'RS256', kid: 'k1'}, {...good, exp: now - 5})), env) === null);
  check('başka uygulamanın (aud): kapalı', await adminIdentity(req(await sign({alg: 'RS256', kid: 'k1'}, {...good, aud: ['baska']})), env) === null);
  check('başka ekibin (iss): kapalı', await adminIdentity(req(await sign({alg: 'RS256', kid: 'k1'}, {...good, iss: 'https://kotu.cloudflareaccess.com'})), env) === null);
  check('bilinmeyen anahtar (kid): kapalı', await adminIdentity(req(await sign({alg: 'RS256', kid: 'yok'}, good)), env) === null);
  check('bozuk belirteç: kapalı', await adminIdentity(req('a.b.c'), env) === null && await adminIdentity(req('çöp'), env) === null);
  check('Access ayarı yoksa: her zaman kapalı', await adminIdentity(req(await sign({alg: 'RS256', kid: 'k1'}, good)), {}) === null);
  check('yerel kısayol yalnızca localhost\'ta', await adminIdentity(req(null, 'localhost'), {ADMIN_DEV_BYPASS: 'true'}) === 'yerel-deneme'
    && await adminIdentity(req(null, 'therapybridge.example'), {ADMIN_DEV_BYPASS: 'true'}) === null);
  check('Access ayarlıysa yerel kısayol localhost\'ta da kapalı', await adminIdentity(req(null, 'localhost'), {...env, ADMIN_DEV_BYPASS: 'true'}) === null);
}

console.log('— e-postalar (içerik, güvenlik, spam önlemleri)');
{
  const sent = [];
  globalThis.fetch = async (url, init) => { sent.push({url, init, body: JSON.parse(init.body)}); return new Response(JSON.stringify({id: 'x'})); };
  const env = {RESEND_API_KEY: 'test', MAIL_FROM: 'therapybridge <yolharitasi@therapybridge.example>', SITE_URL: 'https://therapybridge.example', COUNSELOR_EMAIL: 'danisman@therapybridge.example'};
  const nasty = '<script>alert(1)</script><img src=x onerror=alert(2)><a href="https://kotu.example">tıkla</a>';
  await sendConfirmation(env, {to: 'ziyaretci@ornek.com', code: 'ABCD-EFGH-JKLM-NPQR', replyBy: Date.now() + 864e5, answers: [{question: 'Soru ' + nasty, answer: 'Cevap ' + nasty}]});
  const c = sent.at(-1);
  check('Resend adresine gidiyor', c.url === 'https://api.resend.com/emails');
  check('tek alıcı', Array.isArray(c.body.to) && c.body.to.length === 1 && c.body.to[0] === 'ziyaretci@ornek.com');
  check('düz metin ve HTML birlikte', c.body.text?.length > 100 && c.body.html?.length > 100);
  // the only image is the site's own logo, from the site itself
  const noLogo = h => h.replace(`<img src="${env.SITE_URL}/journey/assets/email-wordmark.png"`, '<logo');
  check('HTML içinde zararlı kod çalışır hâlde yok', !/<script|<img|<[^>]*\bon[a-z]+=|href="https:\/\/kotu/i.test(noLogo(c.body.html)));
  check('onay e-postasında cevapların kopyası var, zararsız hâlde (HTML ve düz metin)', c.body.html.includes('Cevap &lt;script') && c.body.text.includes('Cevap <script') && c.body.html.includes('Soru &lt;script') && c.body.text.includes('Soru <script'));
  check('onay e-postası e-postadaki kopyanın silinmeyeceğini söylüyor', c.body.text.includes('posta kutunda kalır'));
  check('onay e-postasında takip kodu var', c.body.text.includes('ABCD-EFGH-JKLM-NPQR') && c.body.html.includes('ABCD-EFGH-JKLM-NPQR'));
  const links = [...c.body.html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  check('e-postadaki tek bağlantı sitenin kendisi', links.length > 0 && links.every(l => l.startsWith(env.SITE_URL)), links.join(' '));
  check('takip pikseli / dış görsel yok; tek görsel sitenin logosu', !/<img/i.test(noLogo(c.body.html)) && c.body.html.includes('/journey/assets/email-wordmark.png'));
  check('e-postanın altında sitedeki footer satırı var', c.body.html.includes('ücretsiz ve gönüllü bir girişimdir'));
  check('HTML\'de lang, charset ve başlık var', /<html lang="tr">/.test(c.body.html) && /<meta charset="utf-8">/.test(c.body.html) && /<title>/.test(c.body.html));
  check('önizleme satırı var', c.body.html.includes('Takip kodun ve cevaplarının kopyası bu e-postada'));
  check('yanıt adresi (Reply-To) danışman', c.body.reply_to === env.COUNSELOR_EMAIL);
  check('tekrar gönderimi önleyen Idempotency-Key', c.init.headers['Idempotency-Key'] === 'confirm-ABCD-EFGH-JKLM-NPQR');
  check('X-Entity-Ref-ID başlığı', c.body.headers?.['X-Entity-Ref-ID'] === 'confirm-ABCD-EFGH-JKLM-NPQR');
  check('konu sade (büyük harf / ünlem yok)', !/[!]{1}|[A-ZÇĞİÖŞÜ]{5,}/.test(c.body.subject), c.body.subject);
  check('112 notu her iki bölümde', c.body.text.includes('112') && c.body.html.includes('112'));
  await sendNewApplicationNotice(env, {replyBy: Date.now(), ref: 'abc'});
  const n = sent.at(-1);
  check('danışman bildirimi içeriksiz (cevap ya da ziyaretçi adresi yok)', n.body.to[0] === env.COUNSELOR_EMAIL && !n.body.text.includes('Cevap') && !n.body.text.includes('ziyaretci@'));
  check('COUNSELOR_EMAIL boşsa bildirim gönderilmiyor', (await sendNewApplicationNotice({...env, COUNSELOR_EMAIL: ''}, {replyBy: Date.now()})).skipped === true);
  await sendRoadmap(env, {to: 'ziyaretci@ornek.com', reply: 'Yol ' + nasty + '\nikinci satır', answers: [{question: 'Soru ' + nasty, answer: 'Cevap ' + nasty}], createdAt: Date.now(), id: 'i1', version: 7});
  const r = sent.at(-1);
  check('yol haritası e-postasında yol haritası ve cevaplar var (düz metin ve HTML)', r.body.text.includes('Yol <script') && r.body.text.includes('Cevap <script') && r.body.text.includes('ikinci satır') && r.body.html.includes('Yol &lt;script') && r.body.html.includes('Soru &lt;script') && r.body.html.includes('Cevap &lt;script'));
  check('yol haritası e-postasında zararlı kod çalışır hâlde yok', !/<script|<img|<[^>]*\bon[a-z]+=|href="https:\/\/kotu/i.test(noLogo(r.body.html)));
  const rLinks = [...r.body.html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  check('yol haritası e-postasındaki tek bağlantı sitenin kendisi', rLinks.length > 0 && rLinks.every(l => l.startsWith(env.SITE_URL)), rLinks.join(' '));
  check('yol haritası e-postası tek alıcıya gidiyor', r.body.to.length === 1 && r.body.to[0] === 'ziyaretci@ornek.com');
  await sendContactMessage({...env, CONTACT_EMAIL: 'merhaba@therapybridge.example'}, {from: 'yazan@ornek.com', message: 'Merhaba ' + nasty, ref: 'c1'});
  const m = sent.at(-1);
  check('iletişim mesajı CONTACT_EMAIL adresine, yanıt adresi gönderen', m.body.to.length === 1 && m.body.to[0] === 'merhaba@therapybridge.example' && m.body.reply_to === 'yazan@ornek.com');
  check('iletişim mesajında zararlı kod çalışır hâlde yok', !/<script|<img|<[^>]*\bon[a-z]+=|href="https:\/\/kotu/i.test(noLogo(m.body.html)) && m.body.html.includes('Merhaba &lt;script') && m.body.text.includes('Merhaba <script'));
  check('yol haritası e-postası e-postadaki kopyanın silinmeyeceğini söylüyor', r.body.text.includes('posta kutunda kalır') && r.body.html.includes('posta kutunda kalır'));
  check('yol haritası e-postası siteye de yönlendiriyor', r.body.text.includes('Yolculuğun') && r.body.text.includes(env.SITE_URL));
  check('yol haritası güncellemesi ayrı anahtarla gidiyor', r.init.headers['Idempotency-Key'] === 'roadmap-i1-7');
  check('canlıda RESEND_API_KEY yoksa hata veriyor, kişisel veri kayda düşmüyor', await (async () => {
    const logs = []; const orig = console.log; console.log = (...a) => logs.push(a.join(' '));
    const threw = await throwsAsync(() => send({MAIL_FROM: 'x'}, {to: 'gizli@ornek.com', subject: 's', text: 'gizli cevap', html: ''}));
    console.log = orig; return threw && !logs.some(l => l.includes('gizli'));
  })());
  check('Resend hata verirse alıcı adresi hata mesajına girmiyor', await (async () => {
    try { await send(env, {to: 'gizli@ornek.com', subject: 's', text: 't', html: 'h'}, async () => new Response('{"message":"gizli@ornek.com invalid"}', {status: 422})); return false; }
    catch (e) { return !e.message.includes('gizli'); }
  })());
}

console.log('— güvenlik başlıkları');
{
  const file = readFileSync(new URL('../../_headers', import.meta.url), 'utf8');
  check('_headers dosyası worker başlıklarıyla aynı', Object.entries(SITE_HEADERS).every(([k, v]) => file.includes(`${k}: ${v}`)));
  const csp = SITE_HEADERS['Content-Security-Policy'];
  check('CSP: başka siteden script yok, satır içi script yok', /script-src 'self'(;|$)/.test(csp) && !csp.includes("'unsafe-eval'") && !/script-src[^;]*unsafe-inline/.test(csp));
  check('CSP: çerçeveye alınamaz, form yalnızca kendine', csp.includes("frame-ancestors 'none'") && csp.includes("form-action 'self'"));
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  check('index.html\'de satır içi script / olay işleyici yok (CSP ile uyumlu)', !/<script(?![^>]*\bsrc=)[^>]*>/i.test(html) && !/\son[a-z]+=/i.test(html));
}

console.log(`\n${passed} geçti, ${failed} başarısız`);
process.exit(failed ? 1 : 0);

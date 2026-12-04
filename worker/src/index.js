// therapybridge worker: the static site, the visitor API and the counselor's admin page.
//
//   POST /api/applications  {email, consent, adult, website, answers[]} -> {code, validHours, replyBy}
//   POST /api/delete        {code, email}                         -> {deleted}  (visitor erases their application)
//   POST /api/status        {code, email}                         -> {state, reply?}
//   POST /api/contact       {email, message, consent, website}    -> {sent}     (contact form -> CONTACT_EMAIL)
//   GET  /admin, /admin/:id; POST /admin/:id                      (Cloudflare Access)
import {addWorkingHours} from '../../journey/workdays.js';
import {newCode, newId, keyedHash, sameText, CODE_PATTERN} from './crypto.js';
import {saveApplication, findByCode, loadApplication, deleteApplication, KEEP_HOURS} from './store.js';
import {sendConfirmation, sendNewApplicationNotice, sendContactMessage} from './mail.js';
import {adminIdentity} from './access.js';
import {adminList, adminDetail, adminReply} from './admin.js';
import {normaliseEmail, cleanAnswers, domainTakesMail, text, LIMITS} from './validate.js';
import {SITE_HEADERS, withHeaders} from './headers.js';

const REPLY_HOURS = 24;          // working hours, same rule as the countdown on the page
const CONSENT_VERSION = '1.2';
const VARIANTS = new Set(['main', 'doctors']);   // which page the application came from (/, /doctors)   // aydinlatma-metni.html / acik-riza-metni.html "Sürüm"

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'},
});
const clientIp = request => request.headers.get('CF-Connecting-IP') || 'local';

async function limited(binding, request) {
  if (!binding) return false;                       // no limiter configured (should not happen live)
  const {success} = await binding.limit({key: clientIp(request)});
  return !success;
}

// Only same-site pages may call the API or post the admin form. Browsers always send Origin on
// a cross-site POST; for the admin form it is required outright.
function sameOrigin(request, {required = false} = {}) {
  const origin = request.headers.get('Origin');
  if (!origin) return !required;
  return origin === new URL(request.url).origin;
}

// JSON only, and small: anything else is refused before it is read
async function readJson(request) {
  if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) return {error: json({message: 'JSON bekleniyor'}, 415)};
  const declared = Number(request.headers.get('Content-Length') || 0);
  if (declared > LIMITS.body) return {error: json({message: 'İstek çok büyük'}, 413)};
  const text = await request.text();
  if (text.length > LIMITS.body) return {error: json({message: 'İstek çok büyük'}, 413)};
  try {
    const body = JSON.parse(text);
    return body && typeof body === 'object' && !Array.isArray(body) ? {body} : {error: json({message: 'Geçersiz istek'}, 400)};
  } catch { return {error: json({message: 'Geçersiz istek'}, 400)}; }
}

async function apply(request, env, ctx) {
  if (await limited(env.RL_APPLY, request)) return json({message: 'Çok fazla deneme'}, 429);
  const {body, error} = await readJson(request);
  if (error) return error;
  const email = normaliseEmail(body.email);
  const answers = cleanAnswers(body.answers);
  if (!email) return json({message: 'Geçersiz e-posta', field: 'email'}, 400);
  // explicit consent (KVKK m. 6/2) and the 18+ confirmation are two separate boxes on the page
  if (body.consent !== true || body.adult !== true || !answers) return json({message: 'Eksik ya da geçersiz bilgi'}, 400);
  if (!body.website && !await domainTakesMail(email.split('@')[1], {skip: env.MX_CHECK === 'off'})) return json({message: 'Bu adrese e-posta gönderilemiyor', field: 'email'}, 400);
  const variant = VARIANTS.has(body.variant) ? body.variant : 'main';
  const createdAt = Date.now();
  const replyBy = addWorkingHours(new Date(createdAt), REPLY_HOURS).getTime();
  // the hidden "website" field is filled only by bots: answer as usual, store nothing
  if (body.website) return json({code: newCode(), validHours: KEEP_HOURS, replyBy: new Date(replyBy).toISOString()});

  const code = newCode(), id = newId();
  const [codeHash, emailHash] = await Promise.all([keyedHash(env.CODE_PEPPER, code), keyedHash(env.CODE_PEPPER, `email:${email}`)]);
  await saveApplication(env, {id, codeHash, emailHash, record: {email, answers, variant, createdAt, replyBy, reply: '', repliedAt: 0, consent: {version: CONSENT_VERSION, at: createdAt, adult: true}}});
  // e-mails go out after the answer, so a slow mail service never delays the visitor
  ctx.waitUntil(Promise.allSettled([
    sendConfirmation(env, {to: email, code, replyBy, answers}),
    sendNewApplicationNotice(env, {replyBy, ref: id}),
  ]).then(results => results.forEach((r, i) => r.status === 'rejected' && console.error(`mail failed (${i ? 'counselor notice' : 'visitor confirmation'}):`, r.reason?.message))));
  return json({code, validHours: KEEP_HOURS, replyBy: new Date(replyBy).toISOString()});
}

// contact form: sent straight on, never stored
const CONTACT_MESSAGE = {min: 10, max: 3000};
async function contact(request, env) {
  if (await limited(env.RL_CONTACT, request)) return json({message: 'Çok fazla deneme'}, 429);
  const {body, error} = await readJson(request);
  if (error) return error;
  if (body.website) return json({sent: true});                     // honeypot: look the same, send nothing
  const email = normaliseEmail(body.email);
  const message = text(body.message).replace(/\r\n?/g, '\n').trim();
  if (!email) return json({message: 'Geçersiz e-posta', field: 'email'}, 400);
  if (message.length < CONTACT_MESSAGE.min || message.length > CONTACT_MESSAGE.max) return json({message: 'Mesaj uzunluğu uygun değil', field: 'message'}, 400);
  if (body.consent !== true) return json({message: 'Açık rıza gerekli', field: 'consent'}, 400);
  try {
    await sendContactMessage(env, {from: email, message, ref: newId()});
  } catch (err) {
    console.error('contact mail failed:', err?.message);
    return json({message: 'Mesaj şu anda gönderilemedi'}, 502);
  }
  return json({sent: true});
}

// code + e-mail -> {link, codeHash}, or null. Same answer for a wrong code and a wrong e-mail.
async function lookUp(request, env) {
  if (await limited(env.RL_STATUS, request)) return {error: json({message: 'Çok fazla deneme'}, 429)};
  const {body, error} = await readJson(request);
  if (error) return {error};
  const code = text(body.code).trim().toUpperCase();
  const email = normaliseEmail(body.email);
  if (!CODE_PATTERN.test(code) || !email) return {error: json({}, 404)};
  const [codeHash, emailHash] = await Promise.all([keyedHash(env.CODE_PEPPER, code), keyedHash(env.CODE_PEPPER, `email:${email}`)]);
  const link = await findByCode(env, codeHash);
  if (!link || !sameText(link.emailHash, emailHash)) return {error: json({}, 404)};
  return {link, codeHash};
}

async function status(request, env) {
  const {link, error} = await lookUp(request, env);
  if (error) return error;
  const rec = await loadApplication(env, link.id);
  if (!rec) return json({}, 404);
  return rec.reply ? json({state: 'answered', reply: rec.reply}) : json({state: 'waiting'});
}

async function erase(request, env) {
  const {link, codeHash, error} = await lookUp(request, env);
  if (error) return error;
  await deleteApplication(env, link.id, codeHash);
  return json({deleted: true});
}

async function admin(request, env, path) {
  const who = await adminIdentity(request, env);
  if (!who) return new Response('Bu sayfa yalnızca yetkili kişiye açıktır.', {status: 403, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  const id = path.match(/^\/admin\/([0-9a-f]{24})$/)?.[1];
  if (request.method === 'GET' && (path === '/admin' || path === '/admin/')) return adminList(env, who);
  if (id && request.method === 'GET') return adminDetail(env, id);
  if (id && request.method === 'POST') return sameOrigin(request, {required: true}) ? adminReply(request, env, id) : new Response('Geçersiz istek', {status: 403});
  return new Response('Bulunamadı', {status: 404});
}

// The page tells delivery.js where the API is; that also switches its local demo mode off.
async function sitePage(request, env) {
  const res = await env.ASSETS.fetch(request);
  if (!(res.headers.get('Content-Type') || '').includes('text/html')) return res;
  const rewriter = new HTMLRewriter().on('head', {element(head) { head.append('<meta name="truesupport-api" content="/api">', {html: true}); }});
  // test deployment for friends (TEST_MODE=true): a small notice on every page
  if (env.TEST_MODE === 'true') rewriter.on('body', {element(body) { body.prepend('<p class="test-banner" role="note">Test sürümü · Gerçek kişisel bilgilerini yazma<span class="test-more">. E-posta gönderilmez; takip kodunu not al.</span></p>', {html: true}); }});
  const page = rewriter.transform(res);
  return withHeaders(page, SITE_HEADERS);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url), path = url.pathname;
    try {
      if (path.startsWith('/api/')) {
        if (request.method !== 'POST') return json({message: 'Yalnızca POST'}, 405);
        if (!sameOrigin(request)) return json({message: 'Geçersiz istek'}, 403);
        if (path === '/api/applications') return await apply(request, env, ctx);
        if (path === '/api/status') return await status(request, env);
        if (path === '/api/delete') return await erase(request, env);
        if (path === '/api/contact') return await contact(request, env);
        return json({message: 'Bulunamadı'}, 404);
      }
      if (path === '/admin' || path.startsWith('/admin/')) return withHeaders(await admin(request, env, path), {'X-Robots-Tag': 'noindex, nofollow'});
      if (['/', '/index.html', '/doctors', '/doctors/', '/doctors/index.html'].includes(path)) return await sitePage(request, env);
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error(err);
      return path.startsWith('/api/') ? json({message: 'Sunucu hatası'}, 500) : new Response('Bir hata oluştu.', {status: 500});
    }
  },
};

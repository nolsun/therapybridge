// therapybridge worker: the static site, the visitor API and the counselor's admin page.
//
//   POST /api/applications  {email, consent, website, answers[]} -> {code, validHours, replyBy}
//   POST /api/status        {code, email}                         -> {state, reply?}
//   GET  /admin, /admin/:id; POST /admin/:id                      (Cloudflare Access)
import {addWorkingHours} from '../../journey/workdays.js';
import {newCode, newId, keyedHash, sameText, CODE_PATTERN} from './crypto.js';
import {saveApplication, findByCode, loadApplication, KEEP_HOURS} from './store.js';
import {sendConfirmation, sendNewApplicationNotice} from './mail.js';
import {adminIdentity} from './access.js';
import {adminList, adminDetail, adminReply} from './admin.js';

const REPLY_HOURS = 24;          // working hours, same rule as the countdown on the page
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LIMITS = {answers: 40, question: 400, answer: 3000, total: 30000};

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'},
});
const clientIp = request => request.headers.get('CF-Connecting-IP') || 'local';

async function limited(binding, request) {
  if (!binding) return false;                       // no limiter configured (should not happen live)
  const {success} = await binding.limit({key: clientIp(request)});
  return !success;
}

// only same-site pages may call the API or post the admin form
function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  return !origin || origin === new URL(request.url).origin;
}

function cleanAnswers(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > LIMITS.answers) return null;
  const out = [];
  let total = 0;
  for (const item of raw) {
    const question = String(item?.question ?? '').trim().slice(0, LIMITS.question);
    const answer = String(item?.answer ?? '').trim().slice(0, LIMITS.answer);
    if (!question || !answer) continue;
    total += question.length + answer.length;
    out.push({question, answer});
  }
  return out.length && total <= LIMITS.total ? out : null;
}

async function apply(request, env, ctx) {
  if (await limited(env.RL_APPLY, request)) return json({message: 'Çok fazla deneme'}, 429);
  let body;
  try { body = await request.json(); } catch { return json({message: 'Geçersiz istek'}, 400); }
  const email = String(body.email || '').trim().toLowerCase();
  const answers = cleanAnswers(body.answers);
  if (!EMAIL_PATTERN.test(email) || email.length > 254 || body.consent !== true || !answers) return json({message: 'Eksik ya da geçersiz bilgi'}, 400);
  const createdAt = Date.now();
  const replyBy = addWorkingHours(new Date(createdAt), REPLY_HOURS).getTime();
  // the hidden "website" field is filled only by bots: answer as usual, store nothing
  if (body.website) return json({code: newCode(), validHours: KEEP_HOURS, replyBy: new Date(replyBy).toISOString()});

  const code = newCode(), id = newId();
  const [codeHash, emailHash] = await Promise.all([keyedHash(env.CODE_PEPPER, code), keyedHash(env.CODE_PEPPER, `email:${email}`)]);
  await saveApplication(env, {id, codeHash, emailHash, record: {email, answers, createdAt, replyBy, reply: '', repliedAt: 0}});
  // e-mails go out after the answer, so a slow mail service never delays the visitor
  ctx.waitUntil(Promise.allSettled([
    sendConfirmation(env, {to: email, code, replyBy, answers}),
    sendNewApplicationNotice(env, {replyBy}),
  ]).then(results => results.forEach(r => r.status === 'rejected' && console.error('mail failed', r.reason))));
  return json({code, validHours: KEEP_HOURS, replyBy: new Date(replyBy).toISOString()});
}

async function status(request, env) {
  if (await limited(env.RL_STATUS, request)) return json({message: 'Çok fazla deneme'}, 429);
  let body;
  try { body = await request.json(); } catch { return json({message: 'Geçersiz istek'}, 400); }
  const code = String(body.code || '').trim().toUpperCase();
  const email = String(body.email || '').trim().toLowerCase();
  if (!CODE_PATTERN.test(code) || !EMAIL_PATTERN.test(email)) return json({}, 404);
  const [codeHash, emailHash] = await Promise.all([keyedHash(env.CODE_PEPPER, code), keyedHash(env.CODE_PEPPER, `email:${email}`)]);
  const link = await findByCode(env, codeHash);
  // same answer for a wrong code and a wrong e-mail: nothing to learn from guessing
  if (!link || !sameText(link.emailHash, emailHash)) return json({}, 404);
  const rec = await loadApplication(env, link.id);
  if (!rec) return json({}, 404);
  return rec.reply ? json({state: 'answered', reply: rec.reply}) : json({state: 'waiting'});
}

async function admin(request, env, path) {
  const who = await adminIdentity(request, env);
  if (!who) return new Response('Bu sayfa yalnızca yetkili kişiye açıktır.', {status: 403, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  const id = path.match(/^\/admin\/([0-9a-f]{24})$/)?.[1];
  if (request.method === 'GET' && (path === '/admin' || path === '/admin/')) return adminList(env, who);
  if (id && request.method === 'GET') return adminDetail(env, id);
  if (id && request.method === 'POST') return sameOrigin(request) ? adminReply(request, env, id) : new Response('Geçersiz istek', {status: 403});
  return new Response('Bulunamadı', {status: 404});
}

// The page tells delivery.js where the API is; that also switches its local demo mode off.
async function sitePage(request, env) {
  const res = await env.ASSETS.fetch(request);
  if (!(res.headers.get('Content-Type') || '').includes('text/html')) return res;
  return new HTMLRewriter().on('head', {element(head) { head.append('<meta name="truesupport-api" content="/api">', {html: true}); }}).transform(res);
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
        return json({message: 'Bulunamadı'}, 404);
      }
      if (path === '/admin' || path.startsWith('/admin/')) return await admin(request, env, path);
      if (path === '/' || path === '/index.html') return await sitePage(request, env);
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error(err);
      return path.startsWith('/api/') ? json({message: 'Sunucu hatası'}, 500) : new Response('Bir hata oluştu.', {status: 500});
    }
  },
};

// The counselor's page: live applications, their answers, and a box to write the roadmap.
// Plain server-rendered HTML; no script, nothing cached.
import {listApplications, loadApplication, saveReply, KEEP_HOURS} from './store.js';
import {sendRoadmap} from './mail.js';
import {ADMIN_CSP} from './headers.js';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const when = ms => new Date(ms).toLocaleString('tr-TR', {timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', weekday: 'short', hour: '2-digit', minute: '2-digit'});
const left = ms => {
  const m = Math.round((ms - Date.now()) / 60000);
  if (m <= 0) return 'süresi geçti';
  const h = Math.floor(m / 60);
  return h ? `${h} sa ${m % 60} dk` : `${m} dk`;
};
// the counselor never needs the full address; this is enough to tell two people apart
const maskEmail = e => String(e).replace(/^(.)[^@]*(@.).*(\..+)$/, (_, a, b, c) => `${a}•••${b}•••${c}`);

const page = (title, body) => new Response(`<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<title>${esc(title)} · therapybridge</title>
<style>
:root{--paper:#f6e8d2;--ink:#253544;--muted:#716a61;--line:#d9c7b1;--card:#fffaf1;--rose:#b9797d;--green:#4d6657}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:15px/1.6 'Avenir Next',Avenir,'Segoe UI',sans-serif}
main{max-width:760px;margin:0 auto;padding:28px 18px 60px}a{color:inherit}
h1{font:normal 28px/1.2 Georgia,serif;margin:0 0 6px}.lead{color:var(--muted);margin:0 0 26px;font-size:13px}
.brand{font-weight:600;font-size:18px;margin-bottom:22px;display:block;text-decoration:none}
.row{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:14px 16px;border:1px solid var(--line);background:var(--card);margin-bottom:8px;text-decoration:none}
.row small{color:var(--muted)}.tag{font-size:12px;padding:3px 10px;border-radius:12px;white-space:nowrap}
.waiting{background:#f3dcd8;color:#8a4f4f}.answered{background:#dfe8dc;color:var(--green)}.late{background:#8a4f4f;color:#fff}
.qa{border-top:1px solid var(--line);padding:12px 0}.qa p{margin:0}.qa .q{color:var(--muted);font-size:13px}.qa .a{white-space:pre-line}
textarea{width:100%;min-height:320px;padding:14px;border:1px solid var(--line);background:var(--card);font:16px/1.7 Georgia,serif;color:var(--ink)}
button{margin-top:12px;padding:12px 22px;border:0;background:var(--ink);color:#fff;font:500 14px inherit;cursor:pointer}
.note{font-size:13px;color:var(--muted)}.ok{border:1px solid #b9cbbd;background:#f6f8f1;padding:10px 14px;margin:0 0 18px}
.empty{color:var(--muted);padding:30px 0}.doctors{background:#dde4ee;color:#34465b;margin-right:4px}
</style></head><body><main><a class="brand" href="/admin">therapybridge · yönetim</a>${body}</main></body></html>`,
{headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'Content-Security-Policy': ADMIN_CSP, 'X-Content-Type-Options': 'nosniff', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'}});

function tag(item) {
  if (item.state === 'answered') return '<span class="tag answered">Yanıtlandı</span>';
  return item.replyBy < Date.now() ? '<span class="tag late">Süre geçti</span>' : `<span class="tag waiting">Bekliyor · ${esc(left(item.replyBy))}</span>`;
}

export async function adminList(env, who) {
  const items = await listApplications(env);
  const rows = items.map(it => `<a class="row" href="/admin/${esc(it.id)}"><span>${it.variant === 'doctors' ? '<span class="tag doctors">Hekim</span> ' : ''}${esc(when(it.createdAt))}<br><small>Yanıt için son: ${esc(when(it.replyBy))}</small></span>${tag(it)}</a>`).join('');
  return page('Başvurular', `<h1>Başvurular</h1>
<p class="lead">Başvurular ${KEEP_HOURS} saat sonra yanıtlarıyla birlikte kendiliğinden silinir. Giriş: ${esc(who)}</p>
${rows || '<p class="empty">Şu an bekleyen başvuru yok.</p>'}`);
}

export async function adminDetail(env, id, notice = '') {
  const rec = await loadApplication(env, id);
  if (!rec) return page('Bulunamadı', '<h1>Bu başvuru artık yok</h1><p class="lead">72 saatlik süresi dolmuş ya da hiç olmamış olabilir.</p><p><a href="/admin">Listeye dön</a></p>');
  const answers = rec.answers.map(a => `<div class="qa"><p class="q">${esc(a.question)}</p><p class="a">${esc(a.answer)}</p></div>`).join('');
  return page('Başvuru', `<p><a href="/admin">← Başvurular</a></p>
${notice ? `<p class="ok">${esc(notice)}</p>` : ''}
<h1>Başvuru${rec.variant === 'doctors' ? ' <span class="tag doctors" style="font-size:13px;vertical-align:middle">Hekim</span>' : ''}</h1>
<p class="lead">Geliş: ${esc(when(rec.createdAt))} · Yanıt için son: ${esc(when(rec.replyBy))} (${esc(left(rec.replyBy))}) · ${esc(maskEmail(rec.email))}<br>
Silinme: ${esc(when(rec.createdAt + KEEP_HOURS * 3600e3))}</p>
${answers}
<form method="post" action="/admin/${esc(id)}">
<h2 style="font:normal 20px Georgia,serif;margin:26px 0 10px">Yol haritası</h2>
<textarea name="reply" required maxlength="20000" placeholder="Merhaba,&#10;&#10;Cevaplarını okudum…">${esc(rec.reply || '')}</textarea>
<p class="note">${rec.reply ? `Son gönderim: ${esc(when(rec.repliedAt))}. Değiştirip yeniden gönderirsen ziyaretçiye yeni bir e-posta gider.` : 'Gönderince yol haritası ziyaretçiye, cevaplarıyla birlikte e-postayla gider ve sitedeki "Yolculuğun" bölümünde de görünür.'}</p>
<button type="submit">${rec.reply ? 'Güncelle ve yeniden gönder' : 'Yol haritasını gönder'}</button>
</form>`);
}

export async function adminReply(request, env, id) {
  const rec = await loadApplication(env, id);
  if (!rec) return adminDetail(env, id);
  const form = await request.formData();
  const value = form.get('reply'), reply = (typeof value === 'string' ? value : '').trim().slice(0, 20000);
  if (!reply) return adminDetail(env, id, 'Yol haritası boş olamaz.');
  const saved = await saveReply(env, id, rec, reply);
  try {
    await sendRoadmap(env, {to: saved.email, reply: saved.reply, answers: saved.answers, createdAt: saved.createdAt, id, version: saved.repliedAt});
    return adminDetail(env, id, 'Yol haritası kaydedildi ve cevaplarla birlikte ziyaretçiye e-postayla gönderildi.');
  } catch (err) {
    console.error('roadmap mail failed:', err?.message);
    return adminDetail(env, id, 'Yol haritası kaydedildi ve sayfada görünüyor, ama e-posta gönderilemedi.');
  }
}

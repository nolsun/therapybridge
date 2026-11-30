// E-mails, sent through Resend (https://resend.com). Without RESEND_API_KEY (local runs)
// nothing is sent: the message is printed to the console instead.
import {KEEP_HOURS} from './store.js';

const escapeHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const dueText = date => date.toLocaleString('tr-TR', {timeZone: 'Europe/Istanbul', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});

async function send(env, {to, subject, text, html}) {
  if (!env.RESEND_API_KEY) {
    console.log(`[e-posta gönderilmedi: RESEND_API_KEY yok]\nKime: ${to}\nKonu: ${subject}\n\n${text}\n`);
    return {skipped: true};
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json'},
    body: JSON.stringify({from: env.MAIL_FROM, to: [to], subject, text, html}),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  return res.json();
}

// a quiet, readable layout that matches the site
function layout(title, bodyHtml) {
  return `<!doctype html><html lang="tr"><body style="margin:0;background:#f6e8d2;font-family:Georgia,serif;color:#253544">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font:600 20px Helvetica,Arial,sans-serif;margin:0 0 24px">therapybridge</p>
<h1 style="font-weight:normal;font-size:24px;margin:0 0 16px">${escapeHtml(title)}</h1>
${bodyHtml}
<p style="font:12px/1.6 Helvetica,Arial,sans-serif;color:#716a61;margin:32px 0 0;border-top:1px solid #d9c7b1;padding-top:16px">
therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.</p>
</div></body></html>`;
}
const p = text => `<p style="font:15px/1.7 Helvetica,Arial,sans-serif;margin:0 0 14px">${text}</p>`;

/** To the visitor, right after applying: their tracking code and a copy of their answers. */
export function sendConfirmation(env, {to, code, replyBy, answers}) {
  const due = dueText(new Date(replyBy));
  const list = answers.map(a => `${a.question}\n${a.answer}`).join('\n\n');
  const text = `Başvurun alındı

Teşekkür ederim. Cevaplarını okuyup yol haritanı hazırlayacağım ve bu adrese göndereceğim.

Takip kodun: ${code}
Tahmini hazır olma zamanı: ${due}

E-posta spam klasörüne düşerse ${env.SITE_URL} adresindeki "Yolculuğun" bölümünden bu kod ve e-posta adresinle yol haritanı görebilirsin. Bu kodu kimseyle paylaşma.

Cevapların ve yol haritan ${KEEP_HOURS} saat boyunca saklı ve gizli kalır, ardından silinir.

Cevaplarının kopyası
${list}

therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.`;
  const html = layout('Başvurun alındı',
    p('Teşekkür ederim. Cevaplarını okuyup yol haritanı hazırlayacağım ve bu adrese göndereceğim.') +
    `<div style="border:1px solid #d9c7b1;background:#fffaf1;padding:16px 18px;margin:0 0 18px">
<p style="font:11px Helvetica,Arial,sans-serif;letter-spacing:2px;color:#716a61;margin:0 0 6px">TAKİP KODUN</p>
<p style="font:600 20px ui-monospace,Menlo,monospace;letter-spacing:2px;margin:0 0 12px">${escapeHtml(code)}</p>
<p style="font:13px/1.6 Helvetica,Arial,sans-serif;color:#716a61;margin:0">Tahmini hazır olma zamanı: <strong>${escapeHtml(due)}</strong></p></div>` +
    p(`E-posta spam klasörüne düşerse <a href="${escapeHtml(env.SITE_URL)}" style="color:#253544">therapybridge</a> sayfasındaki <strong>Yolculuğun</strong> bölümünden bu kod ve e-posta adresinle yol haritanı görebilirsin. Bu kodu kimseyle paylaşma.`) +
    p(`Cevapların ve yol haritan ${KEEP_HOURS} saat boyunca saklı ve gizli kalır, ardından silinir.`) +
    `<h2 style="font-weight:normal;font-size:18px;margin:26px 0 10px">Cevaplarının kopyası</h2>` +
    answers.map(a => `<p style="font:13px/1.5 Helvetica,Arial,sans-serif;color:#716a61;margin:0 0 2px">${escapeHtml(a.question)}</p>
<p style="font:15px/1.6 Helvetica,Arial,sans-serif;margin:0 0 14px;white-space:pre-line">${escapeHtml(a.answer)}</p>`).join(''));
  return send(env, {to, subject: 'Başvurun alındı · therapybridge', text, html});
}

/** To the counselor: only that something arrived. The answers stay on the admin page. */
export function sendNewApplicationNotice(env, {replyBy}) {
  if (!env.COUNSELOR_EMAIL) return {skipped: true};
  const due = dueText(new Date(replyBy));
  const link = `${env.SITE_URL}/admin`;
  const text = `therapybridge'e yeni bir başvuru geldi.\n\nYanıt için son zaman: ${due}\nYönetim sayfası: ${link}`;
  const html = layout('Yeni başvuru', p('therapybridge\'e yeni bir başvuru geldi.') +
    p(`Yanıt için son zaman: <strong>${escapeHtml(due)}</strong>`) +
    p(`<a href="${escapeHtml(link)}" style="color:#253544">Yönetim sayfasını aç</a>`));
  return send(env, {to: env.COUNSELOR_EMAIL, subject: 'Yeni başvuru · therapybridge', text, html});
}

/** To the visitor, when the roadmap is written. */
export function sendRoadmap(env, {to, reply, createdAt}) {
  const until = dueText(new Date(createdAt + KEEP_HOURS * 3600e3));
  const text = `Yol haritan hazır

${reply}

Yol haritan ${until} tarihine kadar saklı kalır, ardından silinir. O zamana kadar ${env.SITE_URL} adresindeki "Yolculuğun" bölümünden takip kodun ve e-posta adresinle de görebilirsin.

therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.`;
  const html = layout('Yol haritan hazır',
    `<div style="border:1px solid #d9c7b1;background:#fffaf1;padding:18px 20px;margin:0 0 18px;font:16px/1.7 Georgia,serif;white-space:pre-line">${escapeHtml(reply)}</div>` +
    p(`Yol haritan <strong>${escapeHtml(until)}</strong> tarihine kadar saklı kalır, ardından silinir. O zamana kadar sayfadaki <strong>Yolculuğun</strong> bölümünden takip kodun ve e-posta adresinle de görebilirsin.`));
  return send(env, {to, subject: 'Yol haritan hazır · therapybridge', text, html});
}

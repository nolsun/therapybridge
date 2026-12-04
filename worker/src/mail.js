// E-mails, sent through Resend (https://resend.com).
// Deliverability, the part code can do (DNS records are in worker/EMAIL.md):
//  - every mail has a plain-text part next to the HTML, and the two say the same thing;
//  - one sender on the site's own domain, a monitored Reply-To, no tracking pixels or
//    rewritten links (turn tracking off in Resend too), no link other than the site itself;
//  - plain, honest subjects; a short preview line; lang, charset and a <title> in the HTML;
//  - an idempotency key, so a retried request never sends the same mail twice;
//  - a unique X-Entity-Ref-ID, so Gmail doesn't fold separate mails into one thread.
// Local runs (DEV_LOG_MAIL=true) print the mail instead of sending it. Live, a missing
// RESEND_API_KEY is an error: personal data must not end up in the worker's logs.
import {KEEP_HOURS} from './store.js';

const escapeHtml = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const dueText = date => date.toLocaleString('tr-TR', {timeZone: 'Europe/Istanbul', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});

export async function send(env, {to, subject, text, html, key}, fetcher = fetch) {
  if (!env.RESEND_API_KEY) {
    if (env.DEV_LOG_MAIL === 'true') {
      console.log(`[e-posta gönderilmedi: yerel deneme]\nKime: ${to}\nKonu: ${subject}\n\n${text}\n`);
      return {skipped: true};
    }
    throw new Error('RESEND_API_KEY is not set');
  }
  const ref = key || crypto.randomUUID();
  const replyTo = env.REPLY_TO || env.COUNSELOR_EMAIL;
  const res = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: {Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': ref},
    body: JSON.stringify({
      from: env.MAIL_FROM, to: [to], subject, text, html,
      ...(replyTo ? {reply_to: replyTo} : {}),
      headers: {'X-Entity-Ref-ID': ref},
    }),
  });
  // the error body may echo the recipient: log the status only
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
  return res.json();
}

// a quiet, readable layout that matches the site
export function layout(title, bodyHtml, preview = '') {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f6e8d2;font-family:Georgia,serif;color:#253544">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preview)}</div>
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="font:600 20px Helvetica,Arial,sans-serif;margin:0 0 24px">therapybridge</p>
<h1 style="font-weight:normal;font-size:24px;margin:0 0 16px">${escapeHtml(title)}</h1>
${bodyHtml}
<p style="font:12px/1.6 Helvetica,Arial,sans-serif;color:#716a61;margin:32px 0 0;border-top:1px solid #d9c7b1;padding-top:16px">
therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.</p>
</div></body></html>`;
}
const p = text => `<p style="font:15px/1.7 Helvetica,Arial,sans-serif;margin:0 0 14px">${text}</p>`;

/** To the visitor, right after applying: the tracking code only. No answers: the visitor's
 *  mailbox may be abroad (Gmail, Outlook), and the answers may be health data (KVKK m. 6, m. 9). */
export function sendConfirmation(env, {to, code, replyBy}) {
  const due = dueText(new Date(replyBy));
  const text = `Başvurun alındı

Teşekkür ederiz. Cevaplarını okuyup yol haritanı hazırlayacağız. Hazır olduğunda sana yeniden e-posta ile haber vereceğiz.

Takip kodun: ${code}
Tahmini hazır olma zamanı: ${due}

Gizliliğin için cevaplarını ve yol haritanı e-postayla göndermiyoruz. Yol haritanı ${env.SITE_URL} adresindeki "Yolculuğun" bölümünden bu kod ve e-posta adresinle görebilirsin. Bu kodu kimseyle paylaşma.

Başvurun ${KEEP_HOURS} saat boyunca saklı ve gizli kalır, ardından silinir.

therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.`;
  const html = layout('Başvurun alındı',
    p('Teşekkür ederiz. Cevaplarını okuyup yol haritanı hazırlayacağız. Hazır olduğunda sana yeniden e-posta ile haber vereceğiz.') +
    `<div style="border:1px solid #d9c7b1;background:#fffaf1;padding:16px 18px;margin:0 0 18px">
<p style="font:11px Helvetica,Arial,sans-serif;letter-spacing:2px;color:#716a61;margin:0 0 6px">TAKİP KODUN</p>
<p style="font:600 20px ui-monospace,Menlo,monospace;letter-spacing:2px;margin:0 0 12px">${escapeHtml(code)}</p>
<p style="font:13px/1.6 Helvetica,Arial,sans-serif;color:#716a61;margin:0">Tahmini hazır olma zamanı: <strong>${escapeHtml(due)}</strong></p></div>` +
    p(`Gizliliğin için cevaplarını ve yol haritanı e-postayla göndermiyoruz. Yol haritanı <a href="${escapeHtml(env.SITE_URL)}" style="color:#253544">therapybridge</a> sayfasındaki <strong>Yolculuğun</strong> bölümünden bu kod ve e-posta adresinle görebilirsin. Bu kodu kimseyle paylaşma.`) +
    p(`Başvurun ${KEEP_HOURS} saat boyunca saklı ve gizli kalır, ardından silinir.`),
    `Takip kodun bu e-postada. Tahmini hazır olma zamanı: ${due}`);
  return send(env, {to, subject: 'Başvurun alındı · therapybridge', text, html, key: `confirm-${code}`});
}

/** To the counselor: only that something arrived. The answers stay on the admin page. */
export function sendNewApplicationNotice(env, {replyBy, ref}) {
  if (!env.COUNSELOR_EMAIL) return {skipped: true};
  const due = dueText(new Date(replyBy));
  const link = `${env.SITE_URL}/admin`;
  const text = `therapybridge'e yeni bir başvuru geldi.\n\nYanıt için son zaman: ${due}\nYönetim sayfası: ${link}`;
  const html = layout('Yeni başvuru', p('therapybridge\'e yeni bir başvuru geldi.') +
    p(`Yanıt için son zaman: <strong>${escapeHtml(due)}</strong>`) +
    p(`<a href="${escapeHtml(link)}" style="color:#253544">Yönetim sayfasını aç</a>`), `Yanıt için son zaman: ${due}`);
  return send(env, {to: env.COUNSELOR_EMAIL, subject: 'Yeni başvuru · therapybridge', text, html, key: `notice-${ref}`});
}

/** To the visitor, when the roadmap is written: a notice only, the roadmap itself is on the site. */
export function sendRoadmap(env, {to, createdAt, id = '', version = Date.now()}) {
  const until = dueText(new Date(createdAt + KEEP_HOURS * 3600e3));
  const text = `Yol haritan hazır

Cevaplarını okuduk ve sana özel yol haritanı hazırladık.

Gizliliğin için yol haritanı e-postayla göndermiyoruz. ${env.SITE_URL} adresindeki "Yolculuğun" bölümünden takip kodun ve e-posta adresinle görebilirsin.

Yol haritan ${until} tarihine kadar saklı kalır, ardından silinir.

therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.`;
  const html = layout('Yol haritan hazır',
    p('Cevaplarını okuduk ve sana özel yol haritanı hazırladık.') +
    p(`Gizliliğin için yol haritanı e-postayla göndermiyoruz. <a href="${escapeHtml(env.SITE_URL)}" style="color:#253544">therapybridge</a> sayfasındaki <strong>Yolculuğun</strong> bölümünden takip kodun ve e-posta adresinle görebilirsin.`) +
    p(`Yol haritan <strong>${escapeHtml(until)}</strong> tarihine kadar saklı kalır, ardından silinir.`),
    'Yol haritan hazır; sitede takip kodunla görebilirsin.');
  return send(env, {to, subject: 'Yol haritan hazır · therapybridge', text, html, key: `roadmap-${id}-${version}`});
}

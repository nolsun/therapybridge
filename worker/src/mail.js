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

// same line as the site's footer
export const FOOTER_LINE = `© ${new Date().getFullYear()} therapybridge · ücretsiz ve gönüllü bir girişimdir`;

const dueText = date => date.toLocaleString('tr-TR', {timeZone: 'Europe/Istanbul', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});

export async function send(env, {to, subject, text, html, key, replyTo: replyOverride}, fetcher = fetch) {
  if (!env.RESEND_API_KEY) {
    if (env.DEV_LOG_MAIL === 'true') {
      console.log(`[e-posta gönderilmedi: yerel deneme]\nKime: ${to}\nKonu: ${subject}\n\n${text}\n`);
      return {skipped: true};
    }
    throw new Error('RESEND_API_KEY is not set');
  }
  const ref = key || crypto.randomUUID();
  const replyTo = replyOverride || env.REPLY_TO || env.COUNSELOR_EMAIL;
  const res = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: {Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': ref},
    body: JSON.stringify({
      from: env.MAIL_FROM, to: [to], subject, text, html,
      ...(replyTo ? {reply_to: replyTo} : {}),
      headers: {'X-Entity-Ref-ID': ref},
    }),
  });
  if (!res.ok) {
    // the error body may echo an address: keep Resend's reason, with every address masked
    let why = '';
    try { const e = await res.json(); why = `${e.name || ''} ${e.message || ''}`.replace(/[^\s()<>]+@[^\s()<>]+/g, '***').trim().slice(0, 240); } catch {}
    throw new Error(`Resend responded ${res.status}${why ? `: ${why}` : ''}`);
  }
  return res.json();
}

// a quiet, readable layout that matches the site
// the header is the site's own logo and wordmark, as one image (alt text if images are off)
export function layout(title, bodyHtml, preview = '', site = '') {
  const brand = site
    ? `<img src="${escapeHtml(site)}/journey/assets/email-wordmark.png" width="204" height="48" alt="therapybridge" style="display:block;border:0;outline:none;width:204px;height:auto;margin:0 0 28px;font:600 20px Helvetica,Arial,sans-serif;color:#253544">`
    : `<p style="font:600 20px Helvetica,Arial,sans-serif;margin:0 0 24px">therapybridge</p>`;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#f6e8d2;font-family:Georgia,serif;color:#253544">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preview)}</div>
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
${brand}
<h1 style="font-weight:normal;font-size:24px;margin:0 0 16px">${escapeHtml(title)}</h1>
${bodyHtml}
<p style="font:12px/1.6 Helvetica,Arial,sans-serif;color:#716a61;margin:32px 0 0;border-top:1px solid #d9c7b1;padding-top:16px">
therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.</p>
<p style="font:11px/1.6 Helvetica,Arial,sans-serif;color:#8a7d70;margin:10px 0 0">${FOOTER_LINE}</p>
</div></body></html>`;
}
const p = text => `<p style="font:15px/1.7 Helvetica,Arial,sans-serif;margin:0 0 14px">${text}</p>`;
const label = t => `<p style="font:11px Helvetica,Arial,sans-serif;letter-spacing:2px;color:#716a61;margin:24px 0 8px">${t}</p>`;
// the visitor's own answers, escaped, as HTML and as plain text
const answersHtml = answers => answers.length ? label('CEVAPLARIN') + `<div style="border-top:1px solid #d9c7b1;padding-top:14px;margin:0 0 18px">${answers.map(a => `<p style="font:13px/1.5 Helvetica,Arial,sans-serif;color:#716a61;margin:0 0 2px">${escapeHtml(a.question)}</p>
<p style="font:15px/1.6 Helvetica,Arial,sans-serif;margin:0 0 14px;white-space:pre-line">${escapeHtml(a.answer)}</p>`).join('')}</div>` : '';
const answersText = answers => answers.length ? `\nCEVAPLARIN\n${answers.map(a => `- ${a.question}\n  ${a.answer.replace(/\n/g, '\n  ')}`).join('\n\n')}\n` : '';

/** To the visitor, right after applying: the tracking code and a copy of their answers
 *  (Açık Rıza Metni 1.2: the mailbox may be abroad, KVKK m. 9/6). */
export function sendConfirmation(env, {to, code, replyBy, answers = []}) {
  const due = dueText(new Date(replyBy));
  const text = `Başvurun alındı

Teşekkür ederiz. Cevaplarını okuyup yol haritanı hazırlayacağız. Hazır olduğunda sana yeniden e-posta ile haber vereceğiz.

Takip kodun: ${code}
Tahmini hazır olma zamanı: ${due}
${answersText(answers)}
Yol haritan hazır olduğunda cevaplarınla birlikte bu adrese göndereceğiz. ${env.SITE_URL} adresindeki "Yolculuğun" bölümünden bu kod ve e-posta adresinle de görebilirsin. Bu kodu kimseyle paylaşma.

Sitedeki kaydın ${KEEP_HOURS} saat sonra silinir. Bu e-posta ise posta kutunda kalır; istemezsen silebilirsin.

therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.`;
  const html = layout('Başvurun alındı',
    p('Teşekkür ederiz. Cevaplarını okuyup yol haritanı hazırlayacağız. Hazır olduğunda sana yeniden e-posta ile haber vereceğiz.') +
    `<div style="border:1px solid #d9c7b1;background:#fffaf1;padding:16px 18px;margin:0 0 18px">
<p style="font:11px Helvetica,Arial,sans-serif;letter-spacing:2px;color:#716a61;margin:0 0 6px">TAKİP KODUN</p>
<p style="font:600 20px ui-monospace,Menlo,monospace;letter-spacing:2px;margin:0 0 12px">${escapeHtml(code)}</p>
<p style="font:13px/1.6 Helvetica,Arial,sans-serif;color:#716a61;margin:0">Tahmini hazır olma zamanı: <strong>${escapeHtml(due)}</strong></p></div>` +
    answersHtml(answers) +
    p(`Yol haritan hazır olduğunda cevaplarınla birlikte bu adrese göndereceğiz. <a href="${escapeHtml(env.SITE_URL)}" style="color:#253544">therapybridge</a> sayfasındaki <strong>Yolculuğun</strong> bölümünden bu kod ve e-posta adresinle de görebilirsin. Bu kodu kimseyle paylaşma.`) +
    p(`Sitedeki kaydın ${KEEP_HOURS} saat sonra silinir. Bu e-posta ise posta kutunda kalır; istemezsen silebilirsin.`),
    `Takip kodun ve cevaplarının kopyası bu e-postada. Tahmini hazır olma zamanı: ${due}`, env.SITE_URL);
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
    p(`<a href="${escapeHtml(link)}" style="color:#253544">Yönetim sayfasını aç</a>`), `Yanıt için son zaman: ${due}`, env.SITE_URL);
  return send(env, {to: env.COUNSELOR_EMAIL, subject: 'Yeni başvuru · therapybridge', text, html, key: `notice-${ref}`});
}

/** To the visitor, when the roadmap is written: the roadmap and their own answers.
 *  The visitor consented to this (Açık Rıza Metni 1.2: the mailbox may be abroad, KVKK m. 9/6).
 *  Everything they or the counselor wrote is escaped; the only link is the site itself. */
export function sendRoadmap(env, {to, reply = '', answers = [], createdAt, id = '', version = Date.now()}) {
  const until = dueText(new Date(createdAt + KEEP_HOURS * 3600e3));
  const block = t => `<div style="border:1px solid #d9c7b1;background:#fffaf1;padding:18px 20px;margin:0 0 22px;font:15px/1.7 Georgia,serif;white-space:pre-line">${escapeHtml(t)}</div>`;
  const keepNote = `Sitedeki kaydın ${until} tarihinde silinir. Bu e-posta ise posta kutunda kalır; istemezsen silebilirsin.`;
  const text = `Yol haritan hazır

Cevaplarını okuduk ve sana özel yol haritanı hazırladık.

YOL HARİTAN
${reply}
${answersText(answers)}
Yol haritanı ${env.SITE_URL} adresindeki "Yolculuğun" bölümünden takip kodun ve e-posta adresinle de görebilirsin.

${keepNote}

therapybridge bir acil durum hizmeti değildir. Acil durumlar için 112'yi arayın.`;
  const html = layout('Yol haritan hazır',
    p('Cevaplarını okuduk ve sana özel yol haritanı hazırladık.') +
    label('YOL HARİTAN') + block(reply) +
    answersHtml(answers) +
    p(`Yol haritanı <a href="${escapeHtml(env.SITE_URL)}" style="color:#253544">therapybridge</a> sayfasındaki <strong>Yolculuğun</strong> bölümünden takip kodun ve e-posta adresinle de görebilirsin.`) +
    p(escapeHtml(keepNote)),
    'Yol haritan hazır; bu e-postada cevaplarınla birlikte.', env.SITE_URL);
  return send(env, {to, subject: 'Yol haritan hazır · therapybridge', text, html, key: `roadmap-${id}-${version}`});
}

/** Contact form -> CONTACT_EMAIL. Nothing is stored; Reply-To is the sender, so a plain reply answers them.
 *  The sender consented to this (Açık Rıza Metni 1.2, the mail service may be abroad). */
export function sendContactMessage(env, {from, message, ref}) {
  const to = env.CONTACT_EMAIL || env.COUNSELOR_EMAIL;
  if (!to) throw new Error('CONTACT_EMAIL is not set');
  const text = `therapybridge iletişim formundan yeni bir mesaj var.\n\nGönderen: ${from}\n\n${message}\n\nBu e-postayı yanıtladığında yanıtın doğrudan gönderene gider.`;
  const html = layout('İletişim formundan mesaj',
    p(`Gönderen: <strong>${escapeHtml(from)}</strong>`) +
    `<div style="border:1px solid #d9c7b1;background:#fffaf1;padding:16px 18px;margin:0 0 18px;font:15px/1.7 Helvetica,Arial,sans-serif;white-space:pre-line">${escapeHtml(message)}</div>` +
    p('Bu e-postayı yanıtladığında yanıtın doğrudan gönderene gider.'),
    'therapybridge iletişim formundan yeni bir mesaj', env.SITE_URL);
  return send(env, {to, subject: 'İletişim formu · therapybridge', text, html, key: `contact-${ref}`, replyTo: from});
}

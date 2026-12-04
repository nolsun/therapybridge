// Last stop: the visitor shares an e-mail address to get their roadmap, and can later look
// it up with the tracking code + that e-mail (header "Yolculuğun" opens #trackDialog).
// Talks to the server only on submit.
import {addWorkingHours} from './workdays.js';

const API = document.querySelector('meta[name="truesupport-api"]')?.content || '/api';
const CODE_PATTERN = /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/;   // see the server: 16 chars from a 32-letter alphabet
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Local preview only (no server yet): answers like the real server would, so the flow can be
// tried. Never active on the published site or once the truesupport-api meta is set.
const DEMO = !document.querySelector('meta[name="truesupport-api"]') &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
export const DEMO_CODE = 'TEST-2345-ABCD-WXYZ', DEMO_EMAIL = 'test@ornek.com';
const DEMO_REPLY = `Merhaba,

Cevaplarını okuduk, paylaştığın için teşekkür ederiz. Bu bir örnek yol haritasıdır; gerçek yol haritan cevaplarına göre hazırlanacak.

1. İlk adım: Seni en çok zorlayan konuyu kısa bir not olarak yaz. Görüşmede nereden başlayacağını bilmek işini kolaylaştırır.
2. Terapistle tanışma: İlk görüşmede sürecin nasıl ilerleyeceğini, ne kadar süreceğini ve ücretlendirmeyi sormaktan çekinme.
3. Kendine zaman tanı: Uyum hissi çoğu zaman birkaç görüşmede oluşur.

Sevgiyle,
therapybridge`;
let demoEmail = DEMO_EMAIL;
function demo(path, body) {
  if (path === '/applications') { demoEmail = body.email.toLowerCase(); return {ok: true, status: 200, data: {code: DEMO_CODE, validHours: 72}}; }
  const match = body.code === DEMO_CODE && [DEMO_EMAIL, demoEmail].includes(String(body.email).toLowerCase());
  if (path === '/status') return match ? {ok: true, status: 200, data: {state: 'answered', reply: DEMO_REPLY}} : {ok: false, status: 404, data: {}};
  if (path === '/contact') return {ok: true, status: 200, data: {sent: true}};
  if (path === '/delete') return match ? {ok: true, status: 200, data: {deleted: true}} : {ok: false, status: 404, data: {}};
  return {ok: false, status: 404, data: {}};
}

async function post(path, body) {
  if (DEMO) { await new Promise(r => setTimeout(r, 500)); return demo(path, body); }
  const res = await fetch(API + path, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    credentials: 'omit',
    body: JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch { /* empty or non-JSON body */ }
  return {ok: res.ok, status: res.status, data};
}

export const normaliseCode = raw => {
  const chars = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return chars.match(/.{1,4}/g)?.join('-') || '';
};

export function initDelivery({answers, summaryItems, onChange}) {
  const root = document.querySelector('#room');
  if (!root) return;
  // e-mail request: the server stores it and answers with a one-off tracking code
  const form = root.querySelector('#delivery-email'), status = form.querySelector('.form-status');
  const trap = Object.assign(document.createElement('input'), {type: 'text', name: 'website', tabIndex: -1, autocomplete: 'off'});
  trap.className = 'hp'; trap.setAttribute('aria-hidden', 'true');
  form.prepend(trap);                                  // bots fill it, people never see it
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = form.email.value.trim();
    if (!EMAIL_PATTERN.test(email)) { status.textContent = 'Lütfen geçerli bir e-posta adresi yaz.'; form.email.focus(); return; }
    if (!form.adult.checked) { status.textContent = 'Başvuru yalnızca 18 yaşından büyükler içindir; lütfen yaş onayını işaretle.'; return; }
    if (!form.consent.checked) { status.textContent = 'Cevaplarını okuyabilmem için açık rıza kutusunu işaretlemen gerekiyor.'; return; }
    const button = form.querySelector('button[type=submit]');
    button.disabled = true; status.textContent = 'Gönderiliyor…';
    try {
      const items = summaryItems();
      const {ok, status: code, data} = await post('/applications', {email, consent: true, adult: true, website: trap.value, answers: items, variant: document.documentElement.dataset.variant || 'main'});
      if (!ok) throw Object.assign(new Error(data.message || ''), {code, field: data.field});
      status.textContent = '';
      // the question and form give way to a confirmation view with the code and countdown
      const done = root.querySelector('.delivery-done'), card = done.querySelector('.code-card');
      done.querySelector('.done-email').textContent = email;
      card.querySelector('.tracking-code').textContent = data.code;
      card.querySelector('.code-hours').textContent = data.validHours ?? 72;
      // reply countdown: 24 working hours (the server's replyBy when it sends one)
      startCountdown(card, data.replyBy ? new Date(data.replyBy) : addWorkingHours(new Date(), 24));
      // a copy of the answers, made in the browser: it never touches a server
      for (const field of form.querySelectorAll('input')) field.disabled = true;
      root.querySelector('.delivery-ask').hidden = true;
      // the confirmation opens as a window; the page keeps a short summary that can reopen it
      const summary = root.querySelector('.done-summary');
      summary.querySelector('.tracking-code-inline').textContent = data.code;
      summary.hidden = false;
      root.querySelector('.restart').hidden = false;
      done.showModal(); done.scrollTop = 0;
    } catch (err) {
      button.disabled = false;
      if (err.field === 'email') { status.textContent = 'Bu e-posta adresine ulaşılamıyor gibi görünüyor; lütfen adresi kontrol et.'; form.email.focus(); return; }
      status.textContent = err.code === 429 ? 'Çok kısa sürede birden fazla başvuru geldi; lütfen biraz sonra tekrar dene.'
        : err.code ? 'Başvurun şu anda alınamadı; lütfen daha sonra tekrar dene.'
        : 'Başvuru sistemine şu anda ulaşılamıyor; lütfen daha sonra tekrar dene.';
    }
  });

  // confirmation window: closes with ✕, Tamam, Esc or a tap outside; the summary on the page reopens it
  {
    const done = root.querySelector('.delivery-done');
    done.querySelectorAll('[data-close-done]').forEach(b => b.addEventListener('click', () => done.close()));
    done.addEventListener('click', e => { if (e.target !== done) return; const r = done.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) done.close(); });
    root.querySelector('[data-reopen-done]').addEventListener('click', () => { done.showModal(); done.scrollTop = 0; });
  }

  // tracking dialog: opened from the header, shows the roadmap for a valid code + e-mail
  const dialog = document.querySelector('#trackDialog');
  document.querySelectorAll('[data-open-track]').forEach(b => b.addEventListener('click', () => dialog.showModal()));
  dialog.querySelector('[data-close-track]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });   // backdrop
  const track = dialog.querySelector('#track'), trackStatus = track.querySelector('.form-status');
  const intro = dialog.querySelector('.track-intro'), result = dialog.querySelector('.track-result');
  // once the roadmap is shown only it stays on screen; closing the dialog clears it
  const showForm = show => { track.hidden = intro.hidden = !show; result.hidden = show; };
  // deleting an application (KVKK: withdrawing consent / erasure), only after a successful look-up
  const deleteBox = dialog.querySelector('.track-delete'), confirmBox = deleteBox.querySelector('.delete-confirm'), deleteStatus = deleteBox.querySelector('.delete-status');
  let lookedUp = null;
  const resetDelete = () => { deleteBox.hidden = true; confirmBox.hidden = true; deleteBox.querySelector('.delete-start').hidden = false; deleteStatus.textContent = ''; lookedUp = null; };
  deleteBox.querySelector('.delete-start').addEventListener('click', e => { e.currentTarget.hidden = true; confirmBox.hidden = false; });
  deleteBox.querySelector('.delete-no').addEventListener('click', () => { confirmBox.hidden = true; deleteBox.querySelector('.delete-start').hidden = false; });
  deleteBox.querySelector('.delete-yes').addEventListener('click', async () => {
    if (!lookedUp) return;
    deleteStatus.textContent = 'Siliniyor…';
    try {
      const {ok, status: http} = await post('/delete', lookedUp);
      if (http === 429) { deleteStatus.textContent = 'Çok fazla deneme yapıldı; lütfen biraz sonra tekrar dene.'; return; }
      if (!ok) { deleteStatus.textContent = 'Başvuru bulunamadı; süresi dolmuş ve zaten silinmiş olabilir.'; return; }
      confirmBox.hidden = true; result.hidden = true; track.hidden = true; intro.hidden = true; trackStatus.textContent = '';
      deleteStatus.textContent = 'Başvurun ve tüm verilerin silindi.';
      lookedUp = null;
    } catch { deleteStatus.textContent = 'Başvuru sistemine şu anda ulaşılamıyor; lütfen daha sonra tekrar dene.'; }
  });
  dialog.addEventListener('close', () => {
    showForm(true); track.reset(); trackStatus.textContent = '';
    result.querySelector('.reply-text').textContent = '';
    resetDelete();
  });
  track.code.addEventListener('input', () => { track.code.value = normaliseCode(track.code.value); });
  track.addEventListener('submit', async e => {
    e.preventDefault();
    resetDelete();
    const code = normaliseCode(track.code.value);
    if (!CODE_PATTERN.test(code)) { trackStatus.textContent = 'Kod 16 karakterden oluşur (XXXX-XXXX-XXXX-XXXX).'; return; }
    const email = track.email.value.trim();
    if (!EMAIL_PATTERN.test(email)) { trackStatus.textContent = 'Lütfen başvururken yazdığın e-posta adresini gir.'; track.email.focus(); return; }
    trackStatus.textContent = 'Bakılıyor…';
    try {
      const {ok, status: http, data} = await post('/status', {code, email});
      if (http === 429) { trackStatus.textContent = 'Çok fazla deneme yapıldı; lütfen biraz sonra tekrar dene.'; return; }
      if (!ok) { trackStatus.textContent = 'Bu kod ve e-posta adresiyle bir yol haritası bulunamadı ya da 72 saatlik süresi doldu.'; return; }
      lookedUp = {code, email};
      deleteBox.hidden = false;
      if (data.state !== 'answered') { trackStatus.textContent = 'Başvurun elimizde; yol haritan hazır olduğunda burada görünecek ve e-postana bir bildirim gelecek.'; return; }
      trackStatus.textContent = '';
      result.querySelector('.reply-text').textContent = data.reply;   // text only, never HTML
      showForm(false);
      dialog.scrollTop = 0;
    } catch {
      trackStatus.textContent = 'Başvuru sistemine şu anda ulaşılamıyor; lütfen daha sonra tekrar dene.';
    }
  });
}

// Counts down to the reply deadline every second; days appear when it is more than 24 h away
// (a weekend or holiday in between).
let countdownTimer = 0;
function startCountdown(card, due) {
  const time = card.querySelector('.countdown-time');
  card.querySelector('.countdown-due').textContent = due.toLocaleString('tr-TR',
    {timeZone: 'Europe/Istanbul', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'});
  const two = n => String(n).padStart(2, '0');
  const tick = () => {
    const left = Math.max(0, Math.round((due - Date.now()) / 1000));
    if (!left) { time.textContent = 'Yol haritan hazır olmalı'; clearInterval(countdownTimer); return; }
    const d = Math.floor(left / 86400), h = Math.floor(left % 86400 / 3600), m = Math.floor(left % 3600 / 60), s = left % 60;
    time.textContent = `${d ? `${d} gün ` : ''}${two(h)}:${two(m)}:${two(s)}`;
  };
  clearInterval(countdownTimer); tick(); countdownTimer = setInterval(tick, 1000);
}

// Contact form (footer "İletişim"): sent straight on to the counselor's address, never stored.
{
  const dialog = document.querySelector('#contactDialog');
  if (dialog) {
    const form = dialog.querySelector('#contact'), status = form.querySelector('.form-status'), done = dialog.querySelector('.contact-done');
    const intro = dialog.querySelector('.contact-intro');
    const reset = () => { form.hidden = intro.hidden = false; done.hidden = true; status.textContent = ''; };
    document.querySelectorAll('[data-open-contact]').forEach(b => b.addEventListener('click', () => { reset(); dialog.showModal(); dialog.scrollTop = 0; }));
    dialog.querySelectorAll('[data-close-contact]').forEach(b => b.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', e => { if (e.target !== dialog) return; const r = dialog.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const email = form.email.value.trim(), message = form.message.value.trim();
      if (!EMAIL_PATTERN.test(email)) { status.textContent = 'Lütfen geçerli bir e-posta adresi yaz.'; form.email.focus(); return; }
      if (message.length < 10) { status.textContent = 'Mesajın biraz kısa; birkaç kelime daha yazar mısın?'; form.message.focus(); return; }
      if (!form.consent.checked) { status.textContent = 'Mesajını iletebilmemiz için açık rıza kutusunu işaretlemen gerekiyor.'; return; }
      const button = form.querySelector('button[type=submit]');
      button.disabled = true; status.textContent = 'Gönderiliyor…';
      try {
        const {ok, status: code} = await post('/contact', {email, message, consent: true, website: form.website.value});
        if (!ok) throw Object.assign(new Error(''), {code});
        form.reset(); form.hidden = intro.hidden = true; done.hidden = false; status.textContent = '';
      } catch (err) {
        status.textContent = err.code === 429 ? 'Çok kısa sürede birden fazla mesaj geldi; lütfen biraz sonra tekrar dene.'
          : err.code === 400 ? 'Mesajın gönderilemedi; e-posta adresini ve mesajını kontrol eder misin?'
          : 'Mesajın şu anda gönderilemedi; lütfen daha sonra tekrar dene ya da merhaba@pskdanonurguzel.com adresine yaz.';
      } finally { button.disabled = false; }
    });
  }
}

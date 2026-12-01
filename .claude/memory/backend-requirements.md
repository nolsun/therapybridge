---
name: backend-requirements
description: "therapybridge Cloudflare Worker backend (deferred) - agreed requirements to build in, incl. the confirmation e-mail with answers copy + tracking code"
metadata:
  node_type: memory
  type: project
  originSessionId: 2572279e-d279-4afc-95f7-fb69dec45d61
  modified: 2026-11-29T22:59:15.360Z
---

The roadmap backend will be a Cloudflare Worker (user's choice); building it was deferred on 2026-11-29 ("önce tasarımsal detayları halledelim"). Agreed requirements so far:

- **Confirmation e-mail (asked 2026-11-30):** right after a submission, e-mail the visitor a copy of their answers together with their tracking code.
- POST /applications {email, consent, website (honeypot), answers[]} -> {code, validHours: 72, replyBy}; replyBy = 24 working hours (weekends and TR official holidays excluded, same rules as journey/workdays.js).
- POST /status needs code AND the e-mail used when applying; returns {state, reply}. Roadmap kept 72 h, then deleted.
- Store codes hashed, rate-limit both endpoints, an admin page to write replies.
- Point meta[name="truesupport-api"] at the deployed URL; that also switches off the localhost demo mode in journey/delivery.js.
- Placeholders still to fill: aydınlatma metni link.

**Why:** the user wants these remembered for when the backend is written.

**Status (30 Kasım 2026):** written in `worker/` and tested locally (`npm test`: 26 checks, plus a full browser run); not deployed. User's choices: Resend for e-mail, Cloudflare Access for /admin, content-free "yeni başvuru" notice to the counselor. Deploy steps: worker/README.md.

**Change (1 Aralık 2026, KVKK):** the user dropped "e-mail a copy of the answers". Reason: answers can be health data, and mailboxes such as Gmail sit abroad (KVKK m. 9; Kurul 2019/157). Now: e-mails carry only the tracking code and a "yol haritan hazır" notice; the visitor gets a copy of the answers via a browser-only "Cevaplarımı indir" button; the visitor can delete via /api/delete. Hosting moves to a Turkish provider (to be chosen), because the user can't sign KVKK standard contracts with Cloudflare/Resend.

**How to apply:** when starting the Worker, build from this list and confirm it with the user first. Related: [[no-canva]]

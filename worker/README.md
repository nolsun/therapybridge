# therapybridge arka planı (Cloudflare Worker)

> **Not (1 Aralık 2026):** KVKK gereği verilerin yurt dışına çıkmaması kararlaştırıldı. Bu kod, Türkiye'deki bir sunucuya (VPS) uyarlanacak. Şifreleme, doğrulama, e-posta ve test mantığı aynen kullanılacak. Taşınırken şunlara uyulmalı:
> - Sunucu erişim kayıtlarında IP adresleri en fazla 7 gün tutulmalı (aydınlatma metni böyle söylüyor).
> - Yedeklerde başvuru verisi bulunmamalı.
> - E-postalar Türkiye'deki sağlayıcının SMTP sunucusundan gönderilmeli.

Tek bir Worker hem siteyi (`index.html`, `journey/`) hem de API'yi sunar. Henüz Cloudflare'e bağlanmadı; aşağıdaki adımlar yayına alırken yapılacak.

## Ne yapar
- **POST /api/applications**: Başvuruyu alır. Takip kodu üretir ve yanıt için son zamanı hesaplar: 24 iş saati, `journey/workdays.js` ile aynı kural. Ziyaretçiye cevaplarının kopyası ve takip koduyla bir e-posta gönderir. Danışmana yalnızca "Yeni başvuru var" yazan, içeriksiz bir bildirim gider.
- **POST /api/status**: Takip kodu ve e-posta birlikte doğruysa durumu ya da yol haritasını döner. Kod ya da e-posta yanlışsa ikisinde de aynı yanıt verilir.
- **/admin**: Danışmanın sayfası. Başvuruları listeler, cevapları gösterir, yol haritası yazılır. Gönderilen yol haritası ziyaretçiye e-postayla gider. Sayfa Cloudflare Access ile korunur, Worker da giriş imzasını ayrıca doğrular.
- **Gizlilik**:
  - Başvurular AES-256-GCM ile şifrelenip Workers KV'de tutulur ve 72 saat sonra yanıtlarıyla birlikte kendiliğinden silinir.
  - Takip kodları ve e-postalar yalnızca HMAC özeti (hash) olarak saklanır.
  - Yönetim sayfasında e-posta maskeli görünür.
  - IP başına hız sınırı vardır: dakikada 5 başvuru, 10 sorgu.
  - Gizli "website" alanını dolduran botlara başarılı yanıt verilir ama hiçbir şey kaydedilmez.

## Yerelde çalıştırma (hesap gerekmez)
```bash
cd worker
npm install
cp .dev.vars.example .dev.vars   # ardından: npm run keys → çıkan iki satırı .dev.vars'a yapıştır
npm run dev                      # http://127.0.0.1:8787  (site + API + /admin)
npm test                         # başka bir terminalde: birim + uçtan uca güvenlik testleri
```
Yerelde e-postalar gönderilmez, terminale yazılır. `/admin` sayfası yalnızca localhost'ta Access olmadan açılır (`ADMIN_DEV_BYPASS=true`).
`python3 -m http.server` ile açılan sitede eski deneme modu çalışmaya devam eder.

## Yayına alma
1. **Cloudflare hesabı ve alan adı.** `npx wrangler login`
2. **KV alanı.** `npx wrangler kv namespace create APPS` komutunun verdiği id'yi `wrangler.toml` dosyasındaki `REPLACE_WITH_KV_NAMESPACE_ID` yerine yazın.
3. **Gizli anahtarlar.** `npm run keys` iki anahtar üretir. Ardından:
   - `npx wrangler secret put ENC_KEY`
   - `npx wrangler secret put CODE_PEPPER`

   Bu anahtarları güvenli bir yerde saklayın. ENC_KEY değişirse mevcut başvurular okunamaz.
4. **Resend ve e-posta DNS kayıtları.** Adım adım anlatım `EMAIL.md` dosyasında: SPF, DKIM, DMARC, yanıt adresi, izlemeyi kapatma ve mail-tester ile test. API anahtarı için: `npx wrangler secret put RESEND_API_KEY`
5. **`wrangler.toml` içindeki `[vars]` alanı.**
   - `SITE_URL`: sitenin adresi
   - `MAIL_FROM`: doğrulanmış alan adından bir gönderen adresi
   - `COUNSELOR_EMAIL`: bildirimlerin gideceği adres
   - `REPLY_TO`: ziyaretçi yanıtlarının gideceği adres
6. **Cloudflare Access.**
   - Zero Trust → Access → Applications bölümünde bir "Self-hosted" uygulama oluşturun.
   - Alan adı: `<site>/admin*`. Kural: yalnızca sizin e-postanız; giriş yöntemi "One-time PIN".
   - Uygulamanın **AUD tag** değerini `ACCESS_AUD` alanına, ekip alan adını (`xxx.cloudflareaccess.com`) `ACCESS_TEAM_DOMAIN` alanına yazın.
7. **Yayınlama.** `npm run deploy`. Ardından Workers → therapybridge → Settings → Domains & Routes bölümünden alan adınızı bağlayın.
8. **Kontrol.** Siteden bir deneme başvurusu yapın, e-postayı ve `/admin` sayfasını kontrol edin.
9. **Arama motorları.** Hazır olunca `index.html` içindeki `noindex` satırını kaldırın.

## Güvenlik önlemleri ve testler
- `test/unit.test.mjs` sunucu gerektirmez. Şunları sınar:
  - takip kodlarının rastgeleliği ve dağılımı
  - şifrelemenin kurcalanmaya dayanıklılığı
  - Cloudflare Access imzası: sahte imza, `alg: none` hilesi, süresi dolmuş belirteç, yanlış uygulama ya da ekip
  - e-posta doğrulama (30 saldırı amaçlı adres)
  - e-postalarda zararlı kodun etkisizleşmesi
  - canlıda kişisel verinin kayıtlara düşmemesi
- `test/api.test.mjs` çalışan yerel sunucuya karşı çalışır. Şunları sınar:
  - CSRF ve yanlış içerik türü
  - büyük istekler
  - başlık enjeksiyonu
  - zararlı kodun yönetim sayfasında etkisiz kalması
  - yetkisiz yönetim erişimi
  - güvenlik başlıkları
  - 300 rastgele bozuk istekle çökme denemesi
  - hız sınırı
- Site ve yönetim sayfası sıkı bir CSP ile sunulur. Başka siteden kod yüklenemez, sayfa çerçeveye alınamaz. Statik dosyalar için başlıklar kökteki `_headers` dosyasındadır.

## Notlar
- Yanıt süresi kuralı `journey/workdays.js` dosyasından gelir. 2028 dini bayramları her iki taraf için de oraya eklenmelidir.
- Yayından önce aydınlatma metni bağlantısının doldurulması gerekiyor.

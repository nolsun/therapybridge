# E-postaların spama düşmemesi için

E-postaların gelen kutusuna ulaşması büyük ölçüde **alan adının kimliğini kanıtlamasına** bağlıdır. Bunun için SPF, DKIM ve DMARC denen üç DNS kaydı gerekir. Gmail ve Yahoo 2024'ten beri bu üçü olmayan göndericilerin postalarını spama atıyor ya da reddediyor. Bu kayıtlar ancak Cloudflare ve Resend hesapları açıldığında girilebilir. Aşağıdaki adımlar o gün için hazırlandı.

Aşağıda alan adı `therapybridge.com` diye yazıldı. Gerçek alan adınızla değiştirin.

## 1. Resend'de alan adını doğrulayın
1. resend.com'da **Domains → Add Domain** bölümüne `therapybridge.com` yazın. Bölge olarak **Ireland (eu-west-1)** seçin; Türkiye'ye yakındır ve KVKK açısından AB'de kalır.
2. Resend size kayıtları verir. Kayıtlar genelde şöyledir, ama **değerleri Resend'in ekranından birebir kopyalayın**:

| Tür | Ad (Name) | Değer | Ne işe yarar |
|---|---|---|---|
| TXT | `resend._domainkey` | `p=MIGfMA0G...` (uzun anahtar) | **DKIM**: e-postanın gerçekten sizden geldiğini imzalar |
| MX | `send` | `feedback-smtp.eu-west-1.amazonses.com` (öncelik 10) | geri dönen (bounce) postaları Resend'e iletir |
| TXT | `send` | `v=spf1 include:amazonses.com ~all` | **SPF**: Resend'in sizin adınıza gönderebileceğini söyler |

3. Cloudflare'de **DNS → Records** bölümünden bu kayıtları ekleyin. Resend'deki "Auto configure" düğmesi Cloudflare'e bağlanıp kayıtları kendisi de ekleyebilir. Ardından Resend'de **Verify** düğmesine basın; birkaç dakika içinde "Verified" görünmeli.

## 2. DMARC kaydını ekleyin
Cloudflare DNS'e şu kaydı ekleyin:

| Tür | Ad | Değer |
|---|---|---|
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@therapybridge.com; adkim=r; aspf=r` |

- `p=none` ile başlayın: kimse engellenmez, sadece rapor toplanır. Cloudflare'in **Email → DMARC Management** bölümü bu raporları ücretsiz ve okunaklı gösterir.
- 2–4 hafta boyunca raporlarda sorun yoksa değeri `p=quarantine` yapın. Bu, başkalarının sizin adınıza sahte e-posta göndermesini de engeller.

## 3. Gelen yanıtları alın
Ziyaretçi e-postaya "yanıtla" derse yanıt `REPLY_TO` adresine gider. Bu adresin gerçekten çalışması güven için önemlidir. Cloudflare **Email → Email Routing** ile ücretsiz kurabilirsiniz:
1. Email Routing'i açın. Cloudflare kök alan adı için gereken MX ve SPF kayıtlarını kendisi ekler. Bunlar `send` alt alan adındaki Resend kayıtlarıyla çakışmaz.
2. `merhaba@therapybridge.com` → kişisel e-posta adresiniz şeklinde bir yönlendirme kuralı ekleyin.
3. DMARC raporları için `dmarc@therapybridge.com` adresini de aynı şekilde yönlendirin ya da Cloudflare DMARC Management'ı kullanın.

## 4. Worker ayarları (`wrangler.toml` → `[vars]`)
```toml
SITE_URL = "https://therapybridge.com"
MAIL_FROM = "therapybridge <yolharitasi@therapybridge.com>"   # doğrulanmış alan adından, Gmail değil
REPLY_TO = "merhaba@therapybridge.com"                        # Email Routing ile size yönlenen adres
COUNSELOR_EMAIL = "kisisel@adresiniz.com"                     # yeni başvuru bildirimi buraya
```
**Gönderen adresi asla @gmail.com gibi ücretsiz bir adres olmamalı.** Böyle bir adres DMARC'tan geçemez ve e-postalar doğrudan spama düşer.

## 5. Resend'de izlemeyi kapatın
**Domains → therapybridge.com → Configuration** bölümünde **Open tracking** ve **Click tracking** seçeneklerini kapalı tutun:
- Açılma izleme görünmez bir piksel ekler. Tıklama izleme bağlantıları başka bir adrese çevirir; spam filtreleri bundan hoşlanmaz.
- Bu tür izleme gizlilik sözümüzle de çelişir.

## 6. Kodun zaten yaptıkları
- Her e-postada HTML'in yanında aynı içeriği taşıyan düz metin bölüm var.
- Tek gönderen, çalışan bir Reply-To adresi var. Siteden başka bağlantı, görsel ya da takip pikseli yok.
- Konular sade: "Başvurun alındı · therapybridge". Büyük harf, ünlem ya da "ücretsiz!" gibi spam kelimeleri yok.
- HTML'de dil, karakter seti ve başlık tanımlı. Gelen kutusunda görünen kısa bir önizleme satırı var.
- Aynı e-posta iki kez gönderilmez (Idempotency-Key). Gmail ayrı e-postaları tek konuşmada birleştirmez (X-Entity-Ref-ID).
- **Geri dönen e-postaları önleme:**
  - Başvuru kaydedilmeden önce e-posta adresinin alan adı DNS'te kontrol ediliyor.
  - E-posta alamayan ya da var olmayan alan adları (`ornek.com` gibi yazım hataları dahil) reddediliyor ve ziyaretçiden adresi kontrol etmesi isteniyor.
  - Geri dönen e-postalar gönderici itibarını en çok düşüren şeydir.
  - DNS kontrolü yavaş kalırsa ya da hata verirse ziyaretçi geri çevrilmez.
- Resend, geri dönen ya da şikâyet edilen adresleri otomatik olarak listeden çıkarır.

## 7. Yayından önce test
1. **mail-tester.com** sitesinin verdiği adrese siteden bir deneme başvurusu yapın. Hedef 10/10.
2. Gmail'e bir deneme gönderin, e-postada **⋮ → Orijinali göster** seçeneğini açın. **SPF: PASS, DKIM: PASS, DMARC: PASS** görmelisiniz.
3. İlk haftalarda gönderim sayısı zaten düşük olacak. Yeni alan adları az ve düzenli gönderimle itibar kazanır; toplu deneme göndermeyin.

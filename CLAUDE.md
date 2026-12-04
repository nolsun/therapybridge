# therapybridge — proje notları

Bu dosya, projeye başka bir bilgisayardan devam eden Claude oturumları için bağlam taşır.
Kullanıcı bir psikolojik danışman; Türkçe konuşur, yanıtlar Türkçe olmalı.

## Proje
- Türkçe, statik bir site. Marka adı **therapybridge**, her zaman küçük harfle yazılır. Slogan: "terapiye başlamadan önce".
- Sayfa kaydırmayla ilerleyen izometrik bir yolculuk. Ziyaretçi merdivenden iniyor; her sahanlıkta bir soru ve pastel boya tarzında bir sahne var.
- Son durakta e-posta isteniyor. Ziyaretçi bir takip kodu alıyor ve 24 iş saatinden geriye sayan bir sayaç görüyor. Kod, "Yolculuğun" bölümünden kod ve e-posta ile tekrar sorgulanabiliyor.
- Kurulum ya da build yok. `index.html` + `journey/*.js` (ES modülleri) + `journey/style.css`.

## Çalıştırma
```bash
python3 -m http.server 8000 --bind 127.0.0.1
```
Ardından http://localhost:8000 adresini açın. Ayar `.claude/launch.json` içinde (adı `truesupport`).

**Demo modu:** yalnızca localhost'ta ve `meta[name="truesupport-api"]` yoksa açılır. Test bilgileri:
- Kod: `TEST-2345-ABCD-WXYZ`
- E-posta: `test@ornek.com`

Bu değerler `journey/delivery.js` içinde tanımlı.

## Dosyalar
- `journey/app.js`
  - SVG dünyası `mountWorld()` içinde çiziliyor.
  - Soru akışı ve zorunlu soru kontrolü burada: `isAnswered`, `firstOpenScene`, `nudge` (karakter el sallar), `goToScene`, `scrollLimit`.
  - Mobilde not paneli klavyenin üstünde açılan bir kart (`--kb`, visualViewport ile).
  - **Sahne düzeni (4 Aralık 2026, kullanıcının isteği):** Sayfa hiç kaymıyor (`html,body{overflow:hidden}`). Ekranda başlık, çizim ve tek bir durak var. Duraklar arasında yalnızca düğmelerle geçiliyor: "İlk adımı at", "Yola devam et", "Geri dön", harita noktaları ve sahanlıklar (`showScene`). `.story` programatik olarak kayıyor. Uzun bir durak kendi içinde kayıyor. Kaydırmayla durak değiştirmeyi geri getirme; iPhone'da adres çubuğu oynayınca ekran zıplıyordu.
- `journey/delivery.js`: gönderim, demo modu, takip kodu dialogu ve geri sayım.
- `journey/workdays.js`: Türkiye saatiyle (UTC+3) iş saati hesabı.
  - Hafta sonları ve resmî tatiller sayılmaz.
  - Arife günleri ve 28 Ekim yalnızca 13:00'e kadar sayılır.
  - Dini bayramlar 2026–2027 için girildi; 2028 henüz eklenmedi.
- `journey/option-symbols.js`: seçenek ikonları ve balon standının yerleşimi.
- `journey/assets/`:
  - Karakter PNG'leri, `logo-variants/logo-1.png` (seçilen pastel logo), Nunito fontu.
  - Ziyaretçi ölçeği: baş 13.7 birim, boy 81.7 birim (170 cm). Yeni figürleri buna göre ölçekleyin.
- `worker/`: Cloudflare Worker arka planı. Kod yazıldı ve yerelde test edildi, henüz Cloudflare'e bağlanmadı.
  - Tek Worker hem siteyi hem `/api/applications`, `/api/status` ve `/admin` adreslerini sunuyor.
  - KV'de şifreli kayıt tutuluyor, 72 saat sonra kendiliğinden siliniyor.
  - E-posta için Resend, yönetim sayfası girişi için Cloudflare Access kullanılıyor. Yeni başvuruda danışmana içeriksiz bildirim gidiyor.
  - Yerelde çalıştırmak için: `cd worker && npm install && npm run dev`, ardından `npm test`.
  - Yayına alma adımları `worker/README.md` içinde. E-postaların spama düşmemesi için gereken DNS kayıtları ve Resend ayarları `worker/EMAIL.md` içinde.
  - Güvenlik testleri `npm test` ile çalışıyor: 85 birim + 64 uçtan uca kontrol (uçtan uca için geçici `.dev.vars`: ENC_KEY, CODE_PEPPER, ADMIN_DEV_BYPASS=true, DEV_LOG_MAIL=true).
  - Yayına çıkmayacak dosyalar kökteki `.assetsignore` dosyasında listeli.

## therapybridge/doctors (1 Aralık 2026)
> **Durduruldu (4 Aralık 2026):** Kullanıcı hekim versiyonunu şimdilik bekletiyor, ağırlık ana sitede. Yapılanlar `main`'de duruyor; kullanıcı istemeden bu kısımda çalışma.
> - Bitenler: 1. ve 2. durak sahneleri, önlük etkileşimi ve önlüklü bütün pozlar.
> - Kalanlar:
>   - 3., 4. ve 5. durakların hekim kalabalıkları
>   - duran önlüklü pozun çantasız olması
>   - Canva'daki "therapybridge çalışma (dışa aktarma)" tasarımı. Tam çözünürlüklü dışa aktarma bundan yapılıyor; görselleri indirebilmek için `media.canva.com` ve `export-download.canva.com` adresleri bu proje ortamının ağ izinlerine eklendi.
- TUS'a hazırlanan hekimler ve asistanlar için versiyon. Adresi kullanıcı seçti: `/doctors`. Sayfa `doctors/index.html`, `<html data-variant="doctors">` ile işaretli.
- Kod ortak: `journey/question-plan.js` içindeki `doctorsPlan()` bu işarete bakıp hekim sorularını veriyor. Ana sitede yapılan her düzeltme iki sayfaya birden yansır.
- Duraklar:
  1. Dönemin (tek seçim)
  2. Konu (sınav kaygısı, tükenmişlik, hiyerarşi, kariyer, zaman)
  3. Bilmek istediklerin
  4. Zorluklar (zaman yok, yardım eden taraf olmak)
  5. Terapist bilgisi (esnek ya da çevrim içi)
  6. E-posta
- Sahneler ana siteninkilerle aynı (stage id'leri today, knowing, barriers, referral). "period" durağı şimdilik genel sahneyi kullanıyor; hekimlere özel sahneler sonra konuşulacak.
- Arka plan ve KVKK metinleri ortak. Başvuru `variant: 'doctors'` ile geliyor ve yönetim sayfasında "Hekim" etiketiyle görünüyor.
- Tasarım notları (kullanıcının istekleri):
  - Sahneler Canva'da, tek tek ve her tarif onaylanarak üretiliyor (1 Aralık'ta kullanıcı onayladı). Hak biterse yenilenmesi beklenir.
  - Ziyaretçi gündelik kıyafetiyle kalıyor. Kalabalıklar önlüklü ya da formalı hekimler (`crowds.js` → `doctorsLayouts`).
  - 1. durak: TUS masasının sırtı duvara dönük olmamalı.
  - 1. durak: TUS seçilirse ziyaretçi masaya oturur.
  - 1. durak: asistanlık seçilirse ziyaretçi askıdaki önlüğü giyer.
  - 1. durakta kalabalık yok; yalnızca ziyaretçi, masa ve portmanto var (`doctorsLayouts.period.group = null`).
  - 1. durak: asistanlık seçilince önlük giyiliyor ve yolculuk boyunca önlüklü kalınıyor (`#world.coated`).
  - 2. durak: tablo duvarı sahanlığın arka kenarına yaslı (sağdaki sahanlıklarda ayna). Masa yok; ziyaretçi seçim yapınca bir şey yapmıyor (kullanıcının isteği). Hekimler sahanlığın içinde, ön tarafta. Seçim sembolleri geometrik (daire, üçgen, kare, eşkenar dörtgen, altıgen, kemer); tablolarda da aynı şekiller var (`question-plan.js` → `geo-*`).
  - Sahneler etkileşimli; seçimler sahneyi değiştirir.
  - Kişilerin ayakları sahanlığın içinde olmalı. `app.js` grupları sahanlık zemininin içinde tutuyor (zemin |x|/125+|y|/59 ≤ 1, 10 birim pay). Yerleşimi ekran görüntüsünde değil, bu hesapla kontrol et.
  - Ölçek (kullanıcının kuralı, eklenecek her yeni karakter ve eşya için): Bir kişinin farklı hâlleri (oturan, önlüklü) ayakta duran ziyaretçiyle aynı kafa boyunda olmalı (13,7 birim). Eşyalar gerçek boyutlarına göre ölçeklenir (170 cm = 81,7 birim; portmanto yaklaşık 2 m). Kullanıcı "oturunca boyu küçülüyor" diye uyardı.

## Çalışma kuralları (kullanıcının tercihleri)
- Canva AI kullanılmayacak, çünkü kota doluyor. Görsel düzeltmeleri yerelde yapılacak: Pillow, SVG ya da CSS.
- Tasarıma geçmeden önce içerik (sorular, seçenekler) netleştirilecek.
- Sahte veri gösterilmeyecek; örneğin sahte bir "şu an çevrimiçi" sayacı kullanıcının isteğiyle kaldırıldı.
- Hedeflenen stil şık ve minimal.
- Arka planı yazmadan önce `.claude/memory/backend-requirements.md` dosyasına bakılacak. Önemli bir madde: başvurudan sonra yanıtların bir kopyası takip koduyla birlikte e-postayla gönderilecek.
- KVKK (1 Aralık 2026): `aydinlatma-metni.html` ve `acik-riza-metni.html` hazır. Sürüm 1.0. Veri sorumlusu: Freu Eğitim Danışmanlık Teknoloji Limited Şirketi, iletişim: merhaba@pskdanonurguzel.com.
  - Doldurulması gereken yer tutucular: `[YAYIN TARİHİ]` ve `[SUNUCU FİRMASI UNVANI]`.
  - Metinlerin verdiği sözler kodda karşılıklı olmalı. Bunlardan birini değiştiren, metni de güncellemeli:
    - Aydınlatma notu onaysız. 18 yaş onayı ve açık rıza iki ayrı kutu (KVKK 2026/347 ilke kararı).
    - **Sürüm 1.1 (4 Aralık 2026, kullanıcının kararı):** Yol haritası, ziyaretçinin cevaplarıyla birlikte herkese e-postayla gidiyor (`mail.js` → `sendRoadmap`). Seçmeli yapılması önerildi, kullanıcı "herkese" dedi. Bu aktarımın dayanağı açık rıza (m. 9/6). Onay kutusu metni, aydınlatma metni ve açık rıza metni bunu söylüyor: e-posta sağlayıcısı yurt dışında olabilir ve e-postadaki kopya 72 saatte silinmez. `CONSENT_VERSION = '1.1'`.
    - Başvuru onayı e-postasında takip kodu ve cevapların kopyası var ("Cevaplarımı indir" düğmesi kullanıcının isteğiyle kaldırıldı, 4 Aralık). Danışman bildirimi içeriksiz.
    - Giriş ekranındaki "Bu yolculuk hakkında" paneli kaldırıldı; bilgi satırı artık düz metin.
    - **Sürüm 1.2 (4 Aralık 2026):** Footer'da "İletişim" → `#contactDialog` formu (e-posta, mesaj, açık rıza kutusu, `website` tuzağı). `POST /api/contact` mesajı saklamadan `CONTACT_EMAIL`'e (merhaba@pskdanonurguzel.com) gönderir, Reply-To gönderen; `RL_CONTACT` 3/dk. Aydınlatma ve açık rıza metinlerinde iletişim formu bölümü var. `CONSENT_VERSION = '1.2'`.
    - E-postaların başında sitenin logosu ve yazısı tek görsel (`journey/assets/email-wordmark.png`, sitedeki `.header .brand` ekran görüntüsünden), altında footer satırı "© 2026 therapybridge · ücretsiz ve gönüllü bir girişimdir" (site footer'ı da aynı).
    - Aydınlatma ve açık rıza metinleri sayfadan ayrılmadan `#legalDialog` penceresinde açılıyor (app.js, metin dosyadan fetch ile alınıyor). "Başvurun alındı" da pencere (`#doneDialog`); sayfada kısa özet ve "Ayrıntıları göster" kalıyor.
    - Test ortamında ziyaretçiye e-posta gitmiyor: Resend 403 (alan adı doğrulanmadı, yalnızca hesap sahibinin adresine gidiyor). Çözüm alan adı almak ve Resend'de doğrulamak.
    - Test ortamında Workers Logs açık, yalnızca hata kayıtları tutuluyor (`invocation_logs = false`, IP yok). Mail hatası: `mail failed:` / `roadmap mail failed:` + Resend durum kodu.
    - Kullanıcıya metinleri yayından önce bir KVKK avukatına kontrol ettirmesi önerildi.
    - Ziyaretçi "Yolculuğun" bölümünden başvurusunu silebiliyor (`/api/delete`).
    - Her şey 72 saatte siliniyor, yedek tutulmuyor. IP kayıtları en fazla 7 gün.
- Barındırma kararı: veriler yurt dışına çıkmayacak (KVKK m. 9; Gmail için de 2019/157 sayılı Kurul kararı). Site ve arka plan Türkiye'deki bir sunucuya taşınacak. Sağlayıcı henüz seçilmedi; Turhost ve Natro önerildi. `worker/` kodu o sunucuya uyarlanacak. Cloudflare yalnızca DNS için kullanılabilir, trafik onun üzerinden geçmemeli.

## Test yayını: arkadaşlarla deneme (4 Aralık 2026, YAYINDA)
> **Yayına alındı (4 Aralık 2026):** https://therapybridge.app (alan adı Cloudflare'den alındı, Worker'a custom domain olarak bağlı; eski adres https://therapybridge-test.therapybridge.workers.dev de çalışıyor)
> - Access uygulamasına `therapybridge.app/admin` ve `/admin/*` eklendi (aynı AUD). `_dmarc` TXT kaydı girildi (`p=none`).
> - Email Routing: onurguzel@therapybridge.app → merhaba@pskdanonurguzel.com yönlendiriliyor.
> - Resend'de therapybridge.app doğrulandı (kayıtlar Cloudflare DNS'te, eu-west-1). Gönderen: `therapybridge <onurguzel@therapybridge.app>` (kullanıcının seçimi). Yanıtlar `COUNSELOR_EMAIL`'e gidiyor (REPLY_TO boş).
> - KV (test-APPS) oluşturuldu, id `wrangler.toml`'a yazıldı. ENC_KEY ve CODE_PEPPER secret olarak yüklendi.
> - Testler: 76 birim + 61 uçtan uca, hepsi geçti. Uçtan uca test için geçici bir `.dev.vars` gerekiyor; test bittikten sonra silinmeli.
> - Ortam değişkenleri `<...>` işaretleriyle girilmiş. Wrangler'a vermeden önce işaretleri ayıkla (`${V#<}`, `${V%>}`) ya da kullanıcıdan düzeltmesini iste.
> - Bu ortamın ağı `*.workers.dev` adresine izin vermiyor, bu yüzden canlı kontrolü kullanıcı tarayıcıdan yapıyor.
> - Hesabın workers.dev alt alan adı `therapybridge` olarak değiştirildi (4 Aralık). Önizleme adresleri kapalı (`preview_urls = false`).
> - Test ortamında `COUNSELOR_EMAIL` ve `RESEND_API_KEY` secret olarak tutuluyor, `wrangler.toml`'da yok. Böylece adres repoya girmiyor ve yayın onu silmiyor.
> - Access kuruldu (4 Aralık): "therapybridge admin (test)" uygulaması `/admin` ve `/admin/*` yollarını koruyor. Giriş tek kullanımlık kodla yapılıyor; "yalnizca ben" kuralı yalnızca kullanıcının Claude hesabındaki adresine izin veriyor. Ekip alanı ve AUD `[env.test.vars]` içinde.
> - Resend bağlandı (4 Aralık): `RESEND_API_KEY` panelden, `COUNSELOR_EMAIL` (Resend hesap adresi = kullanıcının Gmail'i) `wrangler secret put` ile girildi. Alan adı olmadığı için e-posta yalnızca bu adrese gidiyor.
> - Cloudflare anahtarı çok geniş yetkili; kullanıcıya test bitince daraltması önerildi.
Kullanıcı siteyi alan adı almadan canlıya alıp eşe dosta denetmek istiyor. Bu aşamada Türkiye sunucusu şart değil, Cloudflare kullanılabilir.
- Hazır olanlar:
  - `worker/wrangler.toml` → `[env.test]`: Worker adı `therapybridge-test`, adres `therapybridge-test.<hesap>.workers.dev`.
  - `TEST_MODE` kapalı (kullanıcının isteği, 4 Aralık); açılırsa sayfanın üstünde "Test sürümü" şeridi çıkıyor (`worker/src/index.js` → `sitePage`, CSS: `.test-banner`).
  - Yayın komutu: `npm run deploy:test`.
- Ortam: `api.cloudflare.com` ağ izinlerine eklendi. `CLOUDFLARE_API_TOKEN` ve `CLOUDFLARE_ACCOUNT_ID` ortam değişkeni olarak kullanıcı tarafından girildi (değerleri yazma, sohbete isteme).
- Yeni oturumda yapılacaklar (`cd worker`):
  1. `npx wrangler kv namespace create APPS --env test` → çıkan id'yi `REPLACE_WITH_TEST_KV_NAMESPACE_ID` yerine yaz.
  2. `npm run keys` ile ENC_KEY ve CODE_PEPPER üret, `npx wrangler secret put ENC_KEY --env test` (ve CODE_PEPPER) ile yükle. Değerleri sohbete ya da repoya yazma.
  3. `npm run deploy:test`, ardından canlı adreste deneme başvurusu ve `/api/status` kontrolü.
  4. Sonra kullanıcıyla: `/admin` için Cloudflare Access (Workers → therapybridge-test → Settings → Domains & Routes → workers.dev → Cloudflare Access'i aç; AUD ve ekip alan adını `[env.test.vars]` içine yaz). İsteğe bağlı Resend: alan adı olmadan yalnızca hesap sahibinin adresine gönderir; RESEND_API_KEY'i kullanıcı Cloudflare panelinden secret olarak girer, `COUNSELOR_EMAIL` repoya yazılmadan panelden ya da `--var` ile verilir.
- KVKK notu: aydınlatma metni Türkiye'de barındırma diyor; test sürümü yurt dışında. Kullanıcıya arkadaşların uydurma cevap ve deneme e-postası kullanması önerildi.

## Son durum (4 Aralık 2026)
- Ana site:
  - KVKK metinleri hazır.
  - "Bu alan hakkında" metni yazıldı.
  - Sadeleştirme yapıldı.
  - Mobil kaydırma düzeltildi.
  - Arka plan kodu yazıldı ve test edildi.
- Barındırma Türkiye'de olacak; sağlayıcı henüz seçilmedi.
- Hekim versiyonu durduruldu.

## Eski durum (30 Kasım 2026)
Tasarım tarafı büyük ölçüde tamam. Son yapılanlar:
- Alt çubukta yalnızca ortalanmış 112 uyarısı var.
- Bilgi satırı "Yaklaşık 5 dakika · Ücretsiz · Uzman değerlendirmesi ⓘ".
- Alttan açılan paneller açık renkli ve sade.
- Footer eklendi.

Sıradakiler:
- İstenirse genel minimalleştirme.
- Masaüstündeki tekrar eden 112 kutusunun kaldırılması.
- Cloudflare Worker backend.

Ayrıntılı geçmiş `.claude/memory/` klasöründe.

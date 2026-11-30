# Duraklardaki 16 kişiyi yeniden çizdirme talimatı

Amaç: Duraklarda bekleyen 16 kişinin, merdivenden inen karakterle **aynı stilde** çizilmesi.
Kalın koyu kahverengi çizgi, pastel boya dokusu, düz renkler ve sade bir yüz.

Hangi numaranın hangi kişi olduğu: [karakterler-numarali.png](karakterler-numarali.png)

---

## 1. Hangi araçla?

Merdivendeki karakteri hangi araçla çizdirdiysen onunla devam et; stil en iyi orada tutar.
(Görsellerin boyutu 1024×1536, ChatGPT'nin görsel üreticisinin standart dikey boyutuyla aynı.
Muhtemelen onunla çizildi, ama emin değilim.)

**Hepsini aynı sohbette çizdir.** Araç, önceki görselleri hatırlayarak stili daha iyi korur.

## 2. İlk mesaj: stili kilitle

Şu iki dosyayı mesaja **ekle**:

- `journey/assets/visitor-idle-pastel.png` (ayakta duran karakter)
- `journey/assets/walker-pastel.png` (yürüyen karakter)

Sonra aşağıdaki metni olduğu gibi yapıştır. Metin İngilizce, çünkü görsel araçları ayrıntılı stil
kurallarına İngilizcede daha tutarlı uyuyor. Türkçe de çalışır ama sonuç daha çok değişir.

```text
I'm attaching a character from my website. I need 16 new, different people drawn in EXACTLY the
same illustration style, so that all of them look like one consistent set with this character.

Style rules (match the reference exactly):
- Thick, dark brown hand-drawn outline around the whole figure and its main shapes, with the
  same line weight as the reference
- Grainy crayon / oil-pastel texture inside every colour area, with small light flecks,
  especially on dark clothes
- Flat, muted pastel colours. No gradients, no realistic shading
- Very simple face: small black dot eyes, a tiny curved smile line. No eyebrows, no wrinkles,
  no detailed nose or lips. Glasses and beards are fine but keep them simple and bold
- Simple rounded hands, simple shoes
- Same body proportions, head size and overall scale as the reference character
- Full body, standing still, feet visible, three-quarter view turned to the RIGHT,
  looking slightly up
- Transparent background (if that is not possible: plain pure white). No shadow, no ground,
  no text, no frame

One person per image, portrait 2:3. Reply "ready" and I will describe the first person.
```

## 3. Sonraki mesajlar: her seferinde bir kişi

Araç "ready" dedikten sonra aşağıdaki satırları **tek tek** gönder:

```text
Person 00: an older bald man with a short white beard, light skin, a mustard vest over a white shirt, arms crossed, grey-brown trousers, brown shoes.
```
```text
Person 01: a young woman with deep brown skin and a big afro, small hoop earrings, a mustard jacket, a long green skirt, dark boots.
```
```text
Person 02: a young man with black hair in a small bun, light olive skin, a cream striped shirt with rolled sleeves, rust-orange trousers, white sneakers.
```
```text
Person 03: a cheerful older woman with curly grey hair in a bun, light skin, a cream blouse, lavender overalls with rolled cuffs, brown sandals. Rounder body.
```
```text
Person 04: a young person with short ginger hair and freckles, light skin, a rust overshirt, navy trousers, brown shoes, hands in pockets.
```
```text
Person 05: an elderly man with a flat cap, light skin, a blue knitted cardigan, beige trousers, leaning on a wooden walking cane.
```
```text
Person 06: a woman wearing a burgundy hijab, light brown skin, a long peach coat, a long pink skirt, dark flat shoes. Fuller body.
```
```text
Person 07: an older woman with a short white bob, light skin, a long dusty-blue coat, wide dark trousers, a cream tote bag on her shoulder.
```
```text
Person 08: a man with deep brown skin, short black hair, a short beard and round glasses, a burgundy sweater, khaki trousers, holding a book against his chest.
```
```text
Person 09: a young man with curly dark hair and light skin, a cream shirt, faded denim overalls with rolled cuffs, brown boots, hands in pockets.
```
```text
Person 10: an older woman with a long grey braid over one shoulder, light skin, a dark green wrap dress, flat shoes, hands gently clasped.
```
```text
Person 11: a man with a red knitted beanie and a thick moustache, light skin, a green striped overshirt over a white T-shirt, navy jeans, white sneakers.
```
```text
Person 12: a young woman with black hair in a bun, light skin, a pink cardigan, light blue wide trousers, holding a small red book.
```
```text
Person 13: an older woman with wavy grey hair and glasses, light skin, a mustard sweater, a sage green scarf, dark trousers, hands in pockets.
```
```text
Person 14: a man with short wavy brown hair and light skin, a light blue button-up shirt, dark grey trousers, white sneakers, hands in pockets.
```
```text
Person 15: a young woman wearing a dusty pink hijab, medium brown skin, a long olive jacket, mustard wide trousers, a cream tote bag on her shoulder.
```

## 4. Her görseli kontrol et

Kabul etmeden önce şunlara bak. Biri tutmazsa altındaki düzeltme cümlesini gönder.

| Kontrol | Tutmazsa gönder |
|---|---|
| Çizgi, örnek karakter kadar kalın ve koyu mu? | `Make the outline as thick and dark as the reference character.` |
| Yüz sade mi (nokta göz, küçük gülümseme)? | `Simplify the face: dot eyes and a tiny smile only, like the reference.` |
| Pastel boya dokusu var mı? | `Add the same grainy crayon texture with light flecks as the reference.` |
| Tüm vücut ve ayaklar görünüyor mu? | `Show the full body including both feet.` |
| Sağa dönük mü? | `Turn the person to face right, three-quarter view.` |
| Arka plan boş mu, gölge yok mu? | `Remove the background and the shadow completely.` |

## 5. Dosyaları bana ver

Her görseli indir ve şu klasöre, şu isimlerle koy:

```
journey/assets/new-people/kisi-00.png
journey/assets/new-people/kisi-01.png
...
journey/assets/new-people/kisi-15.png
```

Arka plan beyaz gelse de sorun değil. Gerisini ben yaparım: arka planı temizlerim, boyları
eşitlerim, ayakları aynı çizgiye hizalarım ve sayfanın kullandığı tek dosyada birleştiririm.
Kodda sadece kimin hangi yöne baktığını belirten küçük bir ayar değişecek.

Bir kişiyi beğenmezsen ya da değiştirmek istersen (farklı yaş, kıyafet, aksesuar) o satırı
düzenlemen yeterli. Sayı 16'dan az olursa da çalışır, ama her durağa çeşitlilik için 16 iyi.

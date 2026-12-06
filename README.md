# Özge'nin defteri

Notlarım, kendi hazırladığım quizler ve blog yazılarım için kişisel site.
Sadece **HTML + CSS + JavaScript**. Framework yok, build adımı yok, sunucu kodu yok.

## Klasör yapısı

```
index.html          Ana sayfa (notlar, quizler, blog listesi)
page.html           Bir notu ya da blog yazısını gösteren sayfa
quiz.html           Bir quizi çalıştıran sayfa
content.json        Sitedeki her şeyin listesi (ana sayfa buradan okur)

css/style.css       Tüm stiller
js/home.js          content.json'u okuyup ana sayfadaki listeleri doldurur
js/page.js          Markdown dosyasını indirir, HTML'e çevirip gösterir
js/quiz.js          Quiz JSON'unu okur, soruları çizer, puanlar

notes/              Notlar (.md)
blog/               Blog yazıları (.md)
quizzes/            Quizler (.json)
```

## Nasıl çalışıyor?

1. `index.html` açılınca `js/home.js`, `content.json` dosyasını indirir ve listeleri oluşturur.
2. Bir nota tıklayınca `page.html?file=notes/xxx.md` açılır. `js/page.js` o dosyayı indirir
   ve [marked](https://marked.js.org) kütüphanesiyle Markdown'ı HTML'e çevirir.
3. Bir quize tıklayınca `quiz.html?file=quizzes/xxx.json` açılır. `js/quiz.js` soruları çizer.

Tarayıcı klasördeki dosyaları kendisi listeleyemediği için `content.json` var:
yeni bir şey eklediğinde oraya da bir satır eklemen gerekiyor.

## Yeni not eklemek

1. `notes/` içine bir dosya oluştur, örneğin `notes/veri-yapilari.md`.
   Dosya adında Türkçe karakter ve boşluk kullanma (harf, rakam, `-`, `_`).
2. `content.json` içindeki `notes` listesine ekle:
   ```json
   { "title": "Veri yapıları", "file": "notes/veri-yapilari.md", "date": "2026-12-07" }
   ```

Blog yazısı da aynısı, sadece `blog/` klasörü ve `blog` listesi.

## Yeni quiz eklemek

1. `quizzes/` içine bir JSON dosyası oluştur:
   ```json
   {
     "title": "Quiz başlığı",
     "questions": [
       {
         "question": "Soru metni?",
         "options": ["A şıkkı", "B şıkkı", "C şıkkı"],
         "answer": 1,
         "explanation": "İsteğe bağlı açıklama."
       }
     ]
   }
   ```
   `answer` doğru şıkkın **sırası**, 0'dan başlar (yukarıda `1` = "B şıkkı").
2. `content.json` içindeki `quizzes` listesine ekle:
   ```json
   { "title": "Quiz başlığı", "file": "quizzes/dosya-adi.json" }
   ```

## Bilgisayarında denemek

`index.html`'e çift tıklamak yetmez, çünkü tarayıcı `fetch` ile yerel dosya okumayı engeller.
Klasörde küçük bir sunucu başlat:

```bash
python3 -m http.server 8000
```

Sonra tarayıcıda http://localhost:8000 adresini aç.

## Vercel'de yayınlamak

1. https://vercel.com adresine GitHub hesabınla giriş yap.
2. **Add New → Project** de, bu repoyu seç ve **Import**'a bas.
3. Framework Preset: **Other**. Build komutu ve output klasörü boş kalsın.
4. **Deploy**'a bas. Birkaç saniye sonra `xxx.vercel.app` adresin hazır.

Bundan sonra GitHub'a her `push` ettiğinde Vercel siteyi otomatik günceller.

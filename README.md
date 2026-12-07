# Özge'nin defteri

Notlarım, kendi hazırladığım quizler ve blog yazılarım için kişisel site.
Sadece **HTML + CSS + JavaScript**. Framework yok, build adımı yok, sunucu kodu yok.

## Klasör yapısı

```
index.html          Ana sayfa (kategoriler ve içindeki listeler)
page.html           Bir notu ya da blog yazısını gösteren sayfa
quiz.html           Bir quizi çalıştıran sayfa
content.json        Kategorilerin ve her kategorideki öğelerin listesi (ana sayfa buradan okur)

css/style.css       Tüm stiller
js/home.js          content.json'u okuyup ana sayfadaki menüyü ve kategori bölümlerini oluşturur
js/page.js          Markdown dosyasını indirir, HTML'e çevirip gösterir; içindeki mermaid
                    kod bloklarını da mindmap/diyagram olarak çizer
js/quiz.js          Quiz JSON'unu okur, soruları çizer, puanlar

notes/              Notlar (.md)
blog/               Blog yazıları (.md)
quizzes/            Quizler (.json)
```

## Kategoriler

Ana sayfa `content.json`'daki `categories` listesinden oluşuyor. Şu an şu kategoriler var:
Machine Learning, Natural Language Processing, Cloud Computing, TRUBA, Blog, Computer Graphics,
Java/Kotlin/JavaFX, Test Otomasyon, Gitlab.

## Nasıl çalışıyor?

1. `index.html` açılınca `js/home.js`, `content.json` dosyasını indirir; her kategori için üstte bir
   menü linki, altta da başlık + liste olan bir bölüm oluşturur.
2. Bir nota tıklayınca `page.html?file=notes/xxx.md` açılır. `js/page.js` o dosyayı indirir
   ve [marked](https://marked.js.org) kütüphanesiyle Markdown'ı HTML'e çevirir.
3. Bir quize tıklayınca `quiz.html?file=quizzes/xxx.json` açılır. `js/quiz.js` soruları çizer.

Tarayıcı klasördeki dosyaları kendisi listeleyemediği için `content.json` var:
yeni bir şey eklediğinde oraya da bir satır eklemen gerekiyor.

## Yeni kategori eklemek

`content.json` içindeki `categories` listesine ekle:
```json
{ "name": "Yeni Kategori", "slug": "yeni-kategori", "items": [] }
```
`slug` sadece küçük harf, rakam ve `-` içermeli (menüdeki linkte ve bölüm id'sinde kullanılıyor).

## Yeni not eklemek

1. `notes/` içine bir dosya oluştur, örneğin `notes/veri-yapilari.md`.
   Dosya adında Türkçe karakter ve boşluk kullanma (harf, rakam, `-`, `_`).
2. İlgili kategorinin `items` listesine ekle (not ve blog yazıları için `type` yazmana gerek yok):
   ```json
   { "title": "Veri yapıları", "file": "notes/veri-yapilari.md", "date": "2026-12-07" }
   ```

Blog yazısı da aynısı, sadece `blog/` klasörüne koy ve `Blog` kategorisinin `items` listesine ekle.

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
2. İlgili kategorinin `items` listesine ekle, `"type": "quiz"` ekleyerek (quiz.html'e yönlensin diye):
   ```json
   { "title": "Quiz başlığı", "file": "quizzes/dosya-adi.json", "type": "quiz" }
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

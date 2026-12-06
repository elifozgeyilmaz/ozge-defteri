# Transformerlar ile ilgili ilk öğrenirken yanlış anladığım kısımlar

Transformer'lar ile ilgili birkaç yanılgım

Ben transformer'ında I like cats cümlesini işlemek için bir forward pass'te I, ikinci forward pass'te I like sonraki üçüncü forward pass'te I like cats aldığını sanıyordum. Aslında attention'un paralellik sağladığını duymuştum ama nasıl anlamamışım. Meğerse bir forward pass'te I like cats'in hepsini alıyormuş, token predictionda I like 'tan sonra cats'i kapatan maske diye bir mekanizma varmış.

Zaten ayrı ayrı transformer içinde mask var diye öğrendim ama zaten sequential olsaydı eğer neden mask olsun ki zaten transformer kutusunun içinde I like var olurdu ama cats var olmazdı. Neye mask uygulanacaktı ki o zaman. Neyse işte token prediction görevinin maskesi belli zaten predict edilecek token'ın sağındaki tüm kelimelere mask uyguluyor, training için. Peki encoderlarda masking neden ve nasıl uygulanıyor ki? Öncelikle encoder'ların amaçları zaten metnin tüm contextini anlayabilmek, sağındakilere de solundakilere. Ama burada öğrenme nasıl gerçekleşecek? Metin içindeki bazı kelimeleri kapatıyor/maskeliyoruz ve daha sonrasında model o kelimeyi ne kadar doğru/yüksek olasılıkla tahmin etti gibi bakıyoruz ve loss'a göre sağa sola bakma dikkat matrisleri güncelleniyor.

## Decoder'ları nasıl her türlü classifier modeline dönüştürebiliyoruz?

Elimizde hazır eğitilmiş GPT-3 olsun, sonunda categorical analysis olarak bu makale formal mı informal mi diye eklemek istiyor olalım. Sondaki çıktı layer'ı aslında dictionary size'a (= number of words) eşit olacak. En sona bir layer daha ekleyelim: tüm o output layer'ın tüm perceptron'ları pending 2 perceptron'luk bir layer'a bağlansın. Böylece iki class için skor üretmiş olacağız, onları alıp softmax yaptık mı elimizde iki kategoriye ait olasılıklar olacak: p_formal + p_informal = 1 olacak en sondaki hesapta tabii ki.

## Üstteki soruyla ilgili açıklamamda olan yanılgım neydi?

Meğerse GPT-3'ün son kelime çıktısını kullanıyormuşuz, pek tabii üstte önerdiğim de ayrı bir mimari proposal. Kim bilir belki çalışırdı? :)

## Kendime genel feedback

Mesela neden üstteki yanılgıya düştüm? GPT bana anlatmıştı aslında classifier'a çevirme işini. Bende metni okurken oluşan attention mekanizmasının train edilmesi lazım gibi.

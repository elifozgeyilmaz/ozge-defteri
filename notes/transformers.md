# Transformers: Eğitim, maske ve attention

PA2’de decoder’ın eğitim sırasında tam olarak ne gördüğünü anlamaya çalışırken takıldığım iki soru.

## 1. Decoder’a her seferinde bir kelime daha mı veriyoruz?

> Encoder’a “I like cats” veriliyor. Decoder’a önce BOS, sonra “BOS Kedileri”, sonra “BOS Kedileri severim” mi veriyoruz? Her tahminden sonra ayrı loss ve ağırlık güncellemesi mi yapılıyor?

Eğitimde decoder girdisi `[BOS, Kedileri, severim]`, hedefler `[Kedileri, severim, EOS]`. Transformer bütün konumları **tek bir forward pass** içinde işler.

| Konum | Görebildiği Türkçe girdi | Hedef |
|---|---|---|
| BOS | BOS | Kedileri |
| Kedileri | BOS · Kedileri | severim |
| severim | BOS · Kedileri · severim | EOS |

Cross-attention sayesinde her konum İngilizce kaynak cümlenin encoder temsillerini kullanabilir. Geçerli hedeflerin loss’u ortalanır, optimizer **batch başına bir kez** adım atar. Önceki doğru token’ları eğitim verisinden vermek **teacher forcing**. Üretimde ise model seçtiği token’ı sonraki adıma taşır.

## 2. Token’lar zaten sıradaysa causal mask neden gerekli?

> Sıra tek başına geleceği kapatmaz mı? Transformer’daki head’ler özne–eylem gibi ilişkiler mi öğreniyor? LSTM’nin hafızasına da attention diyebilir miyiz?

Transformer, sıraya dizilmiş bütün token’ları aynı forward pass’te işler. Konum bilgisi token’ın **nerede olduğunu**, causal mask ise **nereye bakabileceğini** belirler. Böylece `Kedileri` konumu, hedefi olan `severim` zaten girdi tensöründe bulunsa bile onu göremez.

Standart LSTM soldan sağa ilerler ve gate’leriyle **hafıza bileşenlerini** kontrol eder. Self-attention, bir token konumu için diğer konumlara ağırlık verip onların bilgilerini birleştirir. Farklı head’ler farklı Q, K ve V dönüşümleri öğrenir. Bazıları özne–eylem gibi ilişkilere ağırlık verebilir. Head’lere böyle bir görev önceden atanmaz.

## Week 8–9 kavram haritası

![Tokenization, self-attention, Transformer blokları ve model aileleri](notes/transformer-haritasi.png)

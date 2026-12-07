# Kotlin Koleksiyonları ve Fonksiyonel Programlama (Lambda, Higher-Order Functions)

Kotlin koleksiyon API'si, Java Stream API'sine benzer ama daha az verbose ve mutable/immutable ayrımı tip sisteminde net şekilde var. Bu not; koleksiyon tipleri, lambda syntax'ı, en çok kullanılan higher-order fonksiyonlar ve scope function'ları pratik örneklerle kapsar.

```mermaid
mindmap
  root((Koleksiyonlar ve Fonksiyonel))
    Koleksiyon Tipleri
      List MutableList
      Set MutableSet
      Map MutableMap
    Lambda
      Syntax
      it
      Trailing Lambda
    Higher Order Functions
      map filter
      reduce fold
      forEach
      sortedBy
      groupBy
    Scope Functions
      let
      run
      apply
      also
      with
    Sequence
      Lazy Evaluation
```

## Koleksiyon Tipleri: immutable vs mutable

Kotlin'de koleksiyonlar için **ayrı read-only ve mutable arayüzler** vardır (Java'daki tek `List` arayüzünün aksine).

```kotlin
val readOnly: List<Int> = listOf(1, 2, 3)        // sadece okuma arayüzü
val mutable: MutableList<Int> = mutableListOf(1, 2, 3)
mutable.add(4)       // OK
// readOnly.add(4)   // Derleme hatası: List'te add yok

val set: Set<String> = setOf("a", "b", "b")       // {"a","b"}, duplicate otomatik elenir
val mSet: MutableSet<String> = mutableSetOf("a", "b")

val map: Map<String, Int> = mapOf("a" to 1, "b" to 2)
val mMap: MutableMap<String, Int> = mutableMapOf("a" to 1)
mMap["c"] = 3         // operator overload ile set
println(map["a"])     // 1
println(map["x"])     // null (yok dersen exception atmaz, null döner)
```

> Dikkat: `List<Int>` "immutable" demek değildir, "read-only view" demektir. Arka planda aynı `MutableList` nesnesine bakan bir `List` referansı varsa, başka bir yerden o mutable referans üzerinden liste değiştirilebilir ve senin `List` referansından gördüğün içerik de değişir. Gerçek değişmezlik istiyorsan nesnenin tamamen immutable olduğundan (örn. `listOf` ile oluşturulup hiç mutable referansı paylaşılmadığından) emin olmalısın.

> İpucu: Fonksiyon imzalarında dönüş/parametre tipi olarak varsayılan tercih `List`/`Map`/`Set` (read-only) olmalı; `MutableList` sadece gerçekten mutasyon gereken yerlerde kullanılmalı — bu, API'nin yanlışlıkla dışarıdan mutasyona açılmasını önler.

## Lambda Syntax

```kotlin
val square: (Int) -> Int = { x -> x * x }
println(square(5))   // 25

val add = { a: Int, b: Int -> a + b }
println(add(2, 3))   // 5

val sayHi: () -> Unit = { println("Merhaba") }
```

Tek parametreli lambda'larda parametre adı yazılmazsa örtük olarak `it` kullanılabilir:

```kotlin
val numbers = listOf(1, 2, 3, 4)
val doubled = numbers.map { it * 2 }   // it = her eleman
```

> Dikkat: `it` sadece **tek parametreli** lambda'larda geçerlidir ve iç içe lambda'larda hangi `it`'in hangi scope'a ait olduğu karışabilir — iç içe lambda kullanıyorsan parametreye açıkça isim vermek (`{ outer -> numbers.map { inner -> ... } }`) okunabilirliği korur.

### Trailing lambda syntax

Bir fonksiyonun son parametresi lambda ise, parantez dışına çıkarılabilir; lambda tek parametreyse parantezler tamamen kaldırılabilir.

```kotlin
numbers.map({ it * 2 })      // teknik olarak geçerli
numbers.map { it * 2 }       // idiomatic: parantez dışına taşındı

// birden fazla parametre varsa
numbers.fold(0, { acc, x -> acc + x })
numbers.fold(0) { acc, x -> acc + x }   // trailing lambda, idiomatic
```

## Higher-Order Functions: Gerçek Örnekler

```kotlin
data class Product(val name: String, val price: Double, val category: String)

val products = listOf(
    Product("Laptop", 25000.0, "Elektronik"),
    Product("Mouse", 300.0, "Elektronik"),
    Product("Masa", 1500.0, "Mobilya"),
    Product("Sandalye", 800.0, "Mobilya")
)
```

### map — her elemanı dönüştür

```kotlin
val names: List<String> = products.map { it.name }
// ["Laptop", "Mouse", "Masa", "Sandalye"]
```

### filter — koşula uyanları seç

```kotlin
val expensive = products.filter { it.price > 1000 }
// [Laptop, Masa]
```

### forEach — yan etki için döngü (dönüş değeri yok)

```kotlin
products.forEach { println("${it.name}: ${it.price} TL") }
```

> Dikkat: `forEach` bir `List` değil `Unit` döner — zincirleme (`map`/`filter` gibi) devam ettiremezsin. Sonuç üretmen gerekiyorsa `map`/`filter`/`fold` kullan, sadece yazdırma/loglama gibi yan etkiler için `forEach` kullan.

### reduce vs fold

```kotlin
val total = products.map { it.price }.reduce { acc, price -> acc + price }
// başlangıç değeri ilk elemandır, liste boşsa exception fırlatır

val totalSafe = products.fold(0.0) { acc, product -> acc + product.price }
// başlangıç değeri (0.0) sen verirsin, boş listede 0.0 döner, exception yok
```

> İpucu: Boş liste ihtimali varsa her zaman `fold` kullan — `reduce`, boş koleksiyonda `UnsupportedOperationException` fırlatır çünkü ilk elemanı başlangıç değeri olarak alamaz.

### sortedBy / sortedByDescending

```kotlin
val cheapToExpensive = products.sortedBy { it.price }
val expensiveToCheap = products.sortedByDescending { it.price }
```

### groupBy — kategoriye göre gruplama

```kotlin
val byCategory: Map<String, List<Product>> = products.groupBy { it.category }
// {"Elektronik": [Laptop, Mouse], "Mobilya": [Masa, Sandalye]}

val avgPriceByCategory = byCategory.mapValues { (_, list) -> list.map { it.price }.average() }
```

### Zincirleme (gerçek dünya örneği)

```kotlin
val result = products
    .filter { it.category == "Elektronik" }
    .sortedByDescending { it.price }
    .map { "${it.name}: ${it.price} TL" }
    .joinToString("\n")
```

> Dikkat: Her zincir adımı (`filter`, `map`, `sortedBy`...) varsayılan `List` üzerinde çalışırken **yeni bir ara liste** oluşturur. Büyük veri setlerinde ve çok adımlı zincirlerde bu performans kaybına yol açabilir — bu durumda `asSequence()` kullan (aşağıda).

## Scope Functions: let, run, apply, also, with

Beşi de "bir nesne üzerinde kod bloğu çalıştırma" yapar ama **receiver erişimi** (`this` vs `it`) ve **dönüş değeri** farklıdır.

| Fonksiyon | Receiver | Döndürür | Tipik kullanım |
|---|---|---|---|
| `let` | `it` | lambda sonucu | null kontrolü + dönüşüm, zincirde ara işlem |
| `run` | `this` | lambda sonucu | nesne üzerinde hesaplama yapıp sonuç üretme |
| `apply` | `this` | nesnenin kendisi | nesneyi yapılandırma (builder pattern) |
| `also` | `it` | nesnenin kendisi | yan etki (log, validasyon) + zincire devam |
| `with` | `this` | lambda sonucu | nesne üzerinde birden fazla işlem (extension değil) |

```kotlin
// let: null kontrolü + dönüşüm
val length: Int? = name?.let { it.trim().length }

// run: hesaplama yap, sonucu döndür
val area = run {
    val w = 10
    val h = 5
    w * h
}

// apply: nesneyi yapılandır, nesnenin kendisini döndür (builder tarzı)
val sb = StringBuilder().apply {
    append("Merhaba")
    append(", ")
    append("dünya")
}

// also: yan etki yap (loglama), orijinal nesneyi değiştirmeden döndür
val user = createUser()
    .also { println("Oluşturulan kullanıcı: $it") }

// with: receiver olmayan bir nesne üzerinde toplu işlem
val person = Person("Özge", 30)
val description = with(person) {
    "$name, $age yaşında"
}
```

> Dikkat: `apply` ve `also` nesnenin **kendisini** döndürür (zincire devam edebilirsin), `let` ve `run` lambda'nın **sonucunu** döndürür. Bu ikisini karıştırmak sık yapılan bir hatadır — `apply` kullanıp lambda'nın son satırını dönüş değeri gibi beklemek yanlış sonuç verir.

> İpucu: Basit kural: nesneyi **yapılandırıyorsan** `apply`, nesneden **başka bir değer üretiyorsan** `let`/`run`, bir **yan etki** (log, assert) eklemek istiyorsan `also`, nullable bir nesneyle güvenli işlem yapıyorsan `let` (`obj?.let { ... }`).

## Sequence: Lazy Evaluation

`List` üzerindeki zincirleme işlemler (`map`, `filter`...) her adımda **ara liste** oluşturur (eager/immediate evaluation). `Sequence`, Java'nın `Stream`'ine benzer şekilde **lazy** çalışır: eleman eleman, sadece terminal operasyon (`toList()`, `first()`, `sum()` vb.) çağrıldığında işlenir.

```kotlin
val result = (1..1_000_000)
    .asSequence()
    .filter { it % 2 == 0 }
    .map { it * it }
    .first { it > 1000 }

// List ile aynı zincir her adımda 500.000 elemanlık ara liste oluşturur;
// Sequence ile her eleman tek tek filter -> map -> kontrol zincirinden geçer,
// ilk uygun eleman bulununca işlem durur.
```

> İpucu: Küçük koleksiyonlarda (`<1000 eleman`) `Sequence` kullanmanın pratik faydası azdır, hatta ekstra wrapper nedeniyle hafif overhead olabilir. Büyük veri setlerinde, çok adımlı zincirlerde veya `first`/`take` gibi "erken durma" senaryolarında `asSequence()` gerçek fayda sağlar.

## Özet

- `List`/`Set`/`Map` read-only arayüzlerdir, `MutableList`/`MutableSet`/`MutableMap` mutasyon destekler; API tasarımında varsayılan olarak read-only tercih et.
- Lambda syntax: `{ param -> body }`; tek parametrede `it` kullanılabilir, trailing lambda son parametre lambda olduğunda parantez dışına çıkar.
- `map`/`filter`/`sortedBy`/`groupBy` yeni koleksiyon üretir; `forEach` yan etki içindir ve `Unit` döner.
- Boş koleksiyon riski varsa `reduce` değil `fold` kullan (başlangıç değeri + exception güvenliği).
- Scope function seçimi: yapılandırma → `apply`, değer üretme → `let`/`run`, yan etki + zincir → `also`, receiver'sız toplu işlem → `with`.
- `apply`/`also` nesnenin kendisini döndürür, `let`/`run` lambda sonucunu döndürür — bu ayrım en sık karıştırılan noktadır.
- Büyük veri + çok adımlı zincir + erken durma senaryolarında `asSequence()` ile lazy evaluation kullan; küçük listelerde gerek yok.

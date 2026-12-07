# Kotlin Temelleri: Değişkenler, Null Safety ve Kontrol Akışı

Kotlin, JVM üzerinde çalışan, Java ile %100 interop sağlayan statik tipli bir dildir. Bu not; değişken tanımlama, null safety mekanizması, kontrol akışı ifadeleri ve temel fonksiyon syntax'ını Java/JS bilen biri için pratik örneklerle özetler.

```mermaid
mindmap
  root((Kotlin Temelleri))
    Degiskenler
      val
      var
      Temel Tipler
      String Templates
    Null Safety
      Nullable Tip
      Safe Call
      Elvis Operatoru
      Not Null Assertion
      let
    Kontrol Akisi
      if ifade olarak
      when
      for ve range
      while
    Fonksiyonlar
      Default Parametre
      Named Parametre
      Tek Satir Fonksiyon
    Java Farklari
```

## Değişkenler: val ve var

`val` değişmez (read-only) referans, `var` değişken referanstır. Java'daki `final` ile `val` benzer ama Kotlin'de varsayılan yaklaşım hep `val` kullanmaktır.

```kotlin
val name: String = "Özge"   // yeniden atanamaz
var age: Int = 30           // atanabilir
age = 31                    // OK

// name = "Başka"           // Derleme hatası: val cannot be reassigned
```

> Dikkat: `val` referansın kendisini sabitler, içeriğini değil. `val list = mutableListOf(1,2,3)` dersen `list`'e yeni bir liste atayamazsın ama `list.add(4)` yapabilirsin — çünkü nesne mutable, referans immutable.

### Temel tipler

```kotlin
val i: Int = 10
val l: Long = 10_000_000_000L
val d: Double = 3.14
val f: Float = 3.14f
val b: Boolean = true
val c: Char = 'K'
val s: String = "Kotlin"
```

Kotlin'de `int`, `double` gibi primitive/wrapper ayrımı kaynak kodda yoktur; derleyici arka planda optimize eder (nullable olmayan `Int` genelde JVM `int`'e, nullable `Int?` ise `Integer`'a karşılık gelir).

> İpucu: Tip çıkarımı (`type inference`) çoğu yerde tip yazmanı gereksiz kılar: `val count = 5` yeterli, `val count: Int = 5` yazmana gerek yok. Public API imzalarında (fonksiyon dönüş tipi, parametreler) yine de açık tip yazmak okunabilirlik için önerilir.

### String templates

```kotlin
val name = "Özge"
val age = 30
println("Merhaba $name, yaşın $age")
println("Yaş + 1 = ${age + 1}")          // ifade için ${}
val multiline = """
    İsim: $name
    Yaş: $age
""".trimIndent()
```

## Null Safety

Kotlin'in tip sisteminde nullable (`T?`) ve non-null (`T`) ayrı tiplerdir. Bu, `NullPointerException`'ı derleme zamanında büyük ölçüde engeller.

```kotlin
var a: String = "merhaba"
// a = null                 // Derleme hatası

var b: String? = "merhaba"
b = null                     // OK, çünkü String?
```

### Safe call `?.`

```kotlin
val b: String? = null
val length: Int? = b?.length   // b null ise sonuç null, NPE atmaz
```

### Elvis operatörü `?:`

```kotlin
val length: Int = b?.length ?: 0       // b null ise 0 kullan
val user = findUser(id) ?: throw IllegalArgumentException("kullanıcı yok")
```

### Not-null assertion `!!`

```kotlin
val length: Int = b!!.length   // b null ise NullPointerException fırlatır
```

> Dikkat: `!!` operatörü "ben bunun null olmadığından eminim" demektir ama yanılırsan tam olarak kaçınmaya çalıştığın NPE'yi geri getirir. Gerçek projede `!!` kullanımı genelde kod kokusu sayılır; `?:`, safe call veya smart cast ile çözmeye çalış.

### Safe call zincirleme ve `let`

```kotlin
val city: String? = user?.address?.city

user?.let {
    // bu blok sadece user null değilse çalışır, it = user
    println("Kullanıcı: ${it.name}")
}
```

> İpucu: `?.let { ... }` deseni, Java'daki `if (x != null) { ... }` kontrolünün Kotlin idiomatic karşılığıdır.

### Smart cast

```kotlin
fun printLength(s: String?) {
    if (s != null) {
        println(s.length)   // derleyici bu bloğun içinde s'nin String olduğunu bilir
    }
}
```

> Dikkat: Smart cast yalnızca `val` için ya da değişkenin ara satırlarda değişmeyeceği garanti edilen durumlarda çalışır. `var` ile tanımlı bir class property'si başka bir thread'den değişebileceği için smart cast çalışmaz, önce local `val`'a atamak gerekir.

## Kontrol Akışı

### if bir ifadedir (expression)

```kotlin
val max = if (a > b) a else b   // ternary operatör Kotlin'de yok, if bunun yerini tutar

val status = if (code == 200) {
    "OK"
} else if (code >= 500) {
    "Server Error"
} else {
    "Unknown"
}
```

### when (switch'in güçlü hali)

```kotlin
val description = when (code) {
    200, 201 -> "Başarılı"
    in 400..499 -> "İstemci hatası"
    else -> "Diğer"
}

// tip kontrolüyle
fun describe(x: Any): String = when (x) {
    is Int -> "Tam sayı: $x"
    is String -> "Metin, uzunluk ${x.length}"
    null -> "Boş"
    else -> "Bilinmeyen"
}
```

> İpucu: `when` bir ifade olarak kullanılıp bir değer döndürdüğünde (yukarıdaki gibi), tüm dalları kapsaman (exhaustive) gerekir, yoksa derleyici hata verir — `sealed class` ile birlikte kullanınca `else` dalına bile gerek kalmaz (bkz. OOP notu).

### for ve range

```kotlin
for (i in 1..5) println(i)          // 1,2,3,4,5 (kapsayıcı/inclusive)
for (i in 1 until 5) println(i)     // 1,2,3,4 (üst sınır hariç)
for (i in 5 downTo 1) println(i)    // 5,4,3,2,1
for (i in 0..10 step 2) println(i)  // 0,2,4,6,8,10

val items = listOf("a", "b", "c")
for (item in items) println(item)
for ((index, item) in items.withIndex()) println("$index: $item")
```

> Dikkat: `1..5` dahil (inclusive) üst sınırlıdır, Java'nın `for (i=1; i<5; i++)` alışkanlığıyla karıştırma — eşdeğeri `1 until 5`'tir.

### while / do-while

```kotlin
var x = 0
while (x < 5) { x++ }

do {
    x--
} while (x > 0)
```

## Fonksiyonlar

```kotlin
// temel fonksiyon
fun add(a: Int, b: Int): Int {
    return a + b
}

// tek satır (expression body)
fun square(x: Int): Int = x * x

// dönüş tipi çıkarımı (tavsiye edilmez ama mümkün)
fun square2(x: Int) = x * x

// default parametre
fun greet(name: String, greeting: String = "Merhaba") = "$greeting, $name!"

// named parametre: çağrıda sırayı değiştirebilirsin ve okunabilirlik artar
greet(name = "Özge", greeting = "Selam")
greet(greeting = "Hoş geldin", name = "Özge")
greet("Özge")   // greeting default değeri kullanır
```

> İpucu: Default + named parametreler, Java'daki overload yığınının (constructor/method overloading) yerini tutar. Çoğu zaman tek bir fonksiyon tanımı yeterli olur.

> Dikkat: Named parametre kullanmıyorsan sıralama önemlidir ve varargs/default parametre karışımında dikkatli ol: `fun f(a: Int, b: Int = 1, c: Int)` gibi ortada default olan parametreler çağrıda isim vermeyi gerektirir.

## Kotlin'in Java'dan Farkları (kısaca)

| Konu | Java | Kotlin |
|---|---|---|
| Değişmezlik | `final` opsiyonel, genelde yazılmaz | `val` varsayılan tercih |
| Null güvenliği | Her referans null olabilir | Tip sisteminde `T` vs `T?` ayrımı var |
| Noktalı virgül | Zorunlu | Opsiyonel |
| Ternary `? :` | Var | Yok, `if` expression kullanılır |
| `switch` | Fall-through riski var | `when` exhaustive ve fall-through yok |
| Checked exception | Var, `throws` zorunlu | Yok, hepsi unchecked |
| Getter/setter | Elle yazılır | Property'lerden otomatik üretilir |
| Statik üyeler | `static` | `companion object` (bkz. OOP notu) |
| Primitive/Object ayrımı | Kodda görünür (`int` vs `Integer`) | Derleyici otomatik yönetir |

> İpucu: Kotlin dosyasında `fun main()` ile top-level fonksiyon tanımlayabilirsin, Java'daki gibi bir sınıf içine hapsolman gerekmez — bu basit script'ler ve örnekler için pratiktir.

## Özet

- `val` = değişmez referans (varsayılan tercih), `var` = değişken referans; ikisi de nesnenin mutable olup olmamasıyla ilgisizdir.
- Tip çıkarımı çoğu yerde tip yazımını gereksiz kılar, ama public API'lerde açık tip tercih edilir.
- Nullable tipler (`T?`) ile non-null tipler (`T`) derleme zamanında ayrılır; `?.`, `?:`, `!!` ve `let` bu alanı güvenli yönetmenin araçlarıdır.
- `!!` son çare olmalı; her kullanımı potansiyel bir runtime NPE riski olarak gör.
- `if` ve `when` birer expression'dır, değer döndürebilirler; `when` tip/değer eşleştirmede `switch`'ten çok daha güçlüdür.
- `1..5` inclusive, `1 until 5` exclusive, `5 downTo 1` tersine, `step` ile aralık ayarlanır.
- Default + named parametreler Java'daki method overload ihtiyacını büyük ölçüde ortadan kaldırır.
- Kotlin'de checked exception yok, noktalı virgül opsiyonel, ternary operatör yok (yerine `if` var).

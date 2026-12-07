# Kotlin'de OOP: Sınıflar, Data Class, Interface ve Sealed Class

Kotlin'in OOP sistemi Java'ya benzer ama çok daha az boilerplate ister: constructor, getter/setter, `equals`/`hashCode` gibi şeyler çoğu durumda otomatik üretilir. Bu not, sınıf tanımından sealed class'lara kadar günlük kullanılan tüm OOP araçlarını kapsar.

```mermaid
mindmap
  root((Kotlin OOP))
    Siniflar
      Primary Constructor
      Secondary Constructor
      init Block
    Data Class
      equals hashCode
      copy
      destructuring
    Singleton
      object
      companion object
    Soyutlama
      interface
      abstract class
    Sealed
      sealed class
      sealed interface
      when exhaustive
    Extension Functions
    Visibility Modifiers
```

## Sınıflar: Constructor ve init

### Primary constructor

```kotlin
class User(val name: String, var age: Int)

val u = User("Özge", 30)
println(u.name)   // getter otomatik
u.age = 31        // setter otomatik (var olduğu için)
```

`val`/`var` ile işaretlenen primary constructor parametreleri doğrudan property olur. İşaretlenmezse sadece constructor parametresidir, property olarak dışarıdan erişilemez.

### init block ve body

```kotlin
class User(name: String, age: Int) {
    val name: String
    val age: Int

    init {
        require(age >= 0) { "Yaş negatif olamaz" }
        this.name = name.trim()
        this.age = age
    }

    val isAdult: Boolean
        get() = age >= 18   // custom getter'lı property
}
```

> Dikkat: Birden fazla `init` bloğu olabilir, sırayla (yukarıdan aşağı) ve property tanımlarıyla karışık şekilde çalıştırılır — kod okuma sırasına göre. Çok fazla `init` bloğu okunabilirliği bozar.

### Secondary constructor

```kotlin
class Point(val x: Int, val y: Int) {
    constructor(x: Int) : this(x, 0)         // primary'yi çağırmak zorunlu
    constructor() : this(0, 0)
}

val p1 = Point(5, 5)
val p2 = Point(5)      // y=0
val p3 = Point()       // 0,0
```

> İpucu: Çoğu durumda secondary constructor'a gerek yoktur — default parametreler (`class Point(val x: Int = 0, val y: Int = 0)`) aynı işi daha az kodla yapar. Secondary constructor'ı genelde Java interop veya framework (örn. Android `View`) gereksinimlerinde kullanırsın.

## Data Class

`equals`, `hashCode`, `toString`, `copy` ve destructuring (`component1`, `component2`...) otomatik üretilir.

```kotlin
data class User(val name: String, val age: Int)

val u1 = User("Özge", 30)
val u2 = User("Özge", 30)

println(u1 == u2)          // true, equals içerik bazlı (referans değil)
println(u1)                 // User(name=Özge, age=30)

val u3 = u1.copy(age = 31)  // immutable güncelleme: sadece age değişir
val (name, age) = u1        // destructuring: component1/component2 kullanır
```

> Dikkat: `data class` içindeki `equals`/`hashCode`/`copy`/destructuring sadece **primary constructor**'da tanımlı property'leri kapsar. Body içinde tanımlanan `var extra: String = ""` gibi property'ler bu üretilen fonksiyonlara dahil edilmez.

> İpucu: Mutable collection içeren data class'larda `==` ve `hashCode` güvenilir çalışmayabilir çünkü içerik değişse de referans sabit kalır ama hash değişir — mutable state tutan data class'larda dikkatli ol, mümkünse immutable (`List`, `val`) alanlar kullan.

## object: Singleton ve companion object

### object — tekil (singleton) sınıf

```kotlin
object AppConfig {
    val apiUrl = "https://api.example.com"
    fun log(msg: String) = println("[LOG] $msg")
}

AppConfig.log("başladı")   // instance yaratmaya gerek yok, doğrudan erişim
```

### companion object — Java'nın static'i

```kotlin
class User private constructor(val name: String) {
    companion object {
        const val DEFAULT_NAME = "Anonim"

        fun create(name: String?): User = User(name ?: DEFAULT_NAME)
    }
}

val u = User.create(null)   // factory method, static çağrı gibi görünür
```

> Dikkat: `companion object` bir sınıfın tek bir companion'ı olabilir ve bu da gerçek bir nesnedir (singleton) — Java'daki `static` üyeler gibi düşünme, aslında `User.Companion` adında gizli bir obje var, sadece erişim syntax'ı static'e benziyor. İsim verebilirsin: `companion object Factory { ... }`.

> İpucu: `private constructor` + `companion object` ile factory pattern çok yaygındır: dışarıdan `User(...)` çağrısını engelleyip sadece `User.create(...)` üzerinden kontrollü nesne üretimi sağlarsın.

## interface ve abstract class

```kotlin
interface Shape {
    val area: Double                 // interface'te property olabilir (ama state tutamaz)
    fun describe(): String = "Alan: $area"   // default implementasyon olabilir
}

abstract class Animal(val name: String) {
    abstract fun sound(): String     // implementasyonsuz, alt sınıf zorunlu override eder
    fun introduce() = "$name der: ${sound()}"   // concrete, miras alınır
}

class Dog(name: String) : Animal(name) {
    override fun sound() = "Hav"
}

class Circle(val radius: Double) : Shape {
    override val area: Double get() = Math.PI * radius * radius
}
```

> Dikkat: Interface'ler state (backing field) tutamaz, `val area: Double` interface'te tanımlanırsa alt sınıf bunu override etmek **zorundadır** (fonksiyonun aksine default değer property'ye verilemez).

> İpucu: Bir sınıf birden fazla interface implemente edebilir ama sadece bir abstract/concrete class'tan miras alabilir (Kotlin'de de tek kalıtım, çoklu arayüz geçerli — Java ile aynı kısıtlama).

## sealed class / sealed interface

Sealed tipler, tüm alt tiplerin **aynı dosyada veya modülde** tanımlanmasını zorunlu kılar; bu da `when` ile exhaustive (tüm durumları kapsayan) kontrol yapmanı sağlar — `else` dalına gerek kalmaz.

```kotlin
sealed interface ApiResult<out T>

data class Success<T>(val data: T) : ApiResult<T>
data class Error(val message: String, val code: Int) : ApiResult<Nothing>
object Loading : ApiResult<Nothing>

fun <T> handle(result: ApiResult<T>): String = when (result) {
    is Success -> "Veri: ${result.data}"
    is Error -> "Hata ${result.code}: ${result.message}"
    is Loading -> "Yükleniyor..."
    // else YOK, derleyici tüm alt tiplerin kapsandığını biliyor
}
```

> Dikkat: Yeni bir alt tip eklediğinde (`object Cancelled : ApiResult<Nothing>`), onu kapsamayan her `when` ifadesi **derleme zamanında hata** verir — bu, state machine / API response modelleme için sealed class'ı enum'dan çok daha güçlü yapar (her alt tip kendi verisini taşıyabilir, enum taşıyamaz).

> İpucu: `sealed class` ile `enum class`'ı karıştırma: enum sabit, veri taşımayan (ya da sabit veri taşıyan) örnekler içindir; sealed class her alt tipin kendi farklı property setine sahip olabileceği, polymorphic durumlar içindir (network response, UI state, parse sonucu vb.).

## Extension Functions

Var olan bir sınıfa, kaynak koduna dokunmadan yeni fonksiyon "ekleme" imkanı.

```kotlin
fun String.isValidEmail(): Boolean = this.contains("@") && this.contains(".")

"a@b.com".isValidEmail()   // true, String sınıfının kendi metodu gibi çağrılır

fun List<Int>.secondOrNull(): Int? = if (size >= 2) this[1] else null
```

> Dikkat: Extension function'lar **statik olarak çözülür** (compile-time), gerçek bir metot ekleme değildir — override edilemez ve runtime polymorphism'e katılmaz. Aynı isimde bir üye fonksiyon varsa, üye fonksiyon her zaman extension'a öncelik alır.

## Visibility Modifiers

| Modifier | Class üyesi | Top-level (dosya) |
|---|---|---|
| `public` (varsayılan) | Her yerden erişilir | Her yerden erişilir |
| `private` | Sadece aynı sınıf içinden | Sadece aynı dosya içinden |
| `protected` | Sınıf + alt sınıflar | (top-level'da yok) |
| `internal` | Aynı modül içinden | Aynı modül içinden |

```kotlin
class BankAccount(private var balance: Double) {
    fun deposit(amount: Double) { balance += amount }
    internal fun auditLog() = "Bakiye: $balance"   // sadece aynı Gradle modülü
}
```

> İpucu: Java'dan farklı olarak Kotlin'de varsayılan erişim seviyesi `public`'tir (Java'da package-private). `internal`, Java'da doğrudan karşılığı olmayan, modül sınırı bazlı bir görünürlük seviyesidir — kütüphane yazarken API yüzeyini kısıtlamak için çok kullanışlıdır.

## Özet

- Primary constructor parametreleri `val`/`var` ile işaretlenirse otomatik property olur; `init` blokları tanım sırasına göre çalışır.
- Secondary constructor yerine çoğunlukla default parametreler tercih edilir.
- `data class` sana `equals`, `hashCode`, `toString`, `copy`, destructuring verir — ama sadece primary constructor property'leri için.
- `object` = singleton; `companion object` = sınıfa bağlı static benzeri üyeler + factory pattern için ideal.
- Interface'ler state tutamaz ama default metot implementasyonu verebilir; abstract class state + concrete + abstract metot karışımı sunar.
- `sealed class`/`sealed interface` + exhaustive `when` = derleme zamanında garanti edilen tam durum kontrolü; yeni bir state eklendiğinde eksik `when` dalları derleyici tarafından yakalanır.
- Extension function'lar compile-time'da çözülür, mevcut sınıfa (hatta final sınıflara) yeni davranış eklemenin güvenli yoludur ama polymorphic değildir.
- Varsayılan görünürlük `public`'tir; `internal` modül sınırına, `private`/`protected` Java'daki alışılmış anlamlarına sahiptir.

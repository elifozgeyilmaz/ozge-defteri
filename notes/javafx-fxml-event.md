# JavaFX'te Event Handling, FXML ve Scene Builder

JavaFX uygulamalarında kullanıcı etkileşimi event handler'larla yakalanır ve UI'nın mantıktan ayrışması genelde FXML ile sağlanır. Bu not, saf koddan FXML tabanlı yaklaşıma geçişi, `fx:controller`/`@FXML` bağlamasını ve ne zaman hangisini seçeceğini anlatıyor.

```mermaid
mindmap
  root((Event ve FXML))
    Event Handling
      setOnAction
      Lambda
      Property binding
    FXML Nedir
      UI kod ayrimi
      Ornek fxml dosyasi
    Baglama
      fx:controller
      FXML annotation
      initialize
    Yukleme
      FXMLLoader
    Scene Builder
      Ne ise yarar
    Karar
      Kod mu FXML mi
```

## Event Handling: setOnAction ve Lambda

JavaFX kontrolleri, kullanıcı etkileşimlerini `EventHandler<ActionEvent>` arayüzü ile dışa açar. Kotlin'de bu arayüz SAM (Single Abstract Method) olduğu için lambda ile doğrudan verilebilir.

```kotlin
import javafx.scene.control.Button
import javafx.scene.control.Label
import javafx.scene.layout.VBox

val sonucEtiketi = Label("Henüz tıklanmadı")
val buton = Button("Tıkla")

buton.setOnAction { event ->
    sonucEtiketi.text = "Tıklandı: ${event.source}"
}

val kok = VBox(10.0, buton, sonucEtiketi)
```

`setOnAction` dışında çok kullanılan event handler'lar:

```kotlin
import javafx.scene.input.KeyCode

textField.setOnKeyPressed { ke ->
    if (ke.code == KeyCode.ENTER) println("Enter'a basıldı: ${textField.text}")
}

node.setOnMouseClicked { me -> println("Fare: ${me.x}, ${me.y}") }
```

> Dikkat: `setOnAction` yalnızca **tek** bir handler tutar — ikinci kez `setOnAction { ... }` çağırırsan öncekini **değiştirirsin**, üstüne eklemezsin. Birden çok dinleyici istiyorsan `addEventHandler(ActionEvent.ACTION, handler)` kullanmalısın; bu metod handler'ları biriktirir, üzerine yazmaz.

> İpucu: Event handler lambda'sı içinde ağır/bloklayan iş (network çağrısı, dosya I/O) yapma — bu kod FX Application Thread'de çalışır ve UI dondurur ("beach ball" etkisi). Ağır işi bir arka plan thread'e (`javafx.concurrent.Task` veya coroutine) taşı, sonucu `Platform.runLater` ile UI'ya yansıt.

## Property Binding (Kısaca)

JavaFX'in `Property`/`ObservableValue` sistemi, iki UI elemanını veya bir UI elemanını bir veri alanını otomatik senkronize etmeni sağlar — manuel listener yazmana gerek kalmaz.

```kotlin
import javafx.scene.control.Label
import javafx.scene.control.Slider

val slider = Slider(0.0, 100.0, 50.0)
val etiket = Label()

etiket.textProperty().bind(slider.valueProperty().asString("Değer: %.0f"))
```

Burada `etiket`, `slider` her değiştiğinde otomatik güncellenir; manuel `setOnMouseDragged` ya da listener yazmaya gerek yok. Tek yönlü binding (`bind`) kurulduktan sonra hedef property'yi (`etiket.text = "..."`) elle değiştirmeye çalışırsan hata alırsın.

> Dikkat: `textProperty()` ile `text` birbirine karıştırılır. `label.text = "x"` anlık bir değer **atamasıdır**; `label.textProperty()` ise reaktif bağlama kurmak için kullanılan `StringProperty` **referansıdır**. Bind kurulu bir property'ye `.text = ...` ile elle yazmaya çalışmak `RuntimeException` fırlatır — önce `unbind()` çağırman gerekir.

## FXML Nedir, Neden Kullanılır

FXML, UI ağacını XML ile deklaratif tanımlamana olanak veren bir formattır. Amaç, **görünüm (view) ile davranışı (controller) ayırmaktır**: tasarımcı/geliştirici FXML dosyasını (gerekirse Scene Builder'la görsel olarak) düzenlerken, Kotlin kodun sadece olay işleme ve iş mantığına odaklanır. Büyüyen bir ekranda yüzlerce satır `VBox(Button(...), ...)` kurma kodu yazmak yerine, hiyerarşiyi XML'de görürsün — bu okunabilirliği ve bakımı kolaylaştırır.

## Örnek FXML Dosyası

`src/main/resources/login.fxml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<?import javafx.scene.control.*?>
<?import javafx.scene.layout.VBox?>

<VBox xmlns:fx="http://javafx.com/fxml"
      fx:controller="com.ozge.LoginController"
      spacing="10" styleClass="kok-kutu">

    <Label text="Kullanıcı Adı:" />
    <TextField fx:id="kullaniciAdiAlani" promptText="ör. ozge" />

    <Label text="Şifre:" />
    <PasswordField fx:id="sifreAlani" />

    <Button text="Giriş Yap" onAction="#girisYap" />
    <Label fx:id="durumEtiketi" />

</VBox>
```

- `fx:controller`: bu FXML'in hangi Kotlin/Java sınıfı tarafından yönetileceğini belirtir.
- `fx:id`: XML elemanını, controller'daki aynı isimli `@FXML` alanına bağlar.
- `onAction="#girisYap"`: buton tıklanınca controller'daki `girisYap` adlı `@FXML` metodunu çağırır (başındaki `#` zorunludur).

## Controller: @FXML ile Bağlama

```kotlin
import javafx.fxml.FXML
import javafx.scene.control.Button
import javafx.scene.control.Label
import javafx.scene.control.PasswordField
import javafx.scene.control.TextField

class LoginController {

    @FXML
    private lateinit var kullaniciAdiAlani: TextField

    @FXML
    private lateinit var sifreAlani: PasswordField

    @FXML
    private lateinit var durumEtiketi: Label

    @FXML
    fun initialize() {
        // FXML yüklenip tüm @FXML alanları set edildikten SONRA otomatik çağrılır
        durumEtiketi.text = "Giriş bekleniyor..."
    }

    @FXML
    fun girisYap() {
        val kullanici = kullaniciAdiAlani.text
        val sifre = sifreAlani.text
        durumEtiketi.text = if (kullanici.isNotBlank() && sifre.isNotBlank())
            "Hoş geldin, $kullanici"
        else
            "Kullanıcı adı/şifre boş olamaz"
    }
}
```

> Dikkat: `@FXML` ile işaretlenen alanlar `FXMLLoader` tarafından reflection ile set edilir; bu nedenle alanın `fx:id` ile **isim olarak tam eşleşmesi** gerekir (`kullaniciAdiAlani` ↔ `fx:id="kullaniciAdiAlani"`). İsim yanlış yazılırsa alan `null`/`lateinit` hatasıyla patlar, derleme zamanında değil **çalışma zamanında** fark edilir — en sinsi FXML hatası budur.

> İpucu: Kotlin'de `private lateinit var` kullanmak Java'daki `private TextField x;` karşılığıdır; `var x: TextField? = null` da çalışır ama her kullanımda null-check/`!!` gerektirir, `lateinit` daha temizdir. Alanın `private` olması `@FXML` ile reflection erişimi için sorun yaratmaz.

## FXMLLoader ile Yükleme

```kotlin
import javafx.application.Application
import javafx.fxml.FXMLLoader
import javafx.scene.Scene
import javafx.stage.Stage

class LoginApp : Application() {
    override fun start(stage: Stage) {
        val loader = FXMLLoader(javaClass.getResource("/login.fxml"))
        val kok = loader.load<javafx.scene.layout.VBox>()

        stage.scene = Scene(kok, 320.0, 240.0)
        stage.title = "Giriş"
        stage.show()
    }
}

fun main() = Application.launch(LoginApp::class.java)
```

Controller'a FXML dışından (constructor parametresiyle) erişmek istersen `loader.controller as LoginController` ile referansı alabilirsin — örn. bağımlılık enjekte etmek için.

> Dikkat: `getResource("/login.fxml")` `null` dönerse (yol hatalı, dosya `resources` klasörüne kopyalanmamış), `FXMLLoader` constructor'ı değil `load()` çağrısı patlar ve hata mesajı genelde "Location is not set" olur — bu, dosya yolunu kontrol etmen gerektiğinin işaretidir.

## Scene Builder

Scene Builder, Gluon'un sağladığı ücretsiz görsel bir araçtır: FXML dosyasını sürükle-bırak ile düzenlemene, `fx:id`/`onAction` gibi özellikleri panelden atamana ve canlı önizleme yapmana olanak verir. Kod üretmez, doğrudan `.fxml` dosyasını değiştirir — yani sonradan elle de düzenleyebileceğin aynı XML'i görsel olarak yazmana yardımcı olur. Tasarım ağırlıklı ekranlarda (çok sayıda form alanı, karmaşık yerleşim) hız kazandırır; basit/az sayıda ekranlı projelerde FXML'i elle yazmak genelde daha hızlıdır.

## Ne Zaman Saf Kod, Ne Zaman FXML

- **Saf kod (önceki nottaki yaklaşım)**: küçük/orta boy ekranlar, prototipler, tek dosyada tutulabilecek basit araçlar, UI'nın çalışma zamanında dinamik olarak kurulması gerektiği durumlar (örn. veriye göre kaç satır GridPane oluşturulacağı önceden bilinmiyor).
- **FXML**: büyüyen, çok ekranlı uygulamalar; UI/mantık ayrımının takım çalışmasında (tasarımcı + geliştirici) fayda sağladığı durumlar; Scene Builder ile hızlı iterasyon istenen formlar; controller testlerini UI kurulumundan izole etmek istediğinde (FXML olmadan test edilebilir controller mantığı).

> İpucu: İkisini karıştırabilirsin — bir ekranı FXML ile tanımlarken, dinamik olarak eklenen alt bileşenleri (örn. bir liste elemanı için tekrar eden satır) kod içinde `VBox`/`HBox` ile programatik üretip FXML'den yüklenen konteynere `.children.add(...)` ile ekleyebilirsin.

## Özet

- `setOnAction { }` tek handler tutar (üzerine yazar); birden fazla dinleyici için `addEventHandler` kullan.
- Event handler'larda ağır iş yapma — FX Application Thread'i bloklar; arka plana taşı, `Platform.runLater` ile UI'ya dön.
- `textProperty().bind(...)` reaktif, tek yönlü bağlamadır; bind kurulu property'ye elle `.text = ` yazmak hata fırlatır.
- FXML, view/controller ayrımı sağlar; `fx:controller` sınıfı belirler, `fx:id` controller alanına, `onAction="#metot"` controller metoduna bağlanır.
- `@FXML` alan adları FXML'deki `fx:id` ile **tam eşleşmelidir**; eşleşmezse çalışma zamanı hatası alırsın.
- `FXMLLoader(url).load()` ile yükleme yapılır; kaynağın classpath'te doğru yolda olduğundan emin ol.
- Scene Builder, FXML'i görsel düzenlemek için bir araçtır, ayrı bir teknoloji değildir.
- Küçük/dinamik ekranlarda saf kod, büyüyen/çok ekranlı veya tasarım-ağırlıklı işlerde FXML + Scene Builder tercih edilir; ikisi birlikte de kullanılabilir.

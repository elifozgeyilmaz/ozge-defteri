# JavaFX Temelleri: Stage, Scene ve Layout'lar

JavaFX, masaüstü (ve kısmen mobil/embedded) için modern bir Java/JVM UI toolkit'idir; Swing'in yerini almak üzere tasarlandı ve retained-mode bir sahne grafiği (scene graph) üzerine kuruludur. Bu not, Kotlin ile JavaFX uygulaması yazarken ihtiyacın olan iskeleti — pencere/sahne hiyerarşisi, layout'lar, temel kontroller ve stil — pratik örneklerle anlatıyor.

```mermaid
mindmap
  root((JavaFX Temelleri))
    Nedir
      Swing ile fark
      Ne zaman kullanilir
    Yapi
      Application
      Stage
      Scene
      Node
    Layoutlar
      VBox HBox
      BorderPane
      GridPane
      StackPane
    Kontroller
      Label Button
      TextField
      CheckBox
    Stil
      Inline CSS
      Harici css dosyasi
    Kurulum
      Gradle JavaFX plugin
      Modulsuz basit kurulum
```

## JavaFX Nedir, Swing'den Farkı

JavaFX, Swing/AWT'nin aksine donanım hızlandırmalı bir render motoru (Prism) ve platforma özgü event/media katmanı (Glass, Media) üzerinde çalışır. En önemli fark **CSS ile stillendirme** ve **FXML ile deklaratif UI tanımı** desteğidir — Swing'de bunlar yoktu, her şey kodla (Look & Feel API) yapılırdı. JavaFX ayrıca property binding sistemiyle (`ObservableValue`, `Property`) reaktif UI güncellemesini birinci sınıf destekler.

Ne zaman kullanılır: yeni bir JVM masaüstü uygulaması yazıyorsan (özellikle Kotlin'le), karmaşık form/tablo/grafik içeren iç araçlar (internal tooling), veya var olan bir Swing uygulamasını kademeli olarak modernize etmek istiyorsan JavaFX mantıklı. Web tabanlı bir arayüz yeterliyse (Electron, tarayıcı) JavaFX'e gerek yok; o zaman maliyeti JVM'in masaüstü dağıtım yüküdür (jpackage ile native installer gerekir).

> İpucu: JavaFX artık JDK'nin bir parçası değil (JDK 11'den itibaren ayrıldı). Bağımsız bir modül/kütüphane olarak projene eklemen gerekir — bir sonraki bölümde detaylandırılıyor.

## Application, Stage, Scene, Node Hiyerarşisi

Her JavaFX uygulaması `javafx.application.Application` sınıfını extend eder ve `start(stage: Stage)` metodunu override eder. JavaFX runtime, `main`'den `Application.launch(...)` çağrıldığında bu metodu senin için JavaFX Application Thread üzerinde çağırır.

```kotlin
import javafx.application.Application
import javafx.scene.Scene
import javafx.scene.control.Label
import javafx.stage.Stage

class HelloApp : Application() {
    override fun start(stage: Stage) {
        val label = Label("Merhaba JavaFX")
        val scene = Scene(label, 400.0, 300.0)

        stage.title = "İlk Uygulama"
        stage.scene = scene
        stage.show()
    }
}

fun main() {
    Application.launch(HelloApp::class.java)
}
```

Hiyerarşi şöyle işler:

- **Stage**: işletim sistemindeki pencerenin kendisi (top-level window). Bir uygulamada birden fazla Stage olabilir (dialog'lar, ek pencereler).
- **Scene**: bir Stage içine konan içerik konteyneri; bir Scene'in tam olarak bir "root" node'u vardır. Bir Scene aynı anda yalnızca bir Stage'e bağlanabilir.
- **Node**: scene graph'ın her elemanı (Label, Button, VBox, hatta Shape'ler) bir `Node`'dur. Node'lar ağaç yapısı kurar; bir layout (örn. VBox) kendi içine başka Node'lar (başka layout'lar dahil) yerleştirebilir.

> Dikkat: JavaFX UI'ya sadece **JavaFX Application Thread** üzerinden dokunulabilir. Arka planda bir thread/coroutine'de veri çekip doğrudan `label.text = ...` yaparsan `IllegalStateException: Not on FX application thread` alırsın. Çözüm: `Platform.runLater { label.text = yeniDeger }` ile UI güncellemesini FX thread'ine kuyruğa al. Kotlin coroutine kullanıyorsan `Dispatchers.JavaFx` (kotlinx-coroutines-javafx) ile aynı sorunu daha idiomatik çözebilirsin.

## Layout'lar: Ne Zaman Hangisi

Layout sınıfları (`Pane` alt sınıfları), çocuk Node'ların nasıl yerleştirileceğini belirler.

### VBox / HBox — tek eksende sıralama

`VBox` çocukları dikey, `HBox` çocukları yatay sıralar. Form elemanlarını üst üste dizmek (VBox) ya da bir buton satırını yan yana dizmek (HBox) için idealdir.

```kotlin
import javafx.geometry.Insets
import javafx.scene.control.Button
import javafx.scene.control.Label
import javafx.scene.layout.HBox
import javafx.scene.layout.VBox

val baslik = Label("Kullanıcı Formu")
val butonlar = HBox(10.0, Button("Kaydet"), Button("İptal")) // spacing=10
val kok = VBox(8.0, baslik, butonlar)
kok.padding = Insets(16.0)
```

> Dikkat: VBox/HBox constructor'ındaki ilk `Double` parametre **spacing**'dir, çocuk değil. `VBox(button1, button2)` yazarsan spacing=0 olur ve elemanlar birbirine yapışır; `VBox(10.0, button1, button2)` demen gerekir. Bu en yaygın kopyala-yapıştır hatasıdır.

### BorderPane — klasik uygulama iskeleti

Beş bölge: `top`, `bottom`, `left`, `right`, `center`. Menü çubuğu üstte, durum çubuğu altta, ana içerik ortada gibi klasik masaüstü uygulama düzenleri için birebir uyar.

```kotlin
import javafx.scene.layout.BorderPane
import javafx.scene.control.Label

val duzen = BorderPane()
duzen.top = Label("Menü")
duzen.center = Label("İçerik")
duzen.bottom = Label("Durum: Hazır")
```

### GridPane — satır/sütun bazlı formlar

Hücrelere `add(node, col, row)` ile Node koyarsın; sütun/satır genişliklerini `ColumnConstraints`/`RowConstraints` ile kontrol edebilirsin. Etiket + input çiftlerinden oluşan formlar için en doğru seçimdir.

```kotlin
import javafx.scene.layout.GridPane
import javafx.scene.control.Label
import javafx.scene.control.TextField

val grid = GridPane()
grid.hgap = 10.0
grid.vgap = 8.0
grid.add(Label("Ad:"), 0, 0)
grid.add(TextField(), 1, 0)
grid.add(Label("Soyad:"), 0, 1)
grid.add(TextField(), 1, 1)
```

> İpucu: Satır/sütun indeksleri 0'dan başlar ve sıra `col, row` şeklindedir (ekseni ters düşünenler satır/sütunu karıştırır).

### StackPane — üst üste bindirme

Çocukları z-ekseninde üst üste, merkezlenmiş şekilde dizer. Bir resmin üstüne yazı bindirmek, loading overlay göstermek, ya da basit tek-elemanlı merkezleme için kullanılır.

```kotlin
import javafx.scene.layout.StackPane
import javafx.scene.control.Label
import javafx.scene.shape.Rectangle

val arka = Rectangle(200.0, 100.0)
val yazi = Label("Üstte")
val stack = StackPane(arka, yazi) // yazi, arka'nın üstünde render edilir
```

> Dikkat: VBox/HBox/GridPane/BorderPane "ne zaman hangisi" kararında sık yapılan hata, her şeyi StackPane veya tek bir VBox içine sıkıştırmaya çalışmaktır. Gerçek uygulamalarda layout'lar iç içe kullanılır: örneğin bir BorderPane'in `center`'ına bir GridPane (form), `bottom`'una bir HBox (buton satırı) koyarsın.

## Temel UI Kontrolleri

```kotlin
import javafx.scene.control.*

val etiket = Label("Kullanıcı adı:")
val girdi = TextField()
girdi.promptText = "ör. ozge.yilmaz"

val kutu = CheckBox("Beni hatırla")

val buton = Button("Giriş Yap")
buton.setOnAction {
    println("Kullanıcı: ${girdi.text}, hatırla: ${kutu.isSelected}")
}
```

- `Label`: sadece metin/ikon gösterir, kullanıcı etkileşimi almaz.
- `TextField`: tek satır metin girişi; `.text` property'si okunur/yazılır, `promptText` placeholder'dır.
- `Button`: `setOnAction { ... }` ile tıklama olayına lambda bağlarsın (detaylı event handling bir sonraki notta).
- `CheckBox`: `isSelected: Boolean` property'si durumu tutar.

> İpucu: `TextField().text` Kotlin'de doğrudan property gibi okunur/atanır (`girdi.text = "x"`), çünkü JavaFX getter/setter çiftleri Kotlin tarafından property olarak görülür. Fakat `textProperty()` gibi `XxxProperty()` metodları property **değil**, `ObservableValue` döndüren ayrı metodlardır — binding için onlar kullanılır.

## CSS ile Stil Verme

Her Node, `.style` ile satır içi (inline) CSS alabilir veya `scene.stylesheets` ile harici bir `.css` dosyası bağlanabilir. JavaFX CSS söz dizimi web CSS'ine çok benzer ama özellik adları `-fx-` öneki taşır.

```kotlin
// Inline
buton.style = "-fx-background-color: #2b6cb0; -fx-text-fill: white; -fx-font-weight: bold;"
```

Harici dosya için `src/main/resources/style.css`:

```css
.button {
    -fx-background-color: #2b6cb0;
    -fx-text-fill: white;
    -fx-font-weight: bold;
}

.label-baslik {
    -fx-font-size: 18px;
}
```

Bağlama:

```kotlin
scene.stylesheets.add(javaClass.getResource("/style.css")!!.toExternalForm())
baslik.styleClass.add("label-baslik") // CSS class'ı Node'a ekle
```

> Dikkat: `getResource` yolunun başına `/` koymazsan sınıfın bulunduğu paket relative aranır; kaynak dosya `resources` kökünde ise `/style.css` (başta slash) doğru yoldur. Yanlış yol sessizce `null` döner ve `!!` ile `NullPointerException` fırlatır — build'de stil dosyasının gerçekten classpath'e kopyalandığını (Gradle `resources` dizini) kontrol et.

## Kotlin + JavaFX Projesi Kurmak

JavaFX JDK'den ayrı olduğu için build aracına JavaFX bağımlılıklarını ve platforma özgü native modüllerini eklemen gerekir. En pratik yol Gradle ile `org.openjfx.javafxplugin`'i kullanmaktır:

```kotlin
// build.gradle.kts
plugins {
    kotlin("jvm") version "1.9.24"
    id("org.openjfx.javafxplugin") version "0.1.0"
    application
}

javafx {
    version = "21.0.2"
    modules = listOf("javafx.controls", "javafx.fxml")
}

application {
    mainClass.set("MainKt")
}
```

Bu plugin, işletim sistemine uygun native JavaFX jar'larını (`win`, `mac`, `linux` classifier'ları) otomatik ekler; manuel olarak doğru platform jar'ını seçmek zorunda kalmazsın.

> İpucu: Basit, tek-modüllü bir öğrenme/prototip projesinde **module-info.java eklemene gerek yok**. JavaFX'i classpath üzerinden (module path değil) çalıştırmak, `javafx` Gradle plugin'inin varsayılan davranışıdır ve küçük projeler için yeterlidir. `module-info.java` ve Java Platform Module System (JPMS) entegrasyonu, yalnızca `jlink` ile küçük bir runtime image'ı paketlemek istediğinde gündeme gelir — iş deliverable'ı için bunu şimdiden gerektirmiyorsa atla.

> Dikkat: `main` fonksiyonunu doğrudan çalıştırırsan (IDE "Run" butonu) bazı IDE/JVM kombinasyonlarında `Application.launch` için modül erişimi hataları görebilirsin. Çözüm genelde Gradle `application` plugin'i üzerinden (`./gradlew run`) çalıştırmaktır, çünkü bu run task'ı gerekli `--add-opens`/module-path argümanlarını otomatik ayarlar.

## Özet

- JavaFX = retained-mode scene graph + CSS + (opsiyonel) FXML; Swing'in modern yerine geçen, JDK'den ayrı dağıtılan bir kütüphane.
- Hiyerarşi: `Application.start(stage)` → `Stage` (pencere) → `Scene` (içerik + boyut) → root `Node` (genelde bir layout).
- UI sadece JavaFX Application Thread'de değiştirilir; arka plan thread'den `Platform.runLater { }` kullan.
- Layout seçimi: tek eksen sıralama → VBox/HBox; klasik uygulama iskeleti → BorderPane; form/tablo → GridPane; üst üste bindirme → StackPane. Gerçek layout'lar genelde bunların iç içe kombinasyonudur.
- VBox/HBox constructor'ının ilk `Double` parametresi spacing'dir, bunu unutmak en sık rastlanan hata.
- `TextField.text` gibi getter/setter'lar Kotlin'de property gibi kullanılır; `textProperty()` ise binding için ayrı bir `ObservableValue` döner.
- CSS inline (`node.style`) veya harici dosya (`scene.stylesheets.add(...)`) ile uygulanır; `-fx-` önekine dikkat.
- Gradle `org.openjfx.javafxplugin` ile kurulum yapılır; küçük/öğrenme projelerinde `module-info.java` şart değildir.

# Kotlin + JavaFX ile Mini Proje: Basit Bir Masaüstü Uygulaması

Bu not, önceki iki nottaki kavramları (Stage/Scene/layout, event handling, binding) tek bir çalışan uygulamada birleştiriyor: `ListView` tabanlı, ekleme/silme/işaretleme yapılabilen basit bir Todo listesi. FXML kullanmıyoruz — her şey tek dosyada, saf Kotlin kodu olarak kurulu, böylece proje bağımsız ve takip edilebilir kalıyor.

```mermaid
mindmap
  root((Todo Mini Proje))
    Kurulum
      Gradle JavaFX
    Veri Modeli
      ObservableList
      ListView
    Arayuz
      TextField Buton
      VBox HBox
    Davranislar
      Ekleme
      Silme
      Isaretleme
    Stil
      Basit CSS
    Genisletme
      Oneriler
```

## Proje Kurulumu (Tek Satır Varsayım)

Önceki nottaki Gradle kurulumunun (Kotlin plugin + `org.openjfx.javafxplugin`, `javafx.controls` modülü) zaten yapıldığını ve `main` fonksiyonunun `MainKt` olarak çalıştırılabildiğini varsayıyoruz.

## Hedef Davranış

- Üstte bir `TextField` + "Ekle" butonu: yeni görev eklemek için.
- Ortada bir `ListView`: görevleri satır satır gösterir, her satırda bir `CheckBox` (tamamlandı işareti) ve görev metni var.
- Her satırda bir "Sil" butonu.
- Tamamlanan görevler üstü çizili gösterilir.

## Veri Modeli: Todo + ObservableList

Önce basit bir veri sınıfı ve bunu tutan gözlemlenebilir liste tanımlıyoruz. JavaFX `ListView`, `ObservableList` üzerindeki değişiklikleri (ekleme/silme) otomatik yakalar ve UI'yı günceller — manuel `refresh()` çağırmana gerek kalmaz.

```kotlin
import javafx.collections.FXCollections
import javafx.collections.ObservableList

data class Todo(
    val baslik: String,
    var tamamlandi: Boolean = false
)

val gorevler: ObservableList<Todo> = FXCollections.observableArrayList()
```

> Dikkat: `FXCollections.observableArrayList()` döndürdüğü liste thread-safe **değildir**. Görevleri bir arka plan thread'den (örn. bir dosyadan okuma coroutine'i) eklemeye çalışırsan tutarsız state veya exception alabilirsin. Arka planda hazırlanan veriyi `Platform.runLater { gorevler.addAll(...) }` ile FX thread'ine taşı.

## ListView İçeriğini Özelleştirme: cellFactory

`ListView<Todo>` varsayılan olarak her elemanı `toString()` ile gösterir. Bizim CheckBox + metin + sil butonu olan bir satır istiyoruz; bunun için `cellFactory` ile her hücrenin nasıl çizileceğini tanımlıyoruz.

```kotlin
import javafx.scene.control.*
import javafx.scene.layout.HBox
import javafx.geometry.Pos

fun gorevHucresiOlustur(): ListCell<Todo> {
    return object : ListCell<Todo>() {
        override fun updateItem(todo: Todo?, bos: Boolean) {
            super.updateItem(todo, bos)

            if (bos || todo == null) {
                text = null
                graphic = null
                return
            }

            val checkBox = CheckBox()
            checkBox.isSelected = todo.tamamlandi
            checkBox.setOnAction {
                todo.tamamlandi = checkBox.isSelected
                // listeyi "değişti" olarak işaretlemek için elemanı yeniden set ediyoruz
                listView.refresh()
            }

            val etiket = Label(todo.baslik)
            if (todo.tamamlandi) {
                etiket.style = "-fx-strikethrough: true; -fx-opacity: 0.6;"
            }

            val silButon = Button("Sil")
            silButon.setOnAction { gorevler.remove(todo) }

            val satir = HBox(8.0, checkBox, etiket, silButon)
            satir.alignment = Pos.CENTER_LEFT
            HBox.setHgrow(etiket, javafx.scene.layout.Priority.ALWAYS)

            graphic = satir
        }
    }
}
```

> Dikkat: `cellFactory` içindeki `listView` değişkenine erişim için bu fonksiyonun dışarıdan `listView` referansını görmesi gerekir (kapanış/closure); aşağıdaki tam örnekte bunu bir sınıf alanı olarak tutuyoruz, aksi halde "unresolved reference" hatası alırsın. Ayrıca `updateItem` içinde her çağrıda **yeni** `CheckBox`/`Button` nesnesi oluşturmak normaldir — JavaFX hücreleri geri dönüştürür (cell recycling), bu yüzden eski event handler'ların birikmesinden endişelenme; her `updateItem` çağrısı o hücrenin handler'larını komple yeniden kurar.

> İpucu: `graphic` set etmek yerine `text` kullanıp kompleks bir string formatlamaya çalışmak (örn. Unicode karakterlerle checkbox simülasyonu) kısa vadede cazip gelebilir ama tıklanabilir gerçek kontrol (CheckBox, Button) elde edemezsin. İnteraktif satır öğeleri için her zaman `graphic` + layout kombinasyonu kullan.

## Tam Uygulama

```kotlin
import javafx.application.Application
import javafx.collections.FXCollections
import javafx.collections.ObservableList
import javafx.geometry.Insets
import javafx.geometry.Pos
import javafx.scene.Scene
import javafx.scene.control.*
import javafx.scene.layout.HBox
import javafx.scene.layout.Priority
import javafx.scene.layout.VBox
import javafx.stage.Stage

data class Todo(val baslik: String, var tamamlandi: Boolean = false)

class TodoApp : Application() {

    private val gorevler: ObservableList<Todo> = FXCollections.observableArrayList()
    private lateinit var listView: ListView<Todo>

    override fun start(stage: Stage) {
        listView = ListView(gorevler)
        listView.setCellFactory { gorevHucresiOlustur() }
        listView.prefHeight = 320.0

        val girdiAlani = TextField()
        girdiAlani.promptText = "Yeni görev yaz..."
        girdiAlani.prefWidth = 260.0

        val ekleButon = Button("Ekle")

        fun gorevEkle() {
            val metin = girdiAlani.text.trim()
            if (metin.isNotEmpty()) {
                gorevler.add(Todo(metin))
                girdiAlani.clear()
                girdiAlani.requestFocus()
            }
        }

        ekleButon.setOnAction { gorevEkle() }
        // Enter'a basınca da eklesin
        girdiAlani.setOnAction { gorevEkle() }

        val girdiSatiri = HBox(8.0, girdiAlani, ekleButon)
        girdiSatiri.alignment = Pos.CENTER_LEFT
        HBox.setHgrow(girdiAlani, Priority.ALWAYS)

        val baslik = Label("Yapılacaklar Listesi")
        baslik.style = "-fx-font-size: 18px; -fx-font-weight: bold;"

        val kok = VBox(12.0, baslik, girdiSatiri, listView)
        kok.padding = Insets(16.0)
        kok.style = "-fx-background-color: #f7f7f7;"

        stage.title = "Todo"
        stage.scene = Scene(kok, 420.0, 480.0)
        stage.show()
    }

    private fun gorevHucresiOlustur(): ListCell<Todo> {
        return object : ListCell<Todo>() {
            override fun updateItem(todo: Todo?, bos: Boolean) {
                super.updateItem(todo, bos)

                if (bos || todo == null) {
                    text = null
                    graphic = null
                    return
                }

                val checkBox = CheckBox()
                checkBox.isSelected = todo.tamamlandi
                checkBox.setOnAction {
                    todo.tamamlandi = checkBox.isSelected
                    listView.refresh()
                }

                val etiket = Label(todo.baslik)
                etiket.style = if (todo.tamamlandi)
                    "-fx-strikethrough: true; -fx-opacity: 0.6;"
                else
                    "-fx-strikethrough: false;"

                val silButon = Button("Sil")
                silButon.setOnAction { gorevler.remove(todo) }

                val satir = HBox(8.0, checkBox, etiket, silButon)
                satir.alignment = Pos.CENTER_LEFT
                HBox.setHgrow(etiket, Priority.ALWAYS)

                graphic = satir
            }
        }
    }
}

fun main() {
    Application.launch(TodoApp::class.java)
}
```

> Dikkat: `silButon.setOnAction { gorevler.remove(todo) }` — burada `todo`, `updateItem`'ın parametresi olan **o anki** görevi closure ile yakalar. Eğer bunun yerine hücrenin index'ini (`index`) tutup `gorevler[index]` ile silmeye çalışsaydın, liste her değiştiğinde index kayması nedeniyle yanlış elemanı silme riskiyle karşılaşırdın. Nesnenin kendisini (`todo`) yakalamak daha güvenlidir.

> İpucu: `listView.refresh()` biraz kaba bir çözümdür — tüm görünür hücreleri yeniden çizer. Daha "doğru" JavaFX yolu, `Todo` sınıfını `tamamlandi` için bir `BooleanProperty` kullanacak şekilde yazıp (`SimpleBooleanProperty`), checkbox'ı `checkBox.selectedProperty().bindBidirectional(todo.tamamlandiProperty())` ile bağlamaktır — böylece tek bir elemanın görünümü, tüm listeyi yeniden çizmeden güncellenir. Küçük bir Todo listesinde `refresh()` performans sorunu yaratmaz, ama yüzlerce/binlerce satırlı bir listede bu fark eder.

## Küçük Stil Dokunuşu

Yukarıdaki kodda zaten inline `-fx-` stilleri var (başlık fontu, arka plan rengi, üstü çizili metin). Aynı şeyi harici bir `.css` dosyasına taşımak istersen (önceki nottaki yöntemle):

```css
/* todo.css */
.root-vbox {
    -fx-background-color: #f7f7f7;
}

.baslik-etiketi {
    -fx-font-size: 18px;
    -fx-font-weight: bold;
}
```

```kotlin
kok.styleClass.add("root-vbox")
baslik.styleClass.add("baslik-etiketi")
stage.scene.stylesheets.add(javaClass.getResource("/todo.css")!!.toExternalForm())
```

> Dikkat: `getResource` çağrısını `stage.scene = Scene(...)` satırından **önce** değil sonra yapman gerekiyor çünkü `stylesheets`, `Scene` nesnesine aittir — `Scene` henüz oluşmadan `scene.stylesheets`'e erişmeye çalışırsan `null` referans hatası alırsın. Yukarıdaki örnekte önce `Scene`'i `stage.scene`'e atayıp sonra stil eklemek en güvenli sıradır.

## Bu Uygulamayı Genişletme Önerileri

- **Kalıcılık (persistence)**: Görevleri uygulama kapanınca kaybetmemek için `gorevler` listesini JSON'a (kotlinx.serialization) ya da basit bir SQLite/Room-benzeri çözüme kaydet; `start()` içinde dosyadan okuyup `gorevler.addAll(...)` ile yükle. Bu, iş ortamında "basit araç" taleplerinde en sık istenen özelliktir.
- **Filtreleme/arama**: Üstteki `TextField`'ın yanına ikinci bir arama kutusu ekleyip, `gorevler`'i filtrelemek için `FilteredList<Todo>` + `listView.items = filtrelenmisListe` kullan; büyük listelerde kullanıcı deneyimini doğrudan iyileştirir.
- **Öncelik/kategori alanı**: `Todo` data class'ına `oncelik: Int` veya `kategori: String` ekleyip, `ListView` yerine `TableView<Todo>` kullanarak sütun bazlı (öncelik, kategori, tamamlanma) bir görünüme geçebilirsin — bu, gerçek iş uygulamalarında ListView'dan TableView'a geçişin tipik tetikleyicisidir.

## Özet

- `ObservableList` + `ListView`, veri değiştiğinde UI'yı otomatik günceller; manuel yenileme gerekmez (bireysel property değişiklikleri hariç — onun için `refresh()` veya property binding gerekir).
- `cellFactory`/`updateItem` ile satırlara CheckBox, Label, Button gibi gerçek interaktif kontroller koyabilirsin; hücreler geri dönüştürülür, her `updateItem` çağrısı handler'ları yeniden kurar.
- Silme/işaretleme gibi işlemlerde index yerine nesnenin kendisini (closure ile) yakalamak, liste değişince index kaymasından kaynaklanan hataları önler.
- `ObservableList` thread-safe değildir; arka plandan veri eklerken `Platform.runLater` kullan.
- İnline `-fx-` stilleri hızlı prototipleme için yeterlidir; büyüyen projede harici `.css` + `styleClass` daha sürdürülebilirdir.
- Doğal genişletme yönleri: kalıcılık (dosya/DB), filtreleme (`FilteredList`), ve çok sütunlu ihtiyaçlarda `ListView`'dan `TableView`'a geçiş.

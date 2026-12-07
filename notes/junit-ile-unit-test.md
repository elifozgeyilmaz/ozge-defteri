# JUnit ile Unit Test Yazmak

JUnit 5 (Jupiter), Java/Kotlin dünyasında unit test yazmanın standart yoludur. Bu not, günlük kullanımda ihtiyacınız olan anotasyonları, assertion'ları, parametrik testleri, AAA deseni ve temel mocking'i (Mockito) kapsar.

```mermaid
mindmap
  root((JUnit ile Unit Test))
    Temel Yapi
      Test
      BeforeEach AfterEach
      BeforeAll AfterAll
    Assertionlar
      assertEquals assertTrue
      assertThrows
    Parametrik Testler
      ValueSource
      CsvSource
    AAA Deseni
      Arrange
      Act
      Assert
    Mocking
      mock
      when thenReturn
      verify
    Coverage
      Ne olcer
      Yuzde 100 neden yaniltici
```

## Temel Yapı: Anotasyonlar

JUnit 5'te bir test sınıfı, `@Test` ile işaretlenmiş metodlardan oluşur. Her metod birbirinden bağımsız çalışmalıdır.

```java
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

class ShoppingCartTest {

    private ShoppingCart cart;

    @BeforeAll
    static void once() {
        // Sinif seviyesinde bir kere calisir: agir kaynaklari burada ac (orn. veritabani baglantisi)
        System.out.println("Test sinifi basliyor");
    }

    @BeforeEach
    void setUp() {
        // Her testten once calisir: temiz bir baslangic durumu saglar
        cart = new ShoppingCart();
    }

    @Test
    void bosSepetinToplamiSifirOlmali() {
        assertEquals(0.0, cart.getTotal());
    }

    @AfterEach
    void tearDown() {
        // Her testten sonra calisir: kaynaklari temizle
        cart.clear();
    }

    @AfterAll
    static void allDone() {
        System.out.println("Test sinifi bitti");
    }
}
```

| Anotasyon | Ne Zaman Çalışır |
|---|---|
| `@BeforeAll` | Sınıftaki tüm testlerden önce, bir kez (static olmalı). |
| `@BeforeEach` | Her testten önce, bir kez. |
| `@Test` | Her test metodu için. |
| `@AfterEach` | Her testten sonra, bir kez. |
| `@AfterAll` | Sınıftaki tüm testlerden sonra, bir kez (static olmalı). |

> Dikkat: Testler arasında state paylaşmak (örn. `@BeforeAll` içinde oluşturulan mutable bir nesneyi tüm testlerin paylaşması) testlerin çalıştırılma sırasına bağımlı hale gelmesine yol açar. Her test, hangi sırada çalışırsa çalışsın aynı sonucu vermelidir. `@BeforeEach` ile taze bir durum kurmak bu riski ortadan kaldırır.

## Assertion'lar

```java
@Test
void temelAssertionOrnekleri() {
    assertEquals(4, 2 + 2);
    assertTrue(cart.isEmpty());
    assertFalse(cart.hasDiscount());
    assertNull(cart.getLastError());
    assertNotNull(cart);

    assertThrows(IllegalArgumentException.class, () -> {
        cart.applyDiscount(-10);
    });

    // Birden fazla assertion'i hepsini calistirip hepsini birden raporlamak icin
    assertAll("sepet durumu",
        () -> assertEquals(0, cart.getItemCount()),
        () -> assertEquals(0.0, cart.getTotal())
    );
}
```

- `assertThrows(SinifTuru.class, lambda)`: Beklenen exception fırlatılmazsa test başarısız olur; fırlatılırsa exception nesnesini de döner (mesajını kontrol edebilirsiniz).
- `assertAll(...)`: İçindeki assertion'lardan biri başarısız olsa da diğerleri de çalışır ve hepsi tek raporda gösterilir — tek tek `assertEquals` çağırsanız ilk hata testi durdururdu.

> İpucu: Bir testte tek bir mantıksal şeyi doğrulayın. Aynı test metodunda ilgisiz 5 farklı davranışı `assertEquals` ile art arda kontrol etmek, hata mesajını okurken "hangi assertion patladı, neden?" sorusunu zorlaştırır. İlişkili doğrulamalar için `assertAll` kullanın, ilişkisiz davranışlar için ayrı test metodu yazın.

## Test İsimlendirme ve AAA Deseni

İyi bir test ismi, testi çalıştırmadan ne test ettiğini anlatmalıdır. Yaygın kalıp: `metod_durum_beklenenSonuc` veya Türkçe/doğal dilde okunabilir isim.

AAA (Arrange-Act-Assert), bir testin üç net bölüme ayrılmasıdır:

```java
@Test
void indirimKoduGecerliyseToplamFiyatDusurulmeli() {
    // Arrange: test icin gereken durumu kur
    ShoppingCart cart = new ShoppingCart();
    cart.addItem(new Item("kitap", 100.0));

    // Act: test edilen davranisi calistir
    cart.applyDiscountCode("YUZDE20");

    // Assert: sonucu dogrula
    assertEquals(80.0, cart.getTotal(), 0.001);
}
```

> Dikkat: Arrange, Act ve Assert bölümlerini birbirine karıştırmak (örn. act'ten önce assert çağırmak, ya da bir testte birden fazla "act" yapmak) testi okumayı ve hatada neyin bozulduğunu anlamayı zorlaştırır. Her test tek bir "act" içermeli.

## Parametrize Edilmiş Testler

Aynı test mantığını farklı girdilerle tekrar tekrar yazmak yerine `@ParameterizedTest` kullanılır.

```java
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.provider.CsvSource;

class DiscountValidatorTest {

    @ParameterizedTest
    @ValueSource(strings = {"", " ", "   "})
    void bosVeyaBoslukluKodGecersizOlmali(String code) {
        assertFalse(DiscountValidator.isValid(code));
    }

    @ParameterizedTest
    @CsvSource({
        "100.0, 0.10, 90.0",
        "200.0, 0.50, 100.0",
        "50.0,  0.0,  50.0"
    })
    void indirimHesabiDogruOlmali(double price, double discountRate, double expected) {
        double result = DiscountValidator.applyDiscount(price, discountRate);
        assertEquals(expected, result, 0.001);
    }
}
```

- `@ValueSource`: Tek bir türden (String, int, double...) basit değer listesi verir.
- `@CsvSource`: Birden fazla parametreyi tek satırda virgülle ayırarak verir — tablo şeklinde test verisi tanımlamanın en yaygın yolu.

> İpucu: Bir fonksiyonun 5-6 farklı girdi/çıktı kombinasyonunu ayrı ayrı `@Test` metodları olarak yazmak yerine `@CsvSource` ile tek metodda toplamak, kod tekrarını azaltır ve yeni bir durum eklemeyi tek satırlık bir ekleme haline getirir.

## Mockito ile Basit Mocking

Gerçek bir bağımlılığı (örn. bir veritabanı servisini) testte kullanmak istemediğinizde, onun yerine sahte bir nesne (mock) kullanılır.

```java
import org.mockito.Mockito;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class OrderServiceTest {

    @Test
    void stokYetersizdeSiparisOlusturulmamali() {
        // Arrange: bagimliligi mockla
        InventoryClient inventoryClient = mock(InventoryClient.class);
        when(inventoryClient.getStock("SKU-1")).thenReturn(0);

        OrderService service = new OrderService(inventoryClient);

        // Act
        boolean result = service.placeOrder("SKU-1", 1);

        // Assert: donen degeri kontrol et
        assertFalse(result);

        // Assert: belirli bir metodun belirli parametrelerle cagrildigini dogrula
        verify(inventoryClient).getStock("SKU-1");
        verify(inventoryClient, never()).reserveStock(any(), anyInt());
    }
}
```

- `mock(Sinif.class)`: Gerçek nesnenin yerine geçen, hiçbir gerçek mantık içermeyen sahte nesne oluşturur.
- `when(x.metod()).thenReturn(deger)`: Mock'a, belirli bir çağrı için ne döneceğini öğretir (stubbing).
- `verify(x).metod(parametreler)`: Mock üzerindeki belirli bir metodun, belirli parametrelerle (en az) bir kez çağrıldığını doğrular.
- `verify(x, never()).metod(...)`: O metodun hiç çağrılmadığını doğrular — yan etkilerin istenmeyen şekilde tetiklenmediğini kanıtlamak için önemlidir.

> Dikkat: Mock'u her şeyi doğrulamak için kullanmak (over-mocking) testi uygulamanın gerçek davranışından koparır. Eğer bir sınıfın iç detaylarını (private metod çağrı sırası gibi) mock ile sıkı sıkıya test ederseniz, implementasyonu refactor ettiğinizde davranış değişmediği halde testler kırılır. Mock'u genelde **dış bağımlılıklar** (ağ, veritabanı, dosya sistemi, üçüncü parti servis) için kullanın, kendi iç mantığınızı değil.

> İpucu: `verify()` çağrısını unutmak yaygın bir hata — sadece `when().thenReturn()` ile stub kurup dönen değeri kontrol etmek bazen yeterlidir, ama "bu yan etki gerçekten tetiklendi mi?" sorusuna cevap vermek için `verify()` gereklidir.

## Test Coverage (Kapsama) Kavramı

Coverage, testlerin kodun hangi yüzdesini (satır, dal/branch, metod) çalıştırdığını ölçer. JaCoCo gibi araçlar bunu otomatik raporlar.

```java
// Branch coverage ornegi: asagidaki fonksiyonun iki dalini da (true/false) test etmek gerekir
public boolean isEligibleForDiscount(int age, boolean isMember) {
    if (age >= 65 || isMember) {
        return true;
    }
    return false;
}
```

Bu fonksiyon için en az iki test gerekir: biri `true` dönen bir durum, biri `false` dönen bir durum. Sadece bir dalı test etmek, satır coverage'ı yüksek gösterse de dal (branch) coverage'ı eksik bırakır.

> Dikkat: **%100 coverage hedefi genelde yanıltıcıdır.** Coverage, bir satırın *çalıştığını* gösterir, o satırın *doğru test edildiğini* göstermez. Örneğin bir metodu çağırıp sonucunu hiç `assert` etmeden bırakan bir test, o satırı "kapsar" ama hiçbir şey doğrulamaz. %100 coverage'a ulaşmak için getter/setter gibi trivial kod için anlamsız testler yazmak, zaman kaybıdır ve gerçek hataları yakalama olasılığını artırmaz.

> İpucu: Coverage'ı bir hedef değil, bir **sinyal** olarak kullanın — "test edilmemiş kritik bir dal var mı?" sorusuna cevap vermek için. Kritik iş mantığında (fiyatlandırma, yetkilendirme, ödeme) yüksek coverage anlamlıdır; basit DTO/model sınıflarında %100'e zorlamak gereksizdir.

## Özet

- `@BeforeEach`/`@AfterEach` her testten önce/sonra, `@BeforeAll`/`@AfterAll` sınıf başına bir kez çalışır; testler arası state paylaşmaktan kaçınılmalı.
- `assertThrows` exception doğrulamak için, `assertAll` ilişkili birden fazla assertion'ı tek testte toplu raporlamak için kullanılır.
- AAA deseni (Arrange-Act-Assert) testi okunabilir ve tek sorumluluklu tutar; bir testte tek bir "act" olmalı.
- `@ParameterizedTest` + `@ValueSource`/`@CsvSource`, tekrarlı test mantığını kod tekrarı yapmadan çoklu girdiyle çalıştırır.
- Mockito: `mock()` sahte nesne oluşturur, `when().thenReturn()` davranış öğretir, `verify()` çağrıldığını doğrular; dış bağımlılıkları mocklayın, kendi iç mantığınızı değil.
- Coverage bir sinyal aracıdır, hedef değil; %100 coverage bazı satırları "çalıştırmak" demektir, "doğru test etmek" demek değildir.

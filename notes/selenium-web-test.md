# Selenium ile Web UI Test Otomasyonu

Selenium WebDriver, bir tarayıcıyı kod ile kontrol ederek kullanıcı etkileşimlerini (tıklama, yazma, sayfa okuma) otomatikleştirmenizi sağlar. Bu not, WebDriver'ın nasıl çalıştığını, element bulma stratejilerini ve en kritik konuyu — bekleme stratejilerini — detaylı işler, çünkü yanlış bekleme flaky testlerin bir numaralı sebebidir.

```mermaid
mindmap
  root((Selenium WebDriver))
    WebDriver Nedir
      Driver tarayici protokolu
      Kurulum
    Element Bulma
      id
      css selector
      xpath
      Kirilganlik
    Temel Etkilesimler
      click sendKeys getText
    Bekleme Stratejileri
      Implicit wait
      Explicit wait
      WebDriverWait ExpectedConditions
    Ornek Senaryo
      Login formu
      Dogrulama
```

## WebDriver Nedir, Nasıl Çalışır?

WebDriver, testinizin tarayıcıyla konuşmasını sağlayan bir protokol/API'dir. Test kodunuz WebDriver'a "bu elemente tıkla" komutu verir; WebDriver bunu tarayıcıya özel bir sürücüye (örn. ChromeDriver) iletir, sürücü de gerçek tarayıcı sürecini (Chrome) kontrol eder.

```
Test Kodu  -->  WebDriver API  -->  Browser Driver (ChromeDriver)  -->  Gerçek Tarayıcı (Chrome)
```

Modern Selenium (4.x), W3C WebDriver protokolünü kullanır: komutlar HTTP üzerinden JSON olarak sürücüye gönderilir, sürücü tarayıcıyı native olarak kontrol eder.

### Temel Kurulum

```java
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;

public class LoginTest {
    public static void main(String[] args) {
        WebDriver driver = new ChromeDriver();
        driver.get("https://example.com/login");
        // ... test adimlari
        driver.quit(); // tarayici surecini tamamen kapatir
    }
}
```

> Dikkat: `driver.quit()` çağırmayı unutmak, her test sonrası açık kalan tarayıcı süreçlerinin birikmesine ve CI makinesinde kaynakların tükenmesine yol açar. `@AfterEach` içinde `driver.quit()` çağırmak standart pratiktir.

## Element Bulma Stratejileri

Selenium, bir sayfadaki elementi farklı stratejilerle (`By` sınıfı) bulur. Hangisini kullanacağınız, elementin sayfadaki kararlılığına bağlıdır.

```java
driver.findElement(By.id("username"));
driver.findElement(By.cssSelector(".login-form input[name='password']"));
driver.findElement(By.xpath("//button[text()='Giriş Yap']"));
driver.findElement(By.name("email"));
driver.findElement(By.linkText("Şifremi Unuttum"));
```

| Strateji | Ne Zaman Tercih Edilir | Kırılganlık |
|---|---|---|
| `By.id` | Element benzersiz bir `id`'ye sahipse — **en kararlı ve en hızlı seçenek.** | En düşük |
| `By.cssSelector` | `id` yoksa ama class/attribute ile hedeflenebiliyorsa. | Düşük-orta |
| `By.name` | Form elemanlarında `name` attribute'u varsa. | Düşük-orta |
| `By.xpath` | CSS ile ifade edilemeyen durumlar (metne göre bulma, parent'tan child'a karmaşık ilişki). | Yüksek |
| `By.linkText` | Link elementlerini görünen metnine göre bulmak. | Metin değişirse kırılır |

> Dikkat: XPath'i gereksiz yere katmanlı/uzun yazmak en yaygın kırılganlık sebebidir. Örneğin `//div[@class='container']/div[2]/div/div[1]/span` gibi bir XPath, sayfanın DOM yapısında ufak bir değişiklik (bir `div` eklenmesi) olduğunda tamamen kırılır. Mümkünse elemente en kısa, en anlamlı yoldan ulaşın: `By.id` > `By.cssSelector` > kısa, attribute tabanlı XPath (`//button[@data-testid='submit']`) > uzun, yapısal XPath.

> İpucu: Test edilebilirlik için uygulamaya `data-testid` gibi test'e özel attribute'lar eklemek (eğer kod tabanına erişiminiz varsa), hem CSS selector'ı hem XPath'i çok daha kararlı hale getirir: `By.cssSelector("[data-testid='submit-button']")`. Bu attribute'lar stil veya metinden bağımsız olduğu için tasarım değişikliklerinden etkilenmez.

## Temel Etkileşimler

```java
WebElement usernameField = driver.findElement(By.id("username"));
usernameField.sendKeys("ozge.yilmaz");      // metin yazar

WebElement loginButton = driver.findElement(By.id("login-button"));
loginButton.click();                        // tiklar

WebElement welcomeMsg = driver.findElement(By.id("welcome-message"));
String text = welcomeMsg.getText();          // gorunen metni okur

boolean isDisplayed = welcomeMsg.isDisplayed(); // element gorunur mu
boolean isEnabled = loginButton.isEnabled();    // element etkilesime acik mi
```

- `click()`: Elemente tıklar — element görünür ve etkileşime açık olmalı, aksi halde exception fırlatır.
- `sendKeys(metin)`: Bir input/textarea'ya karakter karakter yazar.
- `getText()`: Elementin görünür (render edilmiş) metnini döner — gizli elementlerin metnini döndürmez.

## Bekleme Stratejileri (Flaky Testlerin En Büyük Sebebi)

Web sayfaları asenkrondur: bir buton tıklandığında sonuç anında DOM'a gelmeyebilir (AJAX çağrısı, animasyon, React render döngüsü). Selenium'un elementi "henüz orada değilken" bulmaya çalışması, otomasyonun en sık karşılaştığı flaky test sebebidir.

### Neden `Thread.sleep()` Kullanılmamalı

```java
// KOTU ORNEK - yapmayin
loginButton.click();
Thread.sleep(3000); // 3 saniye sabit bekleme
String result = driver.findElement(By.id("result")).getText();
```

> Dikkat: `Thread.sleep()` iki yönden de kötüdür: (1) Eğer sunucu 3 saniyeden uzun sürerse test hâlâ flaky olur — sabit süre garanti vermez. (2) Eğer sonuç 200ms'de gelirse, test gereksiz yere 2.8 saniye kaybeder — yüzlerce testte bu süre birikip CI'ı çok yavaşlatır. `Thread.sleep()` test paketinizdeki en büyük zaman kaybı ve en güvenilmez bekleme yöntemidir.

### Implicit Wait

```java
driver.manage().timeouts().implicitlyWait(Duration.ofSeconds(5));
```

Driver'a global olarak "bir elementi bulamazsan, bulana kadar en fazla 5 saniye bekle" der. Tüm `findElement` çağrılarına otomatik uygulanır.

> Dikkat: Implicit wait, sadece "element DOM'da var mı" sorusuna bakar — elementin **tıklanabilir** veya **görünür** olduğunu garanti etmez. Ayrıca implicit ve explicit wait'i aynı anda, farklı sürelerle karıştırmak (örn. implicit 10 sn + explicit 20 sn) Selenium dokümantasyonunda açıkça önerilmeyen, tutarsız bekleme sürelerine yol açan bir pratiktir. Modern pratikte **explicit wait tercih edilir**, implicit wait genelde sıfırda bırakılır veya hiç kullanılmaz.

### Explicit Wait (Önerilen Yöntem)

`WebDriverWait` + `ExpectedConditions`, belirli bir koşul gerçekleşene kadar (ama bir üst zaman sınırına kadar) bekler — koşul ne kadar erken gerçekleşirse test o kadar erken devam eder.

```java
import org.openqa.selenium.support.ui.WebDriverWait;
import org.openqa.selenium.support.ui.ExpectedConditions;
import java.time.Duration;

WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(10));

// Element tiklanabilir olana kadar bekle, sonra tikla
WebElement loginButton = wait.until(
    ExpectedConditions.elementToBeClickable(By.id("login-button"))
);
loginButton.click();

// Sonuc elementi DOM'da gorunur olana kadar bekle
WebElement result = wait.until(
    ExpectedConditions.visibilityOfElementLocated(By.id("result"))
);
assertEquals("Hoş geldin, ozge.yilmaz", result.getText());

// Belirli bir metnin elementte belirmesini bekle
wait.until(ExpectedConditions.textToBePresentInElementLocated(
    By.id("status"), "Tamamlandı"
));
```

Yaygın `ExpectedConditions`:

| Koşul | Ne Bekler |
|---|---|
| `elementToBeClickable(by)` | Element görünür ve etkileşime açık olana kadar. |
| `visibilityOfElementLocated(by)` | Element DOM'da ve ekranda görünür olana kadar. |
| `presenceOfElementLocated(by)` | Element DOM'a eklenene kadar (görünür olması şart değil). |
| `invisibilityOfElementLocated(by)` | Element kaybolana/görünmez olana kadar (örn. loading spinner). |
| `textToBePresentInElementLocated(by, text)` | Belirli metin elementte belirene kadar. |

> İpucu: Bir "loading spinner" içeren sayfalarda, spinner kaybolana kadar beklemek (`invisibilityOfElementLocated`) ve ardından asıl elementi aramak, yarış durumlarını (race condition) büyük ölçüde önler.

> Dikkat: Explicit wait süresi dolduğunda (`TimeoutException`) testin neden zaman aşımına uğradığını anlamak için timeout süresini çok kısa tutmayın (1-2 saniye gibi) — yavaş bir ağ veya sunucu altında gerçek bir geçerli senaryoyu flaky gösterebilir. Tipik değer 5-15 saniye arasıdır, ortamınıza göre ayarlanır.

## Örnek Uçtan Uca Senaryo: Login Formu

```java
import org.junit.jupiter.api.*;
import org.openqa.selenium.*;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.openqa.selenium.support.ui.ExpectedConditions;
import java.time.Duration;
import static org.junit.jupiter.api.Assertions.*;

class LoginE2ETest {

    private WebDriver driver;
    private WebDriverWait wait;

    @BeforeEach
    void setUp() {
        driver = new ChromeDriver();
        wait = new WebDriverWait(driver, Duration.ofSeconds(10));
        driver.get("https://shop.example.com/login");
    }

    @Test
    void gecerliKullaniciGirisYapabilmeli() {
        // Arrange: form alanlarini bul ve doldur
        WebElement usernameField = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.id("username"))
        );
        usernameField.sendKeys("ozge.yilmaz");
        driver.findElement(By.id("password")).sendKeys("GucluSifre123!");

        // Act: giris butonuna tikla
        driver.findElement(By.id("login-button")).click();

        // Assert: yonlendirilen sayfada hosgeldin mesajini bekle ve dogrula
        WebElement welcomeMsg = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.cssSelector("[data-testid='welcome-message']"))
        );
        assertTrue(welcomeMsg.getText().contains("ozge.yilmaz"));
        assertEquals("https://shop.example.com/dashboard", driver.getCurrentUrl());
    }

    @Test
    void hatallSifreUyariGostermeli() {
        driver.findElement(By.id("username")).sendKeys("ozge.yilmaz");
        driver.findElement(By.id("password")).sendKeys("yanlissifre");
        driver.findElement(By.id("login-button")).click();

        WebElement errorMsg = wait.until(
            ExpectedConditions.visibilityOfElementLocated(By.cssSelector(".error-banner"))
        );
        assertEquals("Kullanıcı adı veya şifre hatalı.", errorMsg.getText());
    }

    @AfterEach
    void tearDown() {
        if (driver != null) {
            driver.quit();
        }
    }
}
```

> Dikkat: İki testin (`gecerliKullaniciGirisYapabilmeli`, `hatallSifreUyariGostermeli`) her biri kendi `driver` örneğini `@BeforeEach`'te taze oluşturuyor ve `@AfterEach`'te kapatıyor. Testler arasında aynı `driver` nesnesini veya aynı tarayıcı oturumunu (örn. login olmuş state'i) paylaşmak, bir testin başarısızlığının diğerini de etkilemesine (cascading failure) ve testlerin çalıştırılma sırasına bağımlı hale gelmesine yol açar.

## Özet

- WebDriver, test kodu ile tarayıcı arasında bir protokol köprüsüdür: komutlar driver'a, driver'dan gerçek tarayıcıya iletilir.
- Element bulmada öncelik sırası: `id` > `cssSelector`/`name` > kısa attribute tabanlı `xpath`; uzun yapısal XPath'ler en kırılgan seçenektir.
- `click()`, `sendKeys()`, `getText()` temel etkileşimlerdir; `getText()` sadece görünür metni döner.
- `Thread.sleep()` kullanmayın — ya gereksiz yavaşlık ya da garanti vermeyen bekleme yaratır; her zaman `WebDriverWait` + `ExpectedConditions` ile explicit wait kullanın.
- Implicit wait sadece DOM'da varlığı kontrol eder, görünürlük/tıklanabilirlik garantisi vermez; modern pratikte explicit wait tercih edilir ve ikisi birlikte karıştırılmamalıdır.
- `data-testid` gibi test'e özel attribute'lar, selector'ları tasarım/metin değişikliklerinden bağımsız ve kararlı hale getirir.
- Her test kendi driver örneğini kurup kapatmalı; testler arası state/tarayıcı oturumu paylaşımından kaçınılmalı.

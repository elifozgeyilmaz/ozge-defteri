# Test Otomasyonunda İyi Pratikler: Page Object Model ve CI/CD

Bir test paketi büyüdükçe, dağınık selector'lar ve kopyalanmış adımlar bakımı imkansız hale getirir. Bu not, test kodunu sürdürülebilir tutan temel pratikleri kapsar: Page Object Model, veri yönetimi, flaky test mücadelesi, CI/CD entegrasyonu, raporlama ve kod review bakış açısı.

```mermaid
mindmap
  root((Iyi Pratikler))
    Page Object Model
      Neden gerekli
      Sayfa sinifi
      Test sinifi kullanimi
    Test Verisi Yonetimi
      Hardcoded veri sorunu
      Data driven yaklasim
    Flaky Testlerle Bas Etme
      Bekleme stratejisi
      Test izolasyonu
      Retry mekanizmasi
    CI CD Entegrasyonu
      Her pushta calisma
      Pipeline mantigi
    Raporlama
      Allure Extent Reports
    Kod Review
      Test de prod kodu gibi
```

## Page Object Model (POM)

### Neden Gerekli?

Selector'ları test metodlarının içine doğrudan yazmak, aynı elementin selector'ını 10 farklı testte tekrar etmek anlamına gelir. Sayfa tasarımı değiştiğinde (örn. bir butonun `id`'si değişirse), bu 10 testin hepsini tek tek düzeltmeniz gerekir.

POM, her sayfayı (veya sayfa parçasını) bir sınıf olarak modelleyip, o sayfadaki elementleri ve eylemleri bu sınıfın içine kapatır. Testler artık selector bilmez, sadece sayfa sınıfının metodlarını çağırır.

### Sayfa Sınıfı Örneği

```java
import org.openqa.selenium.*;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.openqa.selenium.support.ui.ExpectedConditions;
import java.time.Duration;

public class LoginPage {
    private final WebDriver driver;
    private final WebDriverWait wait;

    private final By usernameField = By.id("username");
    private final By passwordField = By.id("password");
    private final By loginButton = By.id("login-button");
    private final By errorBanner = By.cssSelector(".error-banner");

    public LoginPage(WebDriver driver) {
        this.driver = driver;
        this.wait = new WebDriverWait(driver, Duration.ofSeconds(10));
    }

    public void open() {
        driver.get("https://shop.example.com/login");
    }

    public LoginPage enterUsername(String username) {
        wait.until(ExpectedConditions.visibilityOfElementLocated(usernameField))
            .sendKeys(username);
        return this;
    }

    public LoginPage enterPassword(String password) {
        driver.findElement(passwordField).sendKeys(password);
        return this;
    }

    public DashboardPage submit() {
        driver.findElement(loginButton).click();
        return new DashboardPage(driver);
    }

    public String getErrorMessage() {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(errorBanner)).getText();
    }
}
```

```java
public class DashboardPage {
    private final WebDriverWait wait;
    private final By welcomeMessage = By.cssSelector("[data-testid='welcome-message']");

    public DashboardPage(WebDriver driver) {
        this.wait = new WebDriverWait(driver, Duration.ofSeconds(10));
    }

    public String getWelcomeText() {
        return wait.until(ExpectedConditions.visibilityOfElementLocated(welcomeMessage)).getText();
    }
}
```

### Test Sınıfının Sayfa Sınıflarını Kullanması

```java
class LoginPomTest {
    private WebDriver driver;
    private LoginPage loginPage;

    @BeforeEach
    void setUp() {
        driver = new ChromeDriver();
        loginPage = new LoginPage(driver);
        loginPage.open();
    }

    @Test
    void gecerliKullaniciGirisYapabilmeli() {
        DashboardPage dashboard = loginPage
            .enterUsername("ozge.yilmaz")
            .enterPassword("GucluSifre123!")
            .submit();

        assertTrue(dashboard.getWelcomeText().contains("ozge.yilmaz"));
    }

    @Test
    void hatallSifreUyariGostermeli() {
        loginPage.enterUsername("ozge.yilmaz").enterPassword("yanlissifre").submit();
        assertEquals("Kullanıcı adı veya şifre hatalı.", loginPage.getErrorMessage());
    }

    @AfterEach
    void tearDown() {
        driver.quit();
    }
}
```

Artık login sayfasının HTML yapısı değişirse, sadece `LoginPage` sınıfı güncellenir — tüm testler değişmeden çalışmaya devam eder.

> İpucu: Sayfa sınıfındaki metodların akıcı (fluent) `return this` / `return yeniSayfa` deseni kullanması, testleri okunabilir bir zincir haline getirir (`enterUsername(...).enterPassword(...).submit()`), ve bir eylemin hangi sayfaya geçtiğini tip güvenli şekilde belirtir.

> Dikkat: Sayfa sınıfı içine assertion koymak yaygın bir hata — `LoginPage.assertErrorShown()` gibi bir metod, test mantığını sayfa modelinin içine gömer ve sayfa sınıfını yeniden kullanılamaz hale getirir. Sayfa sınıfları sadece **etkileşim ve veri okuma** sağlamalı, doğrulama (assertion) test sınıfında kalmalı.

## Test Verisi Yönetimi

Test verilerini (kullanıcı adı, şifre, ürün ID'si) doğrudan test metoduna hardcode etmek, veri değiştiğinde (örn. test ortamındaki kullanıcı silindiğinde) tüm testlerin kırılmasına yol açar.

**Hardcoded (kaçınılması gereken):** `loginPage.enterUsername("ozge.yilmaz").enterPassword("GucluSifre123!");`

**Data-driven / fixture yaklaşımı:**
```java
public class TestUsers {
    public static final User VALID_USER = new User("ozge.yilmaz", "GucluSifre123!");
    public static final User LOCKED_USER = new User("locked.account", "AnySifre1!");
}

@Test
void gecerliKullaniciGirisYapabilmeli() {
    DashboardPage dashboard = loginPage
        .enterUsername(TestUsers.VALID_USER.getUsername())
        .enterPassword(TestUsers.VALID_USER.getPassword())
        .submit();

    assertTrue(dashboard.getWelcomeText().contains(TestUsers.VALID_USER.getUsername()));
}
```

Daha gelişmiş projelerde bu veriler bir JSON/YAML dosyasından, bir veritabanı fixture'ından veya test başlarken API ile oluşturulan (ve test sonunda temizlenen) gerçek verilerden okunur.

> İpucu: Test verisini merkezi bir yerde tanımlamak, ortam değiştiğinde (dev → staging) sadece tek bir dosyayı güncellemenizi sağlar; testlerin kendisine dokunmanız gerekmez.

## Flaky Testlerle Baş Etme

Flaky test, kodda bir değişiklik olmadan bazen geçen bazen başarısız olan testtir. Üç temel kaynağı vardır:

1. **Yanlış bekleme stratejisi:** `Thread.sleep()` veya yetersiz explicit wait — bir önceki nottaki `WebDriverWait` + `ExpectedConditions` yaklaşımı bunun çözümüdür.
2. **Test izolasyonu eksikliği:** Bir testin bıraktığı veri/state'in (örn. veritabanındaki bir kayıt, tarayıcı çerezi) başka bir testi etkilemesi.

```java
// KOTU: static alan tum testler arasinda paylasilir
class CartTest {
    static ShoppingCart sharedCart = new ShoppingCart(); // PAYLASILAN STATE

    @Test
    void test1_urunEklenebilmeli() {
        sharedCart.addItem(new Item("kitap", 50.0));
        assertEquals(1, sharedCart.getItemCount());
    }

    @Test
    void test2_bosSepetinToplamiSifirOlmali() {
        assertEquals(0.0, sharedCart.getTotal()); // test1 once calisirsa BASARISIZ olur!
    }
}

// IYI: her test @BeforeEach ile kendi taze nesnesini kurar
class CartTestIzole {
    private ShoppingCart cart;

    @BeforeEach
    void setUp() {
        cart = new ShoppingCart();
    }

    @Test
    void urunEklenebilmeli() {
        cart.addItem(new Item("kitap", 50.0));
        assertEquals(1, cart.getItemCount());
    }
}
```

3. **Dış sistemlere bağımlılık:** Testin gerçek bir üçüncü parti servise (ödeme sağlayıcı, e-posta servisi) bağımlı olması; bu servisler yavaşladığında veya hata verdiğinde testiniz de flaky hale gelir — bu bağımlılıkları test ortamında mocklamak/stub'lamak gerekir.

**Retry mekanizması** (son çare, kök sebep çözümünün yerine geçmez):

```java
@Test
@org.junit.jupiter.api.extension.ExtendWith(RetryExtension.class) // ornek bir retry extension
void agSartlarinaBagliOlabilenTest() {
    // ...
}
```

> Dikkat: Retry mekanizması (bir test başarısız olursa otomatik 2-3 kez tekrar deneme), flaky testin **belirtisini** gizler, **kök sebebini** çözmez. Her başarısız testi otomatik retry ile "geçir"meye alışmak, gerçek bir regresyonu da sessizce retry'ın arkasına gizleyebilir. Retry'ı sadece gerçekten kontrol dışı, ara sıra oluşan ağ gecikmeleri gibi durumlar için, sınırlı sayıda (örn. max 1 retry) ve loglanarak kullanın.

> İpucu: Flaky bir testi fark ettiğinizde hemen silmeyin veya sessizce retry'a sarmayın — önce kök sebebi teşhis edin (bekleme mi, izolasyon mu, dış bağımlılık mı). CI'da "bu test %5 ihtimalle kırılıyor" demek, ekibin gerçek regresyonlara güvenini zamanla tamamen yok eder.

## CI/CD Pipeline Entegrasyonu

Testlerin değer üretmesi için her kod değişikliğinde **otomatik** çalışması gerekir. GitHub Actions ile kavramsal bir örnek:

```yaml
name: test-automation
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  run-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          java-version: '21'

      - name: Unit testleri calistir
        run: mvn test -Dtest=**/*UnitTest
      - name: Integration testleri calistir
        run: mvn test -Dtest=**/*IntegrationTest
      - name: E2E testleri calistir (headless tarayici ile)
        run: mvn test -Dtest=**/*E2ETest

      - name: Test raporunu yayinla
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: test-raporu
          path: target/surefire-reports
```

Mantık: her `push` veya `pull request` bu pipeline'ı tetikler; testler hız sırasına göre (unit → integration → E2E) çalışır, böylece hızlı başarısızlıklar (unit) pahalı E2E testlerinden önce yakalanır. `if: always()` sayesinde testler başarısız olsa bile rapor adımı çalışır.

> Dikkat: Tüm test katmanlarını tek bir adımda, hepsini aynı anda çalıştırmak, bir unit test hatasının farkına varmak için 20 dakikalık E2E koşumunun bitmesini beklemenize yol açar. Katmanları ayrı adımlara bölüp hızlıdan yavaşa sıralamak, geri bildirim döngüsünü (feedback loop) kısaltır.

> İpucu: Pull request'lerde testleri "zorunlu kontrol" (required check) olarak işaretlemek, testi geçmeyen kodun `main` branch'ine merge edilmesini GitHub/GitLab seviyesinde engeller — bu, "testler var ama kimse çalıştırmadan merge etti" senaryosunu ortadan kaldırır.

## Raporlama

CI logundaki ham çıktıyı okumak yerine, test sonuçlarını görsel ve paylaşılabilir bir rapora dönüştürmek gerekir.

- **Allure Report:** Testleri adım adım (step), ekran görüntüleriyle, geçmiş koşumlarla karşılaştırmalı olarak gösterir. JUnit ile entegrasyonu bir Maven/Gradle eklentisi ve test koduna eklenen `@Step` anotasyonlarıyla sağlanır.
- **Extent Reports:** HTML tabanlı, görsel ağırlıklı raporlar üretir; CI sonunda tek bir `report.html` dosyası olarak paylaşılabilir.

```java
import io.qameta.allure.Step;

public class LoginPage {
    @Step("Kullanici adi gir: {username}")
    public LoginPage enterUsername(String username) {
        driver.findElement(usernameField).sendKeys(username);
        return this;
    }
}
```

Bu şekilde Allure raporunda, test başarısız olduğunda tam olarak hangi adımda (`"Kullanici adi gir: ozge.yilmaz"`) durduğu görülür — ham bir stack trace'ten çok daha hızlı teşhis sağlar.

> İpucu: E2E test başarısızlıklarında otomatik ekran görüntüsü (screenshot) almak (`@AfterEach` içinde, test başarısızsa) ve bunu rapora eklemek, "CI'da neden kırıldı?" sorusunu yerelde tekrar çalıştırmadan cevaplamanızı sağlar.

## Kod Review Açısından Otomasyon Testleri

Test kodu, prod koduyla aynı titizlikte review edilmelidir — çünkü test kodu da bakım gerektirir ve kötü yazılmış bir test, yanlış güven verir veya ekibi yavaşlatır.

Review'da dikkat edilmesi gerekenler:
- **Test gerçekten doğruluyor mu, yoksa sadece "geçiyor" mu?** Assertion'sız veya anlamsız assertion'lı (`assertTrue(true)`) testler değersizdir.
- **Test izole mi?** Başka bir testin veya çalıştırılma sırasının sonucunu etkiliyor mu?
- **Selector'lar kırılgan mı?** Uzun XPath'ler, metne bağımlı selector'lar işaret edilmeli.
- **Bekleme stratejisi doğru mu?** `Thread.sleep()` görürseniz review'da reddedin.
- **İsimlendirme açık mı?** Test ismi, hata aldığınızda ne test ettiğini anlatıyor mu?
- **Gereksiz tekrar var mı?** Aynı mantık birden fazla testte kopyalanmışsa, bir yardımcı metoda/fixture'a çıkarılmalı.

> Dikkat: "Test kodu production kodu kadar önemli değil, hızlı yazılsın geçsin" tutumu, zamanla bakımı imkansız, yavaş, flaky bir test paketine dönüşür — ve ekip güven kaybedip testleri yok sayarak çalışmaya başlar. Bu noktaya gelmiş bir test paketi, hiç otomasyon olmamasından daha kötü bir durumdur çünkü yanlış güvenlik hissi verir.

## Özet

- Page Object Model, selector'ları sayfa sınıflarında merkezileştirir; UI değiştiğinde sadece o sınıf güncellenir, testler değişmez. Assertion'lar sayfa sınıfında değil, test sınıfında kalmalı.
- Test verisini hardcode etmek yerine merkezi fixture/test-data sınıflarında veya dış kaynaklarda (JSON/YAML, API) yönetin.
- Flaky testlerin üç ana kaynağı: yanlış bekleme stratejisi, test izolasyonu eksikliği, dış sistem bağımlılığı; retry mekanizması bir bant-aid'dir, kök sebebi çözmez.
- CI/CD'de testleri hızdan yavaşa (unit → integration → E2E) sıralı adımlara bölmek, hızlı geri bildirim sağlar; testleri "required check" yapmak testsiz merge'i engeller.
- Allure/Extent Reports gibi araçlar, ham CI loglarını adım adım, görsel, teşhis edilebilir raporlara çevirir.
- Test kodu, prod kodu kadar ciddiyetle review edilmeli: anlamsız assertion, kırılgan selector, `Thread.sleep()`, kod tekrarı ve test izolasyonu review checklist'inin standart kalemleridir.

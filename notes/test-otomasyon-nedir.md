# Test Otomasyonu Nedir? Manuel Teste Göre Farkları ve Test Piramidi

Test otomasyonu, bir yazılımın beklenen davranışını kod yazarak doğrulama ve bu doğrulamayı tekrar tekrar, insan müdahalesi olmadan çalıştırma disiplinidir. Bu not, alanın haritasını çıkarır: terimler, araçlar, katmanlar ve tipik iş akışı.

```mermaid
mindmap
  root((Test Otomasyonu Nedir))
    Manuel vs Otomasyon
      Ne zaman otomasyon mantikli
      ROI mantigi
    Test Piramidi
      Unit
      Integration
      E2E
    Temel Terimler
      Test case ve suite
      Assertion
      Fixture
      Mock Stub Spy
      Flaky test
    Arac Ekosistemi
      Unit test frameworkleri
      UI otomasyonu
      API test
      CI araclari
    Yasam Dongusu
      Yazma
      CI da calistirma
      Raporlama
```

## Manuel Test vs Otomasyon

Manuel test, bir insanın uygulamayı adım adım kullanıp sonucu gözle kontrol etmesidir. Otomasyon ise bu adımları ve doğrulamaları kod olarak yazıp bir makineye çalıştırmaktır. İkisi birbirinin yerine geçmez, farklı problemler çözer.

**Manuel testin güçlü olduğu yerler:**
- Keşifsel test (exploratory testing): "Bu özellik normal kullanıcı davranışı dışında ne yapar?" sorusunu sormak.
- Kullanılabilirlik (UX) değerlendirmesi — bir akışın "doğru" çalışması ile "iyi hissettirmesi" farklı şeylerdir.
- Çok nadir çalışan, bir kerelik doğrulamalar (otomasyon yazmanın maliyeti faydadan fazla olduğunda).

**Otomasyonun güçlü olduğu yerler:**
- Regresyon testi: Her değişiklikte "eski özellikler bozulmadı mı?" sorusunu binlerce kez, dakikalar içinde sormak.
- Tekrarlanabilirlik: Aynı senaryo, aynı adımlarla, insan hatası olmadan.
- Hız ve ölçek: CI pipeline'ında saniyeler/dakikalar içinde yüzlerce senaryo.

### ROI Mantığı: Ne Zaman Otomasyon Yazılır?

Bir testi otomatikleştirmenin maliyeti var: yazma zamanı, bakım zamanı, altyapı (CI, test ortamı). Bu maliyet, testin **kaç kez çalıştırılacağına** ve **manuel çalıştırmanın maliyetine** karşı tartılır.

> İpucu: Basit formül — eğer bir senaryoyu projenin ömrü boyunca 1-2 kereden fazla manuel çalıştıracaksanız ve senaryo kararlıysa (sık değişmiyorsa), otomasyon genelde kârlıdır. Çok sık değişen, henüz oturmamış bir özelliği otomatikleştirmek, testi her sprint'te yeniden yazmak anlamına gelebilir — bu durumda önce özelliğin stabilize olmasını beklemek daha mantıklı olabilir.

> Dikkat: "Her şeyi otomatikleştirelim" tuzağı — çok nadir çalışan, karmaşık ve kırılgan bir admin panelini uçtan uca otomatikleştirmek, bakım maliyeti yüzünden ekibi yavaşlatabilir. Otomasyon bir amaç değil, bir araçtır; her senaryo için ROI'yi düşünmek gerekir.

## Test Piramidi

Test piramidi, testleri üç katmana ayırıp her katmana ne kadar yatırım yapılması gerektiğini gösteren bir modeldir. Piramit şekli bilinçli bir tercih: tabanda çok, tepede az test. Katmanlar: Unit (çok sayıda, milisaniyeler, izole), Integration (orta sayıda, saniyeler, gerçek bağımlılıklar) ve E2E (az sayıda, dakikalar, tüm sistem).

### Unit Test (Taban)

Tek bir sınıfı veya fonksiyonu, dış bağımlılıklardan (veritabanı, ağ, dosya sistemi) izole ederek test eder. Mock/stub kullanılır.

```java
class PriceCalculatorTest {
    @Test
    void indirimOraniDogruUygulanmali() {
        PriceCalculator calculator = new PriceCalculator();
        double result = calculator.applyDiscount(100.0, 0.20);
        assertEquals(80.0, result, 0.001);
    }
}
```

- **Hız:** Milisaniyeler. Binlerce unit test birkaç saniyede koşar.
- **Güvenilirlik:** Çok yüksek — dış bağımlılık olmadığı için flaky olma ihtimali düşüktür.
- **Maliyet:** Düşük yazım/bakım maliyeti, ama tek başına "sistem gerçekten çalışıyor mu" sorusuna cevap vermez.

### Integration Test (Orta)

Birden fazla bileşenin birlikte doğru çalıştığını doğrular: servis + gerçek veritabanı, servis + mesaj kuyruğu, iki mikroservisin API üzerinden konuşması.

```java
@SpringBootTest
class OrderRepositoryIntegrationTest {
    @Autowired
    private OrderRepository repository;

    @Test
    void siparisVeritabaninaKaydedilmeli() {
        Order order = new Order("ORD-1", 150.0);
        repository.save(order);

        Optional<Order> found = repository.findById("ORD-1");
        assertTrue(found.isPresent());
        assertEquals(150.0, found.get().getTotal());
    }
}
```

- **Hız:** Saniyeler — gerçek bir veritabanı/konteyner ayağa kalkabilir (örn. Testcontainers).
- **Güvenilirlik:** Ortanca — ağ, zamanlama gibi gerçek dünya etkenleri devreye girer.
- **Kapsam:** Bileşenler arası sözleşmeyi (contract) doğrular; unit testin göremediği entegrasyon hatalarını yakalar.

### E2E (Uçtan Uca) Test (Tepe)

Gerçek kullanıcı akışını, gerçek (veya gerçeğe çok yakın) bir sistem üzerinde, genellikle UI üzerinden baştan sona test eder.

```java
@Test
void kullaniciGirisYapipSepeteUrunEkleyebilmeli() {
    driver.get("https://shop.example.com/login");
    driver.findElement(By.id("username")).sendKeys("ozge");
    driver.findElement(By.id("password")).sendKeys("secret123");
    driver.findElement(By.id("login-button")).click();

    driver.findElement(By.cssSelector(".product-card[data-id='42'] .add-to-cart")).click();
    String cartCount = driver.findElement(By.id("cart-count")).getText();
    assertEquals("1", cartCount);
}
```

- **Hız:** Dakikalar — tarayıcı açılır, sayfalar yüklenir, ağ gecikmeleri gerçektir.
- **Güvenilirlik:** En düşük — en çok dış etkene bağımlı katman, flaky testlerin çoğu burada çıkar.
- **Değer:** Kullanıcının gerçekte gördüğü davranışı doğrular; hiçbir alt katman bunu garanti edemez.

> Dikkat: Piramidi ters çevirmek (çok E2E, az unit) yaygın bir hata. "Ice cream cone" anti-pattern'i denir — yavaş, flaky, bakımı pahalı bir test paketiyle sonuçlanır. Her hatayı E2E ile yakalamaya çalışmak yerine, hatayı en alt katmanda (unit) yakalayabiliyorsanız orada yakalayın.

## Yaygın Terimler

| Terim | Anlamı |
|---|---|
| **Test case** | Tek bir senaryoyu doğrulayan, belirli girdi/beklenen çıktıya sahip test birimi. |
| **Test suite** | Birlikte çalıştırılan test case'lerin grubu (örn. "LoginTests" sınıfı). |
| **Assertion** | Beklenen sonuç ile gerçek sonucu karşılaştıran doğrulama ifadesi (`assertEquals`, `assertTrue`). |
| **Fixture** | Testin çalışması için gereken hazırlık durumu (örn. veritabanında belirli bir kullanıcı kaydı). |
| **Mock** | Gerçek bir bağımlılığın yerine geçen, davranışı önceden programlanmış sahte nesne; çağrıldığını doğrulamak için kullanılır. |
| **Stub** | Mock'a benzer ama sadece önceden tanımlı cevap döner, çağrı doğrulaması yapılmaz. |
| **Spy** | Gerçek nesneyi sarmalayıp gerçek davranışı korurken hangi metodun çağrıldığını izleyen nesne. |
| **Flaky test** | Kod değişmediği halde bazen geçen, bazen başarısız olan test — genelde zamanlama, bekleme veya paylaşılan state sorunlarından kaynaklanır. |

> İpucu: Mock/stub/spy ayrımını ezberlemek yerine şu soruyla düşünün: "Bu sahte nesneden bir şey mi döndürmesini istiyorum (stub), yoksa doğru çağrıldığını mı doğrulamak istiyorum (mock/verify)?" JUnit ile mocking'in detaylı örnekleri ayrı bir notta işlenir.

## Araç Ekosistemi (Kısa Harita)

- **Unit test framework'leri:** JUnit 5 (Java/Kotlin ekosisteminde standart), TestNG (alternatif, paralel çalıştırma desteği güçlü).
- **Mocking:** Mockito — sahte nesneler oluşturup davranışlarını programlamak için.
- **UI/Tarayıcı otomasyonu:** Selenium WebDriver (endüstri standardı, çoklu dil desteği), Playwright (daha modern, otomatik bekleme mantığı dahili).
- **API test:** REST Assured (Java'da HTTP API'leri test etmek için fluent syntax), Postman/Newman (daha hafif, scriptable).
- **CI/CD araçları:** Jenkins, GitHub Actions, GitLab CI — testlerin her kod değişikliğinde otomatik çalıştırılmasını sağlar.
- **Raporlama:** Allure, Extent Reports — çalışan testlerin sonucunu okunabilir, paylaşılabilir raporlara dönüştürür.
- **Build/dependency yönetimi:** Maven veya Gradle — testleri derler, bağımlılıkları (JUnit, Selenium vb.) yönetir, `mvn test` / `gradle test` ile çalıştırır.

## Tipik Yaşam Döngüsü

1. **Yazma:** Geliştirici veya QA mühendisi, bir gereksinimi test senaryosuna çevirir, kodu yazar, yerelde (local) çalıştırıp doğrular.
2. **Versiyon kontrolüne gönderme:** Test kodu, uygulama koduyla birlikte aynı repoda (genellikle `src/test` altında) commit edilir.
3. **CI'da çalıştırma:** Her push/pull request'te CI sistemi (örn. GitHub Actions) testleri otomatik tetikler; genellikle unit → integration → E2E sırasıyla, hızlıdan yavaşa.
4. **Raporlama:** Sonuçlar (geçti/kaldı, kapsama, süre) bir rapor aracına (Allure vb.) işlenir; başarısızlık durumunda ekip bildirim alır (Slack, e-posta).
5. **Bakım:** Uygulama değiştikçe testler güncellenir; flaky veya artık geçersiz testler düzeltilir ya da silinir. Bu adım sürekli tekrarlanır — otomasyon "bir kere yaz, unut" değildir.

> Dikkat: Testleri yazıp CI'a bağlamadan "otomasyonumuz var" demek yanıltıcıdır. Gerçek değer, testlerin **her değişiklikte otomatik ve güvenilir şekilde** çalışmasından gelir. Elle tetiklenen, unutulan testler zamanla değersizleşir.

## Özet

- Manuel test keşif ve UX için, otomasyon regresyon ve tekrarlanabilirlik için güçlüdür; ikisi birbirini tamamlar.
- Bir senaryoyu otomatikleştirmeye değip değmeyeceğine, çalıştırılma sıklığı ve kararlılığına bakarak karar verin (ROI mantığı).
- Test piramidi: çok unit (hızlı, izole), orta miktarda integration (bileşenler arası), az E2E (yavaş ama gerçek kullanıcı akışını doğrular).
- Piramidi ters çevirmek (çok E2E, az unit) bakımı pahalı, flaky bir test paketine yol açar.
- Temel terimler: test case/suite, assertion, fixture, mock/stub/spy, flaky test — bu alanın ortak dili.
- Araç ekosistemi katmanlara göre ayrışır: JUnit/TestNG (unit), Selenium/Playwright (UI), REST Assured (API), Jenkins/GitHub Actions (CI), Allure/Extent (raporlama).
- Otomasyon bir defalık iş değil, sürekli bakım gerektiren bir yaşam döngüsüdür: yaz → CI'da çalıştır → raporla → bakımını yap.

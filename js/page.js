// Not ve blog sayfası: adresteki ?file=... dosyasını indirir,
// Markdown'dan HTML'e çevirir ve sayfaya koyar.

async function loadPage() {
  // URLSearchParams adresin ? işaretinden sonraki kısmını okumayı kolaylaştırır.
  const params = new URLSearchParams(window.location.search);
  const file = params.get("file");
  const box = document.getElementById("content");

  // Basit bir güvenlik kontrolü: sadece notes/ ve blog/ klasöründeki .md dosyaları.
  if (!file || !/^(notes|blog)\/[\w\-]+\.md$/.test(file)) {
    box.textContent = "Böyle bir sayfa bulunamadı.";
    return;
  }

  const response = await fetch(file);
  if (!response.ok) {
    box.textContent = "Dosya bulunamadı: " + file;
    return;
  }

  const markdown = await response.text();
  // marked.parse, page.html'de CDN'den yüklediğimiz kütüphaneden geliyor.
  box.innerHTML = marked.parse(markdown);

  // Sekme başlığını yazının ilk başlığı yap.
  const firstHeading = box.querySelector("h1");
  if (firstHeading) document.title = firstHeading.textContent;

  renderMindmaps(box);
}

// ```mermaid kod bloklarını mindmap/diyagram olarak çizer.
// marked bunları <pre><code class="language-mermaid"> olarak yazıyor,
// mermaid.js de bir diyagramı <div class="mermaid"> içindeki metinden bekliyor.
function renderMindmaps(box) {
  const blocks = box.querySelectorAll("code.language-mermaid");
  if (blocks.length === 0) return;

  blocks.forEach((code) => {
    const div = document.createElement("div");
    div.className = "mermaid";
    div.textContent = code.textContent;
    code.closest("pre").replaceWith(div);
  });

  mermaid.initialize({ startOnLoad: false });
  mermaid.run({ nodes: box.querySelectorAll(".mermaid") });
}

loadPage();

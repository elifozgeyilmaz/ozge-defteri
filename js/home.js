// Ana sayfa: content.json dosyasını okur ve üç listeyi doldurur.
// Yeni bir not/quiz/yazı eklediğinde sadece content.json'a bir satır eklemen yeterli.

async function loadHome() {
  // fetch: tarayıcının bir dosyayı internetten (burada kendi sitemizden) indirme yolu.
  const response = await fetch("content.json");
  const content = await response.json();

  // Notlar ve blog yazıları aynı sayfada (page.html) gösteriliyor.
  fillList("notes-list", content.notes, (item) => "page.html?file=" + item.file);
  fillList("blog-list", content.blog, (item) => "page.html?file=" + item.file);
  // Quizler kendi sayfalarında (quiz.html) çalışıyor.
  fillList("quizzes-list", content.quizzes, (item) => "quiz.html?file=" + item.file);
}

// Bir <ul> listesini verilen öğelerle doldurur.
// makeLink: her öğe için hangi adrese gidileceğini söyleyen küçük bir fonksiyon.
function fillList(listId, items, makeLink) {
  const list = document.getElementById(listId);

  if (!items || items.length === 0) {
    list.innerHTML = "<li class='empty'>Henüz bir şey yok.</li>";
    return;
  }

  for (const item of items) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = makeLink(item);
    a.textContent = item.title;
    li.appendChild(a);

    // Tarih varsa başlığın yanına küçük yazıyla ekle.
    if (item.date) {
      const date = document.createElement("span");
      date.className = "date";
      date.textContent = item.date;
      li.appendChild(date);
    }

    list.appendChild(li);
  }
}

loadHome();

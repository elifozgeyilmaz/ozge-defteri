// Ana sayfa: content.json dosyasını okur, her kategori için bir menü linki
// ve bir bölüm (başlık + liste) oluşturur.
// Yeni bir kategori eklemek için content.json'daki "categories" listesine
// { "name": ..., "slug": ..., "items": [] } eklemen yeterli.

async function loadHome() {
  const response = await fetch("content.json");
  const content = await response.json();

  const nav = document.getElementById("category-nav");
  const categories = document.getElementById("categories");

  for (const category of content.categories) {
    const navLink = document.createElement("a");
    navLink.href = "#" + category.slug;
    navLink.textContent = category.name;
    nav.appendChild(navLink);

    const section = document.createElement("section");
    section.id = category.slug;

    const heading = document.createElement("h2");
    heading.textContent = category.name;
    section.appendChild(heading);

    const groups = new Map();
    for (const item of category.items || []) {
      const name = item.group || "";
      if (!groups.has(name)) groups.set(name, []);
      groups.get(name).push(item);
    }
    if (!groups.size) groups.set("", []);
    for (const [name, items] of groups) {
      if (name) {
        const subheading = document.createElement("h3");
        subheading.textContent = name;
        section.appendChild(subheading);
      }
      const list = document.createElement("ul");
      list.className = "list";
      fillList(list, items);
      section.appendChild(list);
    }

    categories.appendChild(section);
  }
}

// Bir <ul> listesini verilen öğelerle doldurur.
// Etkileşimli dersler kendi HTML sayfasında, diğer içerikler ortak okuyucuda açılır.
function fillList(list, items) {
  if (!items || items.length === 0) {
    list.innerHTML = "<li class='empty'>Henüz bir şey yok.</li>";
    return;
  }

  for (const item of items) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    const target = item.type === "quiz" ? "quiz.html?file=" : "page.html?file=";
    a.href = item.type === "lesson" && /^lessons\/[\w-]+\.html$/.test(item.file)
      ? item.file
      : target + item.file;
    a.textContent = item.title;
    li.appendChild(a);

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

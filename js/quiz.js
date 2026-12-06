// Quiz sayfası: adresteki ?file=... JSON dosyasını okur,
// soruları ekrana çizer, "kontrol et"e basınca puanı hesaplar.

let quiz = null; // indirilen quiz verisi burada tutulur

async function loadQuiz() {
  const params = new URLSearchParams(window.location.search);
  const file = params.get("file");

  if (!file || !/^quizzes\/[\w\-]+\.json$/.test(file)) {
    document.getElementById("quiz-title").textContent = "Quiz bulunamadı.";
    return;
  }

  const response = await fetch(file);
  quiz = await response.json();

  document.getElementById("quiz-title").textContent = quiz.title;
  document.title = quiz.title;
  renderQuestions();
}

// Her soru için bir kutu, her şık için bir radio butonu oluşturur.
function renderQuestions() {
  const form = document.getElementById("quiz-form");
  form.innerHTML = "";

  quiz.questions.forEach((q, qIndex) => {
    const box = document.createElement("fieldset");
    box.className = "question";
    box.id = "q" + qIndex;

    const legend = document.createElement("legend");
    legend.textContent = (qIndex + 1) + ". " + q.question;
    box.appendChild(legend);

    q.options.forEach((option, oIndex) => {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "q" + qIndex; // aynı sorunun şıkları aynı name'i paylaşır
      input.value = oIndex;
      label.appendChild(input);
      label.append(" " + option);
      box.appendChild(label);
    });

    // Açıklama kutusu: kontrol edilene kadar gizli.
    const explanation = document.createElement("p");
    explanation.className = "explanation hidden";
    box.appendChild(explanation);

    form.appendChild(box);
  });

  document.getElementById("score").textContent = "";
}

// Seçilen cevapları doğru cevaplarla karşılaştırır.
function checkAnswers() {
  let correctCount = 0;

  quiz.questions.forEach((q, qIndex) => {
    const box = document.getElementById("q" + qIndex);
    const selected = box.querySelector("input:checked");
    const explanation = box.querySelector(".explanation");

    box.classList.remove("correct", "wrong");

    if (selected && Number(selected.value) === q.answer) {
      correctCount++;
      box.classList.add("correct");
      explanation.textContent = "Doğru! " + (q.explanation || "");
    } else {
      box.classList.add("wrong");
      explanation.textContent =
        "Doğru cevap: " + q.options[q.answer] + ". " + (q.explanation || "");
    }
    explanation.classList.remove("hidden");
  });

  const total = quiz.questions.length;
  document.getElementById("score").textContent =
    "Puan: " + correctCount + " / " + total +
    " (%" + Math.round((correctCount / total) * 100) + ")";
}

document.getElementById("check-btn").addEventListener("click", checkAnswers);
document.getElementById("reset-btn").addEventListener("click", renderQuestions);

loadQuiz();

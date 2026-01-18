/* ============================
   QUIZ ENGINE – FINAL STABLE
============================ */

const params = new URLSearchParams(location.search);
const quizKey = params.get("quiz");

let questions = [];
let current = 0;

/* TIMER */
let timer = null;
let time = 0;
const MAX_TIME = 25;
let quizPaused = false;

/* CHATGPT TAB */
let gptTab = null;

/* DOM */
const qEl = document.getElementById("question");
const optEl = document.getElementById("options");
const progressEl = document.getElementById("progress");
const skipBtn = document.getElementById("skipBtn");
const nextBtn = document.getElementById("nextBtn");
const solutionBtn = document.getElementById("solutionBtn");
const timerCircle = document.getElementById("timerCircle");
const timeText = document.getElementById("timeText");

/* ============================
   LOAD QUESTIONS
============================ */
fetch("data/questions.json")
  .then(r => r.json())
  .then(d => {

    if (quizKey === "dbms") {
      questions = [
        ...(d.cs_dbms_t1 || []),
        ...(d.cs_dbms_t2 || [])
      ];
    }

    if (quizKey === "random") {
      for (let i = 1; i <= 15; i++) {
        const k = `FLT_${String(i).padStart(2, "0")}`;
        if (d[k]) questions.push(...d[k]);
      }
    }

    questions = questions.sort(() => Math.random() - 0.5);

    if (!questions.length) {
      qEl.innerText = "❌ No questions found";
      return;
    }

    loadQuestion();
  });

/* ============================
   LOAD QUESTION
============================ */
function loadQuestion() {
  stopTimer();
  time = 0;

  const q = questions[current];
  progressEl.innerText = `Q${current + 1} / ${questions.length}`;
  qEl.innerText = `Q${current + 1}. ${q.q}`;

  optEl.innerHTML = "";
  nextBtn.classList.add("hidden");
  solutionBtn.classList.add("hidden");

  q.options.forEach((o, i) => {
    const btn = document.createElement("button");
    btn.className = "quiz-option";
    btn.innerText = o;
    btn.onclick = () => handleAnswer(i);
    optEl.appendChild(btn);
  });

  startTimer();
}

/* ============================
   ANSWER HANDLER
============================ */
function handleAnswer(selected) {
  stopTimer();

  const q = questions[current];
  const buttons = document.querySelectorAll(".quiz-option");

  buttons.forEach((b, i) => {
    b.disabled = true;
    if (i === q.answer) b.classList.add("correct");
    if (i === selected && selected !== q.answer) b.classList.add("wrong");
  });

  nextBtn.classList.remove("hidden");
  solutionBtn.classList.remove("hidden");

  solutionBtn.onclick = () => openGPT(q);
}

/* ============================
   NEXT / SKIP
============================ */
nextBtn.onclick = nextQuestion;
skipBtn.onclick = nextQuestion;

function nextQuestion() {
  stopTimer();
  current++;

  if (current < questions.length) {
    loadQuestion();
  } else {
    qEl.innerText = "🎉 Quiz Completed!";
    optEl.innerHTML = "";
  }
}

/* ============================
   TIMER (FIXED)
============================ */
function startTimer() {
  stopTimer();                 // 🔥 MOST IMPORTANT FIX
  if (quizPaused) return;

  updateTimer();

  timer = setInterval(() => {
    if (quizPaused) return;

    time++;
    updateTimer();

    if (time >= MAX_TIME) {
      nextQuestion();
    }
  }, 1000);
}

function stopTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function updateTimer() {
  timeText.innerText = time;
  const dash = 226 - (226 * time) / MAX_TIME;
  timerCircle.style.strokeDashoffset = dash;
}

/* ============================
   TAB VISIBILITY CONTROL
============================ */
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    quizPaused = true;
    stopTimer();
  } else {
    quizPaused = false;
    startTimer();
  }
});

/* ============================
   CHATGPT – SAME TAB, SAME CHAT
============================ */
function openGPT(q) {

  quizPaused = true;
  stopTimer();

  const prompt = `
Please explain the following MCQ clearly:

Question:
${q.q}

Options:
A. ${q.options[0]}
B. ${q.options[1]}
C. ${q.options[2]}
D. ${q.options[3]}
E. ${q.options[4]}

Correct Answer: ${q.options[q.answer]}

Requirements:
1. Explain why the correct option is correct
2. Explain why other options are incorrect
3. Explain the complete related Computer Science topic
4. Strictly follow BPSC TRE-4 CS / Bihar STET Paper-2 syllabus
5. Language: Hinglish
6. Level: PGT / TRE / EMRS / DSSSB CS

Include:
• Exam points
• Common traps
`;

  const url =
    "https://chat.openai.com/?prompt=" +
    encodeURIComponent(prompt);

  if (!gptTab || gptTab.closed) {
    gptTab = window.open(url, "_blank");
  } else {
    gptTab.location.href = url;   // 🔥 SAME TAB REUSED
    gptTab.focus();
  }
}

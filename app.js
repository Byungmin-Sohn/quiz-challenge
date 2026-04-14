const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const TOTAL_TIME = 15;
const CIRCUMFERENCE = 2 * Math.PI * 26; // timer circle
const RESULT_CIRCUMFERENCE = 2 * Math.PI * 52; // result circle

let currentQuestion = 0;
let score = 0;
let correctCount = 0;
let timer = null;
let timeLeft = TOTAL_TIME;
let answered = false;
let responseTimes = [];
let questionStartTime = 0;
let results = []; // track each answer
let shuffledQuestions = [];

// ===== Screen Management =====
function showScreen(id) {
  $$('.screen').forEach((s) => s.classList.remove('active'));
  $(`#${id}`).classList.add('active');
}

// ===== Shuffle =====
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ===== Start =====
function startQuiz() {
  currentQuestion = 0;
  score = 0;
  correctCount = 0;
  responseTimes = [];
  results = [];
  shuffledQuestions = shuffle(quizData);
  showScreen('quiz-screen');
  loadQuestion();
}

// ===== Load Question =====
function loadQuestion() {
  answered = false;
  timeLeft = TOTAL_TIME;
  questionStartTime = Date.now();

  const q = shuffledQuestions[currentQuestion];
  $('#question-count').textContent = `${currentQuestion + 1} / ${shuffledQuestions.length}`;
  $('#score-display').textContent = `Score: ${score}`;
  $('#progress-fill').style.width = `${((currentQuestion) / shuffledQuestions.length) * 100}%`;

  $('#question-text').textContent = q.question;

  // Reset timer visuals
  const circle = $('#timer-circle');
  const timerText = $('#timer-text');
  circle.classList.remove('warning');
  timerText.classList.remove('warning');
  circle.style.strokeDashoffset = '0';
  timerText.textContent = TOTAL_TIME;

  // Build options
  const labels = ['A', 'B', 'C', 'D'];
  const optionsEl = $('#options');
  optionsEl.innerHTML = '';

  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.innerHTML = `<span class="option-label">${labels[i]}</span><span>${opt}</span>`;
    btn.addEventListener('click', () => selectAnswer(i));
    optionsEl.appendChild(btn);
  });

  // Hide feedback
  const feedback = $('#feedback');
  feedback.classList.add('hidden');
  feedback.className = 'feedback hidden';

  startTimer();
}

// ===== Timer =====
function startTimer() {
  clearInterval(timer);
  const circle = $('#timer-circle');
  const timerText = $('#timer-text');

  timer = setInterval(() => {
    timeLeft--;
    timerText.textContent = timeLeft;

    const offset = ((TOTAL_TIME - timeLeft) / TOTAL_TIME) * CIRCUMFERENCE;
    circle.style.strokeDashoffset = offset;

    if (timeLeft <= 5) {
      circle.classList.add('warning');
      timerText.classList.add('warning');
    }

    if (timeLeft <= 0) {
      clearInterval(timer);
      handleTimeout();
    }
  }, 1000);
}

// ===== Timeout =====
function handleTimeout() {
  if (answered) return;
  answered = true;

  const q = shuffledQuestions[currentQuestion];
  const buttons = $$('.option-btn');

  buttons.forEach((btn, i) => {
    btn.classList.add('disabled');
    if (i === q.answer) btn.classList.add('correct');
  });

  results.push({
    question: q.question,
    yourAnswer: '(시간 초과)',
    correctAnswer: q.options[q.answer],
    isCorrect: false,
    explanation: q.explanation,
  });

  showFeedback('timeout', `시간 초과! 정답: ${q.options[q.answer]}`);
  scheduleNext();
}

// ===== Select Answer =====
function selectAnswer(index) {
  if (answered) return;
  answered = true;
  clearInterval(timer);

  const elapsed = (Date.now() - questionStartTime) / 1000;
  responseTimes.push(elapsed);

  const q = shuffledQuestions[currentQuestion];
  const buttons = $$('.option-btn');
  const isCorrect = index === q.answer;

  buttons.forEach((btn, i) => {
    btn.classList.add('disabled');
    if (i === q.answer) btn.classList.add('correct');
    if (i === index && !isCorrect) btn.classList.add('wrong');
  });

  if (isCorrect) {
    const timeBonus = Math.round((timeLeft / TOTAL_TIME) * 5);
    const points = 5 + timeBonus;
    score += points;
    correctCount++;
    showFeedback('correct', `정답! +${points}점`);
  } else {
    showFeedback('wrong', `오답! 정답: ${q.options[q.answer]}`);
    $('.question-area').classList.add('shake');
    setTimeout(() => $('.question-area').classList.remove('shake'), 400);
  }

  results.push({
    question: q.question,
    yourAnswer: q.options[index],
    correctAnswer: q.options[q.answer],
    isCorrect,
    explanation: q.explanation,
  });

  scheduleNext();
}

// ===== Feedback =====
function showFeedback(type, message) {
  const feedback = $('#feedback');
  feedback.classList.remove('hidden', 'correct-feedback', 'wrong-feedback', 'timeout-feedback');
  feedback.classList.add(`${type}-feedback`);
  $('#feedback-text').textContent = message;
}

// ===== Next Question =====
function scheduleNext() {
  setTimeout(() => {
    currentQuestion++;
    if (currentQuestion < shuffledQuestions.length) {
      loadQuestion();
    } else {
      showResults();
    }
  }, 1500);
}

// ===== Results =====
function showResults() {
  showScreen('result-screen');

  const wrongCount = shuffledQuestions.length - correctCount;
  const avgTime = responseTimes.length
    ? (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(1)
    : '-';

  // Title based on score
  const pct = score / 100;
  let title = '';
  if (pct >= 0.9) title = '퀴즈 마스터!';
  else if (pct >= 0.7) title = '대단해요!';
  else if (pct >= 0.5) title = '좋은 시도!';
  else title = '다음엔 더 잘할 수 있어요!';

  $('#result-title').textContent = title;
  $('#correct-count').textContent = `${correctCount}문제`;
  $('#wrong-count').textContent = `${wrongCount}문제`;
  $('#avg-time').textContent = `${avgTime}s`;
  $('#result-score').textContent = score;

  // Animate ring
  const ring = $('#result-ring');
  ring.style.strokeDashoffset = RESULT_CIRCUMFERENCE;
  requestAnimationFrame(() => {
    const target = RESULT_CIRCUMFERENCE - (score / 100) * RESULT_CIRCUMFERENCE;
    ring.style.strokeDashoffset = target;
  });

  // Progress bar final
  $('#progress-fill').style.width = '100%';
}

// ===== Review =====
function showReview() {
  showScreen('review-screen');
  const list = $('#review-list');
  list.innerHTML = '';

  const wrongResults = results.filter((r) => !r.isCorrect);

  if (wrongResults.length === 0) {
    list.innerHTML = '<p style="text-align:center;color:#a9a6c3;">모두 정답! 오답이 없습니다.</p>';
    return;
  }

  wrongResults.forEach((r, i) => {
    const card = document.createElement('div');
    card.className = 'review-card';
    card.innerHTML = `
      <div class="q-number">Question ${i + 1}</div>
      <div class="q-text">${r.question}</div>
      <div class="answer-row your-answer">내 답: ${r.yourAnswer}</div>
      <div class="answer-row correct-answer">정답: ${r.correctAnswer}</div>
      <div class="explanation">${r.explanation}</div>
    `;
    list.appendChild(card);
  });
}

// ===== Event Listeners =====
$('#start-btn').addEventListener('click', startQuiz);
$('#retry-btn').addEventListener('click', startQuiz);
$('#review-btn').addEventListener('click', showReview);
$('#back-btn').addEventListener('click', () => showScreen('result-screen'));

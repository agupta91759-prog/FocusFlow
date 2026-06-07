// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Quiz Page
// AI-generated quizzes with adaptive difficulty, scoring, XP
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { generateQuiz } from '../api.js';
import { awardXP, checkBadges, XP_VALUES } from '../services/GamificationService.js';
import { showToast, triggerConfetti } from '../components/Confetti.js';

let quizQuestions = [];
let currentQ = 0;
let score = 0;
let answered = false;
let quizActive = false;

export default async function QuizPage(container) {
  // Check for quiz from Notes page
  const tempQuiz = sessionStorage.getItem('focusflow_temp_quiz');
  if (tempQuiz) {
    try {
      const data = JSON.parse(tempQuiz);
      quizQuestions = data.questions;
      sessionStorage.removeItem('focusflow_temp_quiz');
      currentQ = 0;
      score = 0;
      quizActive = true;
    } catch {}
  }

  container.innerHTML = `
    <div class="page">
      <div class="page-header" id="quiz-header">
        <h1 class="page-title"><i data-lucide="brain"></i> Quiz Generator</h1>
        <p class="page-subtitle">Test your knowledge with AI-generated quizzes</p>
      </div>

      <div id="quiz-setup" ${quizActive ? 'style="display:none;"' : ''}>
        <div class="card-glass" style="max-width: 640px; margin: 0 auto;">
          <h2 class="font-display font-bold mb-4" style="font-size: var(--text-xl);">✨ Generate a Quiz</h2>
          <div class="input-group mb-4">
            <label class="input-label">Paste your study material</label>
            <textarea class="input textarea" id="quiz-text" placeholder="Paste notes, textbook content, or any study material here..." rows="8"></textarea>
          </div>
          <div class="flex gap-4 mb-6">
            <div class="input-group flex-1">
              <label class="input-label">Questions</label>
              <select class="select" id="quiz-count">
                <option value="3">3 questions</option>
                <option value="5" selected>5 questions</option>
                <option value="8">8 questions</option>
                <option value="10">10 questions</option>
              </select>
            </div>
            <div class="input-group flex-1">
              <label class="input-label">Difficulty</label>
              <select class="select" id="quiz-difficulty">
                <option value="easy">🟢 Easy</option>
                <option value="medium" selected>🟡 Medium</option>
                <option value="hard">🔴 Hard</option>
              </select>
            </div>
          </div>
          <button class="btn btn-primary btn-lg" id="generate-quiz-btn" style="width: 100%;">
            <i data-lucide="sparkles" style="width:18px;height:18px;"></i> Generate Quiz
          </button>

          ${renderQuizHistory()}
        </div>
      </div>

      <div id="quiz-active" ${quizActive ? '' : 'style="display:none;"'}>
        <div class="flex items-center justify-between mb-6">
          <button class="btn btn-ghost btn-sm" id="quit-quiz"><i data-lucide="x" style="width:14px;height:14px;"></i> Quit</button>
          <div class="flex items-center gap-3">
            <span class="text-muted" style="font-size:var(--text-sm);" id="q-progress">1 / 5</span>
            <div class="progress-bar" style="width: 200px;">
              <div class="progress-fill" id="q-progress-bar" style="width: 20%;"></div>
            </div>
            <span class="badge badge-success" id="q-score">Score: 0</span>
          </div>
        </div>
        <div id="question-container" style="max-width: 700px; margin: 0 auto;"></div>
      </div>

      <div id="quiz-results" style="display: none;"></div>
    </div>
  `;

  if (quizActive && quizQuestions.length > 0) {
    renderQuestion();
  }
  setupQuizEvents(container);
}

function renderQuestion() {
  const qContainer = document.getElementById('question-container');
  if (!qContainer || currentQ >= quizQuestions.length) { showResults(); return; }

  const q = quizQuestions[currentQ];
  answered = false;

  const progressEl = document.getElementById('q-progress');
  const barEl = document.getElementById('q-progress-bar');
  if (progressEl) progressEl.textContent = `${currentQ + 1} / ${quizQuestions.length}`;
  if (barEl) barEl.style.width = `${((currentQ + 1) / quizQuestions.length) * 100}%`;

  if (q.type === 'mcq') {
    qContainer.innerHTML = `
      <div class="quiz-question-card animate-fadeInUp">
        <div class="quiz-question-number">Question ${currentQ + 1} of ${quizQuestions.length}</div>
        <div class="quiz-question-text">${escapeHtml(q.question)}</div>
        <div class="quiz-options">
          ${q.options.map((opt, i) => `
            <div class="quiz-option" data-index="${i}">
              <span class="quiz-option-letter">${String.fromCharCode(65 + i)}</span>
              <span>${escapeHtml(opt)}</span>
            </div>
          `).join('')}
        </div>
        <div id="explanation" class="mt-4" style="display:none;"></div>
      </div>
    `;

    qContainer.querySelectorAll('.quiz-option').forEach(opt => {
      opt.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const selected = parseInt(opt.dataset.index);
        const correct = q.correct;

        opt.classList.add(selected === correct ? 'correct' : 'wrong');
        if (selected !== correct) {
          qContainer.querySelector(`[data-index="${correct}"]`).classList.add('correct');
        } else {
          score++;
          document.getElementById('q-score').textContent = `Score: ${score}`;
        }

        const expEl = document.getElementById('explanation');
        if (expEl && q.explanation) {
          expEl.style.display = 'block';
          expEl.innerHTML = `
            <div class="card" style="background: var(--bg-elevated); padding: var(--space-4);">
              <div class="font-semibold mb-1" style="font-size: var(--text-sm); color: var(--accent);">💡 Explanation</div>
              <p style="font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.6;">${escapeHtml(q.explanation)}</p>
            </div>
          `;
        }

        setTimeout(() => { currentQ++; renderQuestion(); }, 2000);
      });
    });

  } else if (q.type === 'truefalse') {
    qContainer.innerHTML = `
      <div class="quiz-question-card animate-fadeInUp">
        <div class="quiz-question-number">Question ${currentQ + 1} of ${quizQuestions.length} • True or False</div>
        <div class="quiz-question-text">${escapeHtml(q.question)}</div>
        <div class="quiz-options">
          <div class="quiz-option" data-tf="true">
            <span class="quiz-option-letter">✓</span>
            <span>True</span>
          </div>
          <div class="quiz-option" data-tf="false">
            <span class="quiz-option-letter">✗</span>
            <span>False</span>
          </div>
        </div>
        <div id="explanation" class="mt-4" style="display:none;"></div>
      </div>
    `;

    qContainer.querySelectorAll('.quiz-option').forEach(opt => {
      opt.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const selected = opt.dataset.tf === 'true';
        const correct = q.correct === true || q.correct === 'true';

        opt.classList.add(selected === correct ? 'correct' : 'wrong');
        if (selected !== correct) {
          qContainer.querySelector(`[data-tf="${correct}"]`).classList.add('correct');
        } else {
          score++;
          document.getElementById('q-score').textContent = `Score: ${score}`;
        }

        const expEl = document.getElementById('explanation');
        if (expEl && q.explanation) {
          expEl.style.display = 'block';
          expEl.innerHTML = `
            <div class="card" style="background: var(--bg-elevated); padding: var(--space-4);">
              <div class="font-semibold mb-1" style="font-size: var(--text-sm); color: var(--accent);">💡 Explanation</div>
              <p style="font-size: var(--text-sm); color: var(--text-secondary); line-height: 1.6;">${escapeHtml(q.explanation)}</p>
            </div>
          `;
        }

        setTimeout(() => { currentQ++; renderQuestion(); }, 2000);
      });
    });

  } else if (q.type === 'fillin') {
    qContainer.innerHTML = `
      <div class="quiz-question-card animate-fadeInUp">
        <div class="quiz-question-number">Question ${currentQ + 1} of ${quizQuestions.length} • Fill in the Blank</div>
        <div class="quiz-question-text">${escapeHtml(q.question)}</div>
        <div class="flex gap-3 mt-4">
          <input class="input flex-1" id="fillin-answer" placeholder="Type your answer..." />
          <button class="btn btn-primary" id="fillin-submit">Submit</button>
        </div>
        <div id="explanation" class="mt-4" style="display:none;"></div>
      </div>
    `;

    const submit = qContainer.querySelector('#fillin-submit');
    const input = qContainer.querySelector('#fillin-answer');

    const checkAnswer = () => {
      if (answered) return;
      answered = true;
      const userAnswer = input.value.trim().toLowerCase();
      const correctAnswer = (q.correct || '').toLowerCase();
      const isCorrect = userAnswer === correctAnswer || correctAnswer.includes(userAnswer) || userAnswer.includes(correctAnswer);

      input.style.borderColor = isCorrect ? 'var(--success)' : 'var(--danger)';
      input.style.background = isCorrect ? 'var(--success-glow)' : 'var(--danger-glow)';

      if (isCorrect) {
        score++;
        document.getElementById('q-score').textContent = `Score: ${score}`;
      }

      const expEl = document.getElementById('explanation');
      if (expEl) {
        expEl.style.display = 'block';
        expEl.innerHTML = `
          <div class="card" style="background: var(--bg-elevated); padding: var(--space-4);">
            <div class="font-semibold mb-1" style="font-size: var(--text-sm); color: ${isCorrect ? 'var(--success)' : 'var(--danger)'};">${isCorrect ? '✅ Correct!' : '❌ Incorrect'}</div>
            <p style="font-size: var(--text-sm); color: var(--text-secondary);">Answer: <strong>${escapeHtml(q.correct)}</strong></p>
            ${q.explanation ? `<p style="font-size: var(--text-sm); color: var(--text-secondary); margin-top: var(--space-2);">${escapeHtml(q.explanation)}</p>` : ''}
          </div>
        `;
      }

      setTimeout(() => { currentQ++; renderQuestion(); }, 2500);
    };

    submit.addEventListener('click', checkAnswer);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') checkAnswer(); });
  }
}

function showResults() {
  const total = quizQuestions.length;
  const percent = Math.round((score / total) * 100);
  const isPerfect = score === total;
  const xpEarned = isPerfect ? XP_VALUES.quizPerfect : XP_VALUES.quizComplete;
  const grade = percent >= 90 ? 'A+' : percent >= 80 ? 'A' : percent >= 70 ? 'B' : percent >= 60 ? 'C' : percent >= 50 ? 'D' : 'F';
  const gradeColor = percent >= 70 ? 'var(--success)' : percent >= 50 ? 'var(--warning)' : 'var(--danger)';

  // Save to history
  updateState(s => {
    s.quizHistory.push({
      date: new Date().toISOString(),
      score,
      total,
      percent,
    });
  });

  document.getElementById('quiz-active').style.display = 'none';
  const resultsEl = document.getElementById('quiz-results');
  resultsEl.style.display = 'block';
  resultsEl.innerHTML = `
    <div class="flex-col items-center justify-center animate-fadeInUp" style="display:flex;min-height:60vh;text-align:center;">
      <div style="font-size: 5rem; margin-bottom: var(--space-4);" class="animate-bounce">${isPerfect ? '🏆' : percent >= 70 ? '🎉' : '📚'}</div>
      <h2 class="font-display font-bold" style="font-size: var(--text-3xl);">Quiz Complete!</h2>
      
      <div style="font-size: 4rem; font-weight: 800; font-family: var(--font-display); color: ${gradeColor}; margin: var(--space-4) 0;" class="animate-scaleIn">
        ${grade}
      </div>
      
      <p class="text-secondary" style="font-size: var(--text-lg);">
        You scored <strong style="color: var(--text-primary);">${score}/${total}</strong> (${percent}%)
      </p>
      
      <div class="badge badge-xp mt-4" style="font-size: var(--text-lg); padding: var(--space-2) var(--space-5);">
        +${xpEarned} XP
      </div>
      
      ${isPerfect ? '<p class="text-accent mt-3 font-semibold">🌟 Perfect Score! Amazing!</p>' : ''}
      
      <div class="flex gap-3 mt-8">
        <button class="btn btn-ghost" id="results-back">Back to Setup</button>
        <button class="btn btn-primary" id="results-retry">Try Again</button>
      </div>
    </div>
  `;

  awardXP(xpEarned, 'quiz');
  if (isPerfect) triggerConfetti();
  checkBadges();

  resultsEl.querySelector('#results-back').addEventListener('click', () => {
    quizActive = false;
    resultsEl.style.display = 'none';
    document.getElementById('quiz-setup').style.display = 'block';
  });

  resultsEl.querySelector('#results-retry').addEventListener('click', () => {
    currentQ = 0;
    score = 0;
    resultsEl.style.display = 'none';
    document.getElementById('quiz-active').style.display = 'block';
    document.getElementById('q-score').textContent = 'Score: 0';
    renderQuestion();
  });
}

function renderQuizHistory() {
  const state = getState();
  if (state.quizHistory.length === 0) return '';

  const recent = state.quizHistory.slice(-5).reverse();
  return `
    <div class="divider mt-6 mb-4"></div>
    <h3 class="font-display font-semibold mb-3" style="font-size: var(--text-base);">Recent Quizzes</h3>
    <div class="flex flex-col gap-2">
      ${recent.map(q => `
        <div class="flex items-center justify-between card" style="padding: var(--space-3); background: var(--bg-elevated);">
          <span class="text-muted" style="font-size: var(--text-xs);">${new Date(q.date).toLocaleDateString()}</span>
          <span style="font-size: var(--text-sm);">${q.score}/${q.total}</span>
          <span class="badge ${q.percent >= 70 ? 'badge-success' : q.percent >= 50 ? 'badge-warning' : 'badge-danger'}">${q.percent}%</span>
        </div>
      `).join('')}
    </div>
  `;
}

function setupQuizEvents(container) {
  // Generate quiz
  container.querySelector('#generate-quiz-btn')?.addEventListener('click', async () => {
    const text = container.querySelector('#quiz-text').value.trim();
    if (!text || text.length < 30) { showToast('Paste more study material to generate a quiz', 'warning'); return; }

    const count = parseInt(container.querySelector('#quiz-count').value);
    const difficulty = container.querySelector('#quiz-difficulty').value;
    const btn = container.querySelector('#generate-quiz-btn');

    btn.disabled = true;
    btn.innerHTML = '<span class="animate-spin" style="display:inline-block;">🧠</span> Generating quiz...';

    try {
      const { questions } = await generateQuiz(text, count, difficulty);
      quizQuestions = questions;
      currentQ = 0;
      score = 0;
      quizActive = true;

      document.getElementById('quiz-setup').style.display = 'none';
      document.getElementById('quiz-active').style.display = 'block';
      document.getElementById('q-score').textContent = 'Score: 0';
      renderQuestion();
    } catch (err) {
      showToast('Quiz generation failed: ' + err.message, 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="sparkles" style="width:18px;height:18px;"></i> Generate Quiz';
    if (window.lucide) window.lucide.createIcons();
  });

  // Quit quiz
  container.querySelector('#quit-quiz')?.addEventListener('click', () => {
    quizActive = false;
    document.getElementById('quiz-active').style.display = 'none';
    document.getElementById('quiz-setup').style.display = 'block';
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}

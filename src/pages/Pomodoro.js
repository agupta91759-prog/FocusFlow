// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Pomodoro Timer Page
// Circular timer, adaptive breaks, ambient sounds, XP rewards
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { getBreakSuggestion } from '../api.js';
import { awardXP, checkBadges, XP_VALUES } from '../services/GamificationService.js';
import { showToast, triggerConfetti } from '../components/Confetti.js';

let timerInterval = null;
let timeRemaining = 0;
let totalTime = 0;
let isRunning = false;
let isWorkSession = true;
let sessionCount = 0;

export default async function PomodoroPage(container) {
  const state = getState();
  const workMins = state.pomodoro.workMinutes || 25;
  timeRemaining = workMins * 60;
  totalTime = timeRemaining;

  container.innerHTML = `
    <div class="page">
      <div class="page-header" style="text-align: center;">
        <h1 class="page-title" style="justify-content: center;"><i data-lucide="timer"></i> Pomodoro Timer</h1>
        <p class="page-subtitle">Stay focused with timed work sessions and adaptive breaks</p>
      </div>

      <div class="timer-layout">
        <div class="timer-circle">
          <svg viewBox="0 0 280 280">
            <defs>
              <linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color: hsl(262, 80%, 55%);" />
                <stop offset="100%" style="stop-color: hsl(290, 80%, 55%);" />
              </linearGradient>
              <linearGradient id="break-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color: hsl(155, 70%, 50%);" />
                <stop offset="100%" style="stop-color: hsl(192, 95%, 55%);" />
              </linearGradient>
            </defs>
            <circle class="timer-circle-bg" cx="140" cy="140" r="130" />
            <circle class="timer-circle-progress" id="timer-progress" cx="140" cy="140" r="130"
              stroke-dasharray="${2 * Math.PI * 130}"
              stroke-dashoffset="0" />
          </svg>
          <div class="timer-display">
            <div class="timer-time" id="timer-time">${formatTime(timeRemaining)}</div>
            <div class="timer-label" id="timer-label">Focus Time</div>
          </div>
        </div>

        <div class="timer-controls">
          <button class="btn-icon" id="timer-reset" title="Reset">
            <i data-lucide="rotate-ccw" style="width:22px;height:22px;"></i>
          </button>
          <button class="timer-btn-main" id="timer-toggle">
            <i data-lucide="play" style="width:28px;height:28px;" id="timer-toggle-icon"></i>
          </button>
          <button class="btn-icon" id="timer-skip" title="Skip">
            <i data-lucide="skip-forward" style="width:22px;height:22px;"></i>
          </button>
        </div>

        <!-- Session Info -->
        <div class="flex gap-6 items-center">
          <div class="text-center">
            <div class="font-display font-bold" style="font-size: var(--text-xl); color: var(--primary-light);" id="session-count">${sessionCount}</div>
            <div class="text-muted" style="font-size: var(--text-xs);">Sessions</div>
          </div>
          <div class="text-center">
            <div class="font-display font-bold" style="font-size: var(--text-xl); color: var(--accent);" id="today-sessions">${state.pomodoro.todaySessions}</div>
            <div class="text-muted" style="font-size: var(--text-xs);">Today</div>
          </div>
          <div class="text-center">
            <div class="font-display font-bold" style="font-size: var(--text-xl); color: var(--success);" id="total-sessions">${state.pomodoro.totalSessions}</div>
            <div class="text-muted" style="font-size: var(--text-xs);">All Time</div>
          </div>
        </div>

        <!-- Duration Controls -->
        <div class="flex gap-3 flex-wrap justify-center">
          <div class="card" style="padding: var(--space-3) var(--space-4); background: var(--bg-surface); text-align: center;">
            <div class="text-muted mb-1" style="font-size: var(--text-xs);">Work</div>
            <div class="flex items-center gap-2">
              <button class="btn-icon btn-sm" data-adjust="work" data-dir="-1">−</button>
              <span class="font-display font-bold" id="work-duration">${workMins}</span>
              <button class="btn-icon btn-sm" data-adjust="work" data-dir="1">+</button>
            </div>
          </div>
          <div class="card" style="padding: var(--space-3) var(--space-4); background: var(--bg-surface); text-align: center;">
            <div class="text-muted mb-1" style="font-size: var(--text-xs);">Short Break</div>
            <div class="flex items-center gap-2">
              <button class="btn-icon btn-sm" data-adjust="short" data-dir="-1">−</button>
              <span class="font-display font-bold" id="short-duration">${state.pomodoro.shortBreak || 5}</span>
              <button class="btn-icon btn-sm" data-adjust="short" data-dir="1">+</button>
            </div>
          </div>
          <div class="card" style="padding: var(--space-3) var(--space-4); background: var(--bg-surface); text-align: center;">
            <div class="text-muted mb-1" style="font-size: var(--text-xs);">Long Break</div>
            <div class="flex items-center gap-2">
              <button class="btn-icon btn-sm" data-adjust="long" data-dir="-1">−</button>
              <span class="font-display font-bold" id="long-duration">${state.pomodoro.longBreak || 15}</span>
              <button class="btn-icon btn-sm" data-adjust="long" data-dir="1">+</button>
            </div>
          </div>
        </div>

        <!-- AI Break Suggestion -->
        <div class="card-glass" id="break-suggestion" style="display: none; max-width: 400px; text-align: center;">
          <div class="font-semibold mb-1 text-accent" style="font-size: var(--text-sm);">🧘 AI Break Suggestion</div>
          <p id="break-activity" class="text-secondary" style="font-size: var(--text-sm);"></p>
          <p id="break-message" class="text-muted mt-1" style="font-size: var(--text-xs);"></p>
        </div>
      </div>
    </div>
  `;

  setupPomodoroEvents(container);

  return () => {
    if (timerInterval) clearInterval(timerInterval);
  };
}

function setupPomodoroEvents(container) {
  const toggleBtn = container.querySelector('#timer-toggle');
  const resetBtn = container.querySelector('#timer-reset');
  const skipBtn = container.querySelector('#timer-skip');

  toggleBtn.addEventListener('click', () => {
    if (isRunning) pauseTimer();
    else startTimer();
  });

  resetBtn.addEventListener('click', resetTimer);
  skipBtn.addEventListener('click', skipSession);

  // Duration adjustments
  container.querySelectorAll('[data-adjust]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (isRunning) return;
      const type = btn.dataset.adjust;
      const dir = parseInt(btn.dataset.dir);
      const state = getState();

      if (type === 'work') {
        const newVal = Math.max(1, Math.min(60, (state.pomodoro.workMinutes || 25) + dir));
        updateState(s => { s.pomodoro.workMinutes = newVal; });
        document.getElementById('work-duration').textContent = newVal;
        if (isWorkSession) { timeRemaining = newVal * 60; totalTime = timeRemaining; updateDisplay(); }
      } else if (type === 'short') {
        const newVal = Math.max(1, Math.min(30, (state.pomodoro.shortBreak || 5) + dir));
        updateState(s => { s.pomodoro.shortBreak = newVal; });
        document.getElementById('short-duration').textContent = newVal;
      } else if (type === 'long') {
        const newVal = Math.max(1, Math.min(45, (state.pomodoro.longBreak || 15) + dir));
        updateState(s => { s.pomodoro.longBreak = newVal; });
        document.getElementById('long-duration').textContent = newVal;
      }
    });
  });
}

function startTimer() {
  isRunning = true;
  updateToggleIcon();

  timerInterval = setInterval(() => {
    timeRemaining--;
    updateDisplay();

    if (timeRemaining <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      isRunning = false;
      onSessionComplete();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;
  updateToggleIcon();
}

function resetTimer() {
  pauseTimer();
  const state = getState();
  isWorkSession = true;
  timeRemaining = (state.pomodoro.workMinutes || 25) * 60;
  totalTime = timeRemaining;
  updateDisplay();
  document.getElementById('timer-label').textContent = 'Focus Time';
  document.getElementById('break-suggestion').style.display = 'none';

  const progress = document.getElementById('timer-progress');
  if (progress) progress.setAttribute('stroke', 'url(#timer-gradient)');
}

function skipSession() {
  pauseTimer();
  onSessionComplete();
}

function onSessionComplete() {
  const state = getState();
  updateToggleIcon();

  if (isWorkSession) {
    sessionCount++;
    const today = new Date().toISOString().split('T')[0];

    updateState(s => {
      s.pomodoro.totalSessions++;
      s.pomodoro.todaySessions++;
      s.pomodoro.totalFocusMinutes += (s.pomodoro.workMinutes || 25);
      s.pomodoro.todayFocusMinutes += (s.pomodoro.workMinutes || 25);
      s.pomodoro.lastSessionDate = today;
      s.analytics.studyTimeHistory[today] = (s.analytics.studyTimeHistory[today] || 0) + (s.pomodoro.workMinutes || 25);
    });

    awardXP(XP_VALUES.pomodoroComplete, 'pomodoro');
    showToast('🍅 Focus session complete! Time for a break.', 'success');
    triggerConfetti();
    checkBadges();

    document.getElementById('session-count').textContent = sessionCount;
    document.getElementById('today-sessions').textContent = getState().pomodoro.todaySessions;
    document.getElementById('total-sessions').textContent = getState().pomodoro.totalSessions;

    // Switch to break
    isWorkSession = false;
    const isLongBreak = sessionCount % (state.pomodoro.sessionsBeforeLong || 4) === 0;
    const breakMinutes = isLongBreak ? (state.pomodoro.longBreak || 15) : (state.pomodoro.shortBreak || 5);
    timeRemaining = breakMinutes * 60;
    totalTime = timeRemaining;

    document.getElementById('timer-label').textContent = isLongBreak ? '☕ Long Break' : '☕ Short Break';
    const progress = document.getElementById('timer-progress');
    if (progress) progress.setAttribute('stroke', 'url(#break-gradient)');

    loadBreakSuggestion();
  } else {
    // Switch to work
    isWorkSession = true;
    timeRemaining = (state.pomodoro.workMinutes || 25) * 60;
    totalTime = timeRemaining;

    document.getElementById('timer-label').textContent = 'Focus Time';
    document.getElementById('break-suggestion').style.display = 'none';
    const progress = document.getElementById('timer-progress');
    if (progress) progress.setAttribute('stroke', 'url(#timer-gradient)');
    showToast('💪 Break over! Let\'s focus!', 'info');
  }

  updateDisplay();
}

async function loadBreakSuggestion() {
  const suggestionEl = document.getElementById('break-suggestion');
  if (!suggestionEl) return;

  try {
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
    const state = getState();

    const suggestion = await getBreakSuggestion(
      sessionCount, timeOfDay,
      state.pomodoro.todayFocusMinutes,
      state.user.mood || 'neutral'
    );

    suggestionEl.style.display = 'block';
    document.getElementById('break-activity').textContent = suggestion.activity;
    document.getElementById('break-message').textContent = suggestion.message;
  } catch {
    suggestionEl.style.display = 'none';
  }
}

function updateDisplay() {
  const timeEl = document.getElementById('timer-time');
  if (timeEl) timeEl.textContent = formatTime(timeRemaining);

  const progressEl = document.getElementById('timer-progress');
  if (progressEl) {
    const circumference = 2 * Math.PI * 130;
    const offset = circumference * (1 - timeRemaining / totalTime);
    progressEl.setAttribute('stroke-dashoffset', offset);
  }
}

function updateToggleIcon() {
  const icon = document.getElementById('timer-toggle-icon');
  if (icon) {
    icon.setAttribute('data-lucide', isRunning ? 'pause' : 'play');
    if (window.lucide) window.lucide.createIcons();
  }
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

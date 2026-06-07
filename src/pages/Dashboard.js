// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Dashboard Page
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { getDailyTheme, getMotivationalNudge } from '../api.js';
import { dailyCheckIn, getLevelTitle, getEarnedBadges, XP_VALUES } from '../services/GamificationService.js';
import { showToast } from '../components/Confetti.js';

export default async function DashboardPage(container) {
  const state = getState();
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
  
  const todayKey = new Date().toISOString().split('T')[0];
  const todayTasks = state.tasks.filter(t => t.status === 'done' && t.completedDate === todayKey).length;
  const pendingTasks = state.tasks.filter(t => t.status !== 'done').length;
  const earnedBadges = getEarnedBadges();
  
  container.innerHTML = `
    <div class="page">
      <div class="page-header">
        <h1 class="page-title">
          <span>${greeting}, ${state.user.name}</span>
          <span style="font-size: var(--text-xl)">👋</span>
        </h1>
        <p class="page-subtitle">${today} • Level ${state.user.level} ${getLevelTitle(state.user.level)}</p>
      </div>
      
      <!-- Daily Theme Card -->
      <div class="card-glass mb-6" id="daily-theme-card" style="background: var(--gradient-hero); border-color: hsla(262,60%,50%,0.2);">
        <div class="flex items-center gap-4">
          <div style="font-size: 2.5rem;" id="theme-emoji" class="animate-float">🎯</div>
          <div class="flex-1">
            <div class="badge badge-primary mb-2" id="theme-badge">Today's Focus</div>
            <h2 class="font-display font-bold" style="font-size: var(--text-xl);" id="theme-title">Loading today's theme...</h2>
            <p class="text-secondary mt-1" style="font-size: var(--text-sm);" id="theme-message">Getting your personalized focus theme...</p>
          </div>
          <div id="theme-tip" class="card" style="max-width: 250px; padding: var(--space-3); font-size: var(--text-xs); color: var(--text-secondary); display: none;">
            <span class="font-semibold text-accent">💡 Tip: </span>
            <span id="theme-tip-text"></span>
          </div>
        </div>
      </div>
      
      <!-- Stats Grid -->
      <div class="grid-dashboard mb-6">
        <!-- Streak Card -->
        <div class="card-gradient animate-fadeInUp stagger-1">
          <div class="card-header">
            <div class="card-title"><i data-lucide="flame" style="color: var(--warning);"></i> Streak</div>
            <span class="badge badge-warning">${state.streaks.best} best</span>
          </div>
          <div class="flex items-center gap-4">
            <div style="font-size: 3rem;" class="streak-flame">${state.streaks.current > 0 ? '🔥' : '💤'}</div>
            <div>
              <div class="font-display font-bold" style="font-size: var(--text-3xl); background: var(--gradient-warm); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
                ${state.streaks.current}
              </div>
              <div class="text-muted" style="font-size: var(--text-xs);">day${state.streaks.current !== 1 ? 's' : ''} in a row</div>
            </div>
          </div>
          <!-- Week heatmap -->
          <div class="flex gap-1 mt-4" id="streak-heatmap">
            ${renderWeekHeatmap(state)}
          </div>
        </div>
        
        <!-- Tasks Card -->
        <div class="card-gradient animate-fadeInUp stagger-2">
          <div class="card-header">
            <div class="card-title"><i data-lucide="check-square" style="color: var(--success);"></i> Tasks</div>
            <a href="#/tasks" class="btn btn-sm btn-ghost">View All</a>
          </div>
          <div class="flex items-center gap-6">
            <div class="text-center">
              <div class="font-display font-bold" style="font-size: var(--text-3xl); color: var(--success);">${todayTasks}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">Done Today</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size: var(--text-3xl); color: var(--warning);">${pendingTasks}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">Pending</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size: var(--text-3xl); color: var(--primary-light);">${state.tasks.length}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">Total</div>
            </div>
          </div>
        </div>
        
        <!-- Pomodoro Card -->
        <div class="card-gradient animate-fadeInUp stagger-3">
          <div class="card-header">
            <div class="card-title"><i data-lucide="timer" style="color: var(--danger);"></i> Focus Time</div>
            <a href="#/pomodoro" class="btn btn-sm btn-ghost">Start</a>
          </div>
          <div class="flex items-center gap-6">
            <div class="text-center">
              <div class="font-display font-bold" style="font-size: var(--text-3xl); color: var(--danger-light);">${state.pomodoro.todaySessions}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">Today</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size: var(--text-3xl); color: var(--accent);">${state.pomodoro.totalSessions}</div>
              <div class="text-muted" style="font-size: var(--text-xs);">All Time</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size: var(--text-3xl); color: var(--primary-light);">${Math.round(state.pomodoro.totalFocusMinutes / 60)}h</div>
              <div class="text-muted" style="font-size: var(--text-xs);">Total Hours</div>
            </div>
          </div>
        </div>
        
        <!-- Mood Check-in (span 2) -->
        <div class="card-gradient span-2 animate-fadeInUp stagger-4">
          <div class="card-header">
            <div class="card-title"><i data-lucide="heart" style="color: var(--danger);"></i> How are you feeling?</div>
            ${state.user.mood ? `<span class="badge badge-success">Logged ✓</span>` : ''}
          </div>
          <div class="flex gap-3 flex-wrap" id="mood-selector">
            ${renderMoodSelector(state)}
          </div>
        </div>
        
        <!-- AI Nudge -->
        <div class="card-gradient animate-fadeInUp stagger-5">
          <div class="card-header">
            <div class="card-title"><i data-lucide="sparkles" style="color: var(--accent);"></i> AI Insight</div>
          </div>
          <p id="ai-nudge" class="text-secondary" style="font-size: var(--text-sm); line-height: 1.7;">
            <span class="animate-shimmer" style="display: inline-block; width: 100%; height: 40px; border-radius: var(--radius-sm);"></span>
          </p>
          <button class="btn btn-sm btn-ghost mt-3" id="refresh-nudge">
            <i data-lucide="refresh-cw" style="width: 14px; height: 14px;"></i> New Insight
          </button>
        </div>
        
        <!-- Quick Actions (span full) -->
        <div class="card span-full animate-fadeInUp stagger-6" style="background: var(--bg-surface);">
          <div class="card-header">
            <div class="card-title"><i data-lucide="zap" style="color: var(--warning);"></i> Quick Actions</div>
          </div>
          <div class="flex gap-3 flex-wrap">
            <a href="#/tasks" class="btn btn-ghost"><i data-lucide="plus" style="width:16px;height:16px;"></i> New Task</a>
            <a href="#/notes" class="btn btn-ghost"><i data-lucide="file-text" style="width:16px;height:16px;"></i> New Note</a>
            <a href="#/pomodoro" class="btn btn-primary"><i data-lucide="timer" style="width:16px;height:16px;"></i> Start Pomodoro</a>
            <a href="#/flashcards" class="btn btn-ghost"><i data-lucide="layers" style="width:16px;height:16px;"></i> Study Flashcards</a>
            <a href="#/quiz" class="btn btn-ghost"><i data-lucide="brain" style="width:16px;height:16px;"></i> Take Quiz</a>
            <a href="#/mentor" class="btn btn-accent"><i data-lucide="bot" style="width:16px;height:16px;"></i> Chat with Mentor</a>
          </div>
        </div>
        
        <!-- Recent Badges -->
        ${earnedBadges.length > 0 ? `
        <div class="card span-full animate-fadeInUp" style="background: var(--bg-surface);">
          <div class="card-header">
            <div class="card-title"><i data-lucide="award" style="color: var(--warning);"></i> Achievements</div>
            <a href="#/avatar" class="btn btn-sm btn-ghost">View All</a>
          </div>
          <div class="flex gap-4 flex-wrap">
            ${earnedBadges.slice(-6).map(b => `
              <div class="flex items-center gap-2 card" style="padding: var(--space-3); background: var(--bg-elevated);">
                <span style="font-size: 1.5rem;">${b.emoji}</span>
                <div>
                  <div class="font-semibold" style="font-size: var(--text-sm);">${b.name}</div>
                  <div class="text-muted" style="font-size: var(--text-xs);">${b.desc}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>` : ''}
      </div>
    </div>
  `;
  
  // Daily check-in
  dailyCheckIn();
  
  // Load AI theme
  loadDailyTheme(state);
  
  // Load AI nudge
  loadNudge(state);
  
  // Mood selector handlers
  container.querySelectorAll('.mood-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const mood = btn.dataset.mood;
      updateState(s => {
        s.user.mood = mood;
        s.user.moodHistory.push({ mood, date: new Date().toISOString(), energy: null });
      });
      showToast(`Mood logged: ${btn.textContent.trim()}`, 'success');
      container.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
  
  // Refresh nudge
  const refreshBtn = container.querySelector('#refresh-nudge');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => loadNudge(state));
  }
}

async function loadDailyTheme(state) {
  try {
    const theme = await getDailyTheme({ level: state.user.level, streak: state.streaks.current });
    const emojiEl = document.getElementById('theme-emoji');
    const titleEl = document.getElementById('theme-title');
    const msgEl = document.getElementById('theme-message');
    const tipEl = document.getElementById('theme-tip');
    const tipText = document.getElementById('theme-tip-text');
    const badgeEl = document.getElementById('theme-badge');
    
    if (emojiEl) emojiEl.textContent = theme.emoji || '🎯';
    if (titleEl) titleEl.textContent = theme.theme || "Focus Day";
    if (msgEl) msgEl.textContent = theme.message || "Make today count!";
    if (badgeEl) badgeEl.textContent = "Today's Focus Theme";
    if (tipEl && theme.tip) {
      tipEl.style.display = 'block';
      tipText.textContent = theme.tip;
    }
  } catch (err) {
    const titleEl = document.getElementById('theme-title');
    const msgEl = document.getElementById('theme-message');
    if (titleEl) titleEl.textContent = '🎯 Focus Day';
    if (msgEl) msgEl.textContent = 'Ready to be productive? Let\'s make today count!';
  }
}

async function loadNudge(state) {
  try {
    const { nudge } = await getMotivationalNudge(
      { level: state.user.level, streak: state.streaks.current, mood: state.user.mood },
      'dashboard'
    );
    const nudgeEl = document.getElementById('ai-nudge');
    if (nudgeEl) nudgeEl.textContent = nudge;
  } catch {
    const nudgeEl = document.getElementById('ai-nudge');
    if (nudgeEl) nudgeEl.textContent = '🌟 You\'re doing great! Every small step counts towards your goals.';
  }
}

function renderWeekHeatmap(state) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const today = new Date();
  const dayOfWeek = today.getDay();
  
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() - (6 - i));
    const key = date.toISOString().split('T')[0];
    const active = state.streaks.history[key];
    const isToday = i === 6;
    
    return `
      <div style="
        flex: 1;
        height: 6px;
        border-radius: 3px;
        background: ${active ? 'var(--gradient-warm)' : 'var(--bg-elevated)'};
        ${isToday ? 'box-shadow: 0 0 8px var(--warning-glow);' : ''}
      " title="${days[(dayOfWeek + i - 6 + 7) % 7]}"></div>
    `;
  }).join('');
}

function renderMoodSelector(state) {
  const moods = [
    { emoji: '😊', label: 'Great', value: 'great' },
    { emoji: '🙂', label: 'Good', value: 'good' },
    { emoji: '😐', label: 'Okay', value: 'okay' },
    { emoji: '😔', label: 'Low', value: 'low' },
    { emoji: '🔥', label: 'Fired Up', value: 'fired_up' },
    { emoji: '😴', label: 'Tired', value: 'tired' },
  ];
  
  return moods.map(m => `
    <button class="chip mood-btn ${state.user.mood === m.value ? 'active' : ''}" data-mood="${m.value}">
      <span style="font-size: 1.2rem;">${m.emoji}</span>
      ${m.label}
    </button>
  `).join('');
}

// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Analytics Page
// Charts, mood correlation, productivity insights
// ═══════════════════════════════════════════════════════════════

import { getState } from '../store.js';
import { getEarnedBadges, getLockedBadges, getLevelTitle, BADGES } from '../services/GamificationService.js';

export default async function AnalyticsPage(container) {
  const state = getState();
  const earnedBadges = getEarnedBadges();
  const lockedBadges = getLockedBadges();

  container.innerHTML = `
    <div class="page">
      <div class="page-header">
        <h1 class="page-title"><i data-lucide="bar-chart-2"></i> Analytics</h1>
        <p class="page-subtitle">Track your productivity journey and discover insights</p>
      </div>

      <!-- Progress Overview -->
      <div class="grid-dashboard mb-6">
        <div class="card-gradient animate-fadeInUp stagger-1">
          <div class="card-title mb-3"><i data-lucide="trophy" style="color:var(--warning);width:18px;height:18px;"></i> Level Progress</div>
          <div class="flex items-center gap-4">
            <div class="avatar avatar-xl" style="font-size:2rem;">${state.user.avatarStyle.emoji || '🚀'}</div>
            <div class="flex-1">
              <div class="font-display font-bold" style="font-size:var(--text-2xl);">Level ${state.user.level}</div>
              <div class="text-muted mb-2" style="font-size:var(--text-xs);">${getLevelTitle(state.user.level)}</div>
              <div class="progress-bar"><div class="progress-fill warm" style="width:${Math.round((state.user.xp / state.user.xpToNext) * 100)}%;"></div></div>
              <div class="flex justify-between mt-1" style="font-size:10px;color:var(--text-muted);">
                <span>${state.user.xp} XP</span><span>${state.user.xpToNext} XP</span>
              </div>
            </div>
          </div>
        </div>

        <div class="card-gradient animate-fadeInUp stagger-2">
          <div class="card-title mb-3"><i data-lucide="zap" style="color:var(--accent);width:18px;height:18px;"></i> Total XP</div>
          <div class="font-display font-bold" style="font-size:var(--text-3xl);background:var(--gradient-warm);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${state.user.totalXp.toLocaleString()}</div>
          <div class="text-muted mt-1" style="font-size:var(--text-xs);">Lifetime experience points</div>
        </div>

        <div class="card-gradient animate-fadeInUp stagger-3">
          <div class="card-title mb-3"><i data-lucide="flame" style="color:var(--danger);width:18px;height:18px;"></i> Streaks</div>
          <div class="flex gap-6">
            <div>
              <div class="font-display font-bold" style="font-size:var(--text-3xl);color:var(--warning);">${state.streaks.current}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Current</div>
            </div>
            <div>
              <div class="font-display font-bold" style="font-size:var(--text-3xl);color:var(--primary-light);">${state.streaks.best}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Best</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Productivity Stats -->
      <div class="grid grid-2 mb-6">
        <div class="card animate-fadeInUp">
          <div class="card-title mb-4"><i data-lucide="check-square" style="color:var(--success);width:18px;height:18px;"></i> Task Stats</div>
          <div class="grid grid-3" style="gap:var(--space-4);">
            <div class="text-center">
              <div class="font-display font-bold" style="font-size:var(--text-2xl);color:var(--success);">${state.tasks.filter(t=>t.status==='done').length}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Completed</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size:var(--text-2xl);color:var(--warning);">${state.tasks.filter(t=>t.status==='inprogress').length}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">In Progress</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size:var(--text-2xl);color:var(--text-secondary);">${state.tasks.filter(t=>t.status==='todo').length}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">To Do</div>
            </div>
          </div>
          <!-- Weekly task chart -->
          <div class="mt-4">
            <div class="text-muted mb-2" style="font-size:var(--text-xs);">Last 7 days</div>
            <div class="flex items-end gap-2" style="height:80px;">
              ${renderWeeklyBars(state.analytics.taskCompletionHistory)}
            </div>
          </div>
        </div>

        <div class="card animate-fadeInUp">
          <div class="card-title mb-4"><i data-lucide="timer" style="color:var(--danger);width:18px;height:18px;"></i> Focus Stats</div>
          <div class="grid grid-3" style="gap:var(--space-4);">
            <div class="text-center">
              <div class="font-display font-bold" style="font-size:var(--text-2xl);color:var(--primary-light);">${state.pomodoro.totalSessions}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Sessions</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size:var(--text-2xl);color:var(--accent);">${Math.round(state.pomodoro.totalFocusMinutes / 60)}h</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Focus Time</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="font-size:var(--text-2xl);color:var(--success);">${state.pomodoro.todaySessions}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Today</div>
            </div>
          </div>
          <!-- Weekly study chart -->
          <div class="mt-4">
            <div class="text-muted mb-2" style="font-size:var(--text-xs);">Study minutes (7 days)</div>
            <div class="flex items-end gap-2" style="height:80px;">
              ${renderWeeklyBars(state.analytics.studyTimeHistory, 'var(--gradient-accent)')}
            </div>
          </div>
        </div>
      </div>

      <!-- Learning Stats -->
      <div class="grid grid-3 mb-6">
        <div class="card animate-fadeInUp">
          <div class="card-title mb-3"><i data-lucide="file-text" style="color:var(--info);width:18px;height:18px;"></i> Notes</div>
          <div class="font-display font-bold" style="font-size:var(--text-3xl);color:var(--info);">${state.notes.length}</div>
          <div class="text-muted" style="font-size:var(--text-xs);">Total notes created</div>
        </div>
        <div class="card animate-fadeInUp">
          <div class="card-title mb-3"><i data-lucide="layers" style="color:var(--primary-light);width:18px;height:18px;"></i> Flashcards</div>
          <div class="font-display font-bold" style="font-size:var(--text-3xl);color:var(--primary-light);">${state.flashcardDecks.reduce((a,d)=>a+d.cards.length, 0)}</div>
          <div class="text-muted" style="font-size:var(--text-xs);">Cards across ${state.flashcardDecks.length} decks</div>
        </div>
        <div class="card animate-fadeInUp">
          <div class="card-title mb-3"><i data-lucide="brain" style="color:var(--warning);width:18px;height:18px;"></i> Quizzes</div>
          <div class="font-display font-bold" style="font-size:var(--text-3xl);color:var(--warning);">${state.quizHistory.length}</div>
          <div class="text-muted" style="font-size:var(--text-xs);">Avg: ${state.quizHistory.length > 0 ? Math.round(state.quizHistory.reduce((a,q)=>a+q.percent,0)/state.quizHistory.length) : 0}%</div>
        </div>
      </div>

      <!-- Mood History -->
      ${state.user.moodHistory.length > 0 ? `
      <div class="card mb-6 animate-fadeInUp">
        <div class="card-title mb-4"><i data-lucide="heart" style="color:var(--danger);width:18px;height:18px;"></i> Mood History</div>
        <div class="flex gap-3 flex-wrap">
          ${state.user.moodHistory.slice(-14).map(m => {
            const emojiMap = { great:'😊', good:'🙂', okay:'😐', low:'😔', fired_up:'🔥', tired:'😴' };
            return `
              <div class="text-center" style="min-width:40px;">
                <div style="font-size:1.3rem;">${emojiMap[m.mood] || '😐'}</div>
                <div class="text-muted" style="font-size:9px;">${new Date(m.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>` : ''}

      <!-- Badges -->
      <div class="card animate-fadeInUp">
        <div class="card-header">
          <div class="card-title"><i data-lucide="award" style="color:var(--warning);width:18px;height:18px;"></i> Achievements</div>
          <span class="badge badge-primary">${earnedBadges.length} / ${BADGES.length}</span>
        </div>
        <div class="grid grid-auto" style="gap:var(--space-3);">
          ${BADGES.map(badge => {
            const earned = earnedBadges.find(b => b.id === badge.id);
            return `
              <div class="card" style="padding:var(--space-3);background:${earned ? 'var(--bg-elevated)' : 'var(--bg-surface)'};opacity:${earned ? 1 : 0.4};text-align:center;">
                <div style="font-size:1.8rem;">${badge.emoji}</div>
                <div class="font-semibold mt-1" style="font-size:var(--text-xs);">${badge.name}</div>
                <div class="text-muted" style="font-size:10px;">${badge.desc}</div>
                ${earned ? '<div class="badge badge-success mt-2" style="font-size:9px;">Earned ✓</div>' : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderWeeklyBars(historyObj, gradient = 'var(--gradient-primary)') {
  const bars = [];
  const days = ['S','M','T','W','T','F','S'];
  const today = new Date();
  let maxVal = 1;

  const values = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const key = date.toISOString().split('T')[0];
    const val = (historyObj && historyObj[key]) || 0;
    values.push({ val, day: days[date.getDay()] });
    if (val > maxVal) maxVal = val;
  }

  return values.map(v => {
    const height = Math.max(4, (v.val / maxVal) * 70);
    return `
      <div class="flex-1 flex flex-col items-center gap-1">
        <div style="width:100%;height:${height}px;background:${gradient};border-radius:4px 4px 0 0;min-width:20px;transition:height 0.5s ease;"></div>
        <span class="text-muted" style="font-size:9px;">${v.day}</span>
      </div>
    `;
  }).join('');
}

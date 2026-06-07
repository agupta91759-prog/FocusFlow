// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Avatar Page
// Customizable avatar with unlockable accessories
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { getLevelTitle, getAvatarUnlocks, getEarnedBadges, getLockedBadges } from '../services/GamificationService.js';
import { showToast } from '../components/Confetti.js';

export default async function AvatarPage(container) {
  const state = getState();
  const unlocked = getAvatarUnlocks(state.user.level);
  const allEmojis = ['🚀','😊','🎯','🦊','🐱','🎨','🦁','🐉','⚡','🦅','🌟','💎','👑','🔮','🌈','🏆','✨','🎭'];
  const bgOptions = [
    { id: 'gradient-primary', label: 'Violet', bg: 'var(--gradient-primary)' },
    { id: 'gradient-accent', label: 'Cyan', bg: 'var(--gradient-accent)' },
    { id: 'gradient-warm', label: 'Warm', bg: 'var(--gradient-warm)' },
    { id: 'gradient-success', label: 'Mint', bg: 'var(--gradient-success)' },
    { id: 'gradient-sunset', label: 'Sunset', bg: 'linear-gradient(135deg, #ff6b6b, #ffa94d)' },
    { id: 'gradient-ocean', label: 'Ocean', bg: 'linear-gradient(135deg, #4facfe, #00f2fe)' },
    { id: 'gradient-forest', label: 'Forest', bg: 'linear-gradient(135deg, #11998e, #38ef7d)' },
    { id: 'gradient-galaxy', label: 'Galaxy', bg: 'linear-gradient(135deg, #7f00ff, #e100ff)' },
  ];

  container.innerHTML = `
    <div class="page">
      <div class="page-header">
        <h1 class="page-title"><i data-lucide="user"></i> Your Avatar</h1>
        <p class="page-subtitle">Customize your profile and track your achievements</p>
      </div>

      <div class="grid grid-2" style="gap: var(--space-8);">
        <!-- Avatar Preview -->
        <div class="card-glass animate-fadeInUp" style="text-align: center; padding: var(--space-10);">
          <div class="avatar avatar-2xl" id="avatar-preview" style="margin: 0 auto; background: ${getBgStyle(state.user.avatarStyle.bg, bgOptions)}; font-size: 3.5rem; border: 4px solid var(--primary); box-shadow: var(--shadow-glow);">
            ${state.user.avatarStyle.emoji || '🚀'}
          </div>
          <div class="font-display font-bold mt-4" style="font-size: var(--text-xl);">
            <input class="input" id="avatar-name" value="${escapeHtml(state.user.name)}" 
              style="text-align:center;background:transparent;border:1px solid transparent;font-size:var(--text-xl);font-weight:700;font-family:var(--font-display);max-width:250px;margin:0 auto;"
              placeholder="Your Name" />
          </div>
          <div class="text-muted mt-1">Level ${state.user.level} • ${getLevelTitle(state.user.level)}</div>
          <div class="badge badge-primary mt-3">Total XP: ${state.user.totalXp.toLocaleString()}</div>
          
          <div class="flex justify-center gap-4 mt-6">
            <div class="text-center">
              <div class="font-display font-bold" style="color:var(--warning);">${state.streaks.current}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Streak</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="color:var(--success);">${state.tasks.filter(t=>t.status==='done').length}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Tasks Done</div>
            </div>
            <div class="text-center">
              <div class="font-display font-bold" style="color:var(--accent);">${getEarnedBadges().length}</div>
              <div class="text-muted" style="font-size:var(--text-xs);">Badges</div>
            </div>
          </div>
        </div>

        <!-- Customization -->
        <div class="flex flex-col gap-6">
          <!-- Avatar Emoji -->
          <div class="card animate-fadeInUp stagger-1">
            <div class="card-title mb-4"><i data-lucide="smile" style="width:18px;height:18px;"></i> Avatar Icon</div>
            <div class="flex gap-2 flex-wrap">
              ${allEmojis.map(emoji => {
                const isUnlocked = unlocked.includes(emoji);
                const isActive = state.user.avatarStyle.emoji === emoji;
                return `
                  <button class="avatar-emoji-btn ${isActive ? 'active' : ''} ${!isUnlocked ? 'locked' : ''}"
                    data-emoji="${emoji}" ${!isUnlocked ? 'disabled title="Unlock at a higher level"' : ''}
                    style="width:48px;height:48px;border-radius:var(--radius-md);border:2px solid ${isActive ? 'var(--primary)' : 'var(--border)'};
                    background:${isActive ? 'var(--primary-subtle)' : 'var(--bg-elevated)'};cursor:${isUnlocked ? 'pointer' : 'not-allowed'};
                    font-size:1.5rem;transition:all var(--transition-base);opacity:${isUnlocked ? 1 : 0.3};display:inline-flex;align-items:center;justify-content:center;">
                    ${isUnlocked ? emoji : '🔒'}
                  </button>
                `;
              }).join('')}
            </div>
            <p class="text-muted mt-2" style="font-size:var(--text-xs);">${unlocked.length}/${allEmojis.length} unlocked • Level up to unlock more!</p>
          </div>

          <!-- Background Color -->
          <div class="card animate-fadeInUp stagger-2">
            <div class="card-title mb-4"><i data-lucide="palette" style="width:18px;height:18px;"></i> Background</div>
            <div class="flex gap-3 flex-wrap">
              ${bgOptions.map(bg => `
                <button class="avatar-bg-btn" data-bg="${bg.id}"
                  style="width:48px;height:48px;border-radius:50%;background:${bg.bg};border:3px solid ${state.user.avatarStyle.bg === bg.id ? 'white' : 'transparent'};
                  cursor:pointer;transition:all var(--transition-base);box-shadow:${state.user.avatarStyle.bg === bg.id ? '0 0 15px hsla(0,0%,100%,0.3)' : 'none'};"
                  title="${bg.label}">
                </button>
              `).join('')}
            </div>
          </div>

          <!-- Recent Badges -->
          <div class="card animate-fadeInUp stagger-3">
            <div class="card-title mb-4"><i data-lucide="award" style="width:18px;height:18px;color:var(--warning);"></i> Your Badges</div>
            ${getEarnedBadges().length > 0 ? `
              <div class="flex gap-3 flex-wrap">
                ${getEarnedBadges().map(b => `
                  <div class="badge badge-success" style="padding:var(--space-2) var(--space-3);">
                    <span style="font-size:1.1rem;">${b.emoji}</span>
                    ${b.name}
                  </div>
                `).join('')}
              </div>
            ` : '<p class="text-muted" style="font-size:var(--text-sm);">Complete tasks and challenges to earn badges!</p>'}
          </div>
        </div>
      </div>
    </div>
  `;

  setupAvatarEvents(container, bgOptions);
}

function setupAvatarEvents(container, bgOptions) {
  // Emoji selection
  container.querySelectorAll('.avatar-emoji-btn:not([disabled])').forEach(btn => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.emoji;
      updateState(s => { s.user.avatarStyle.emoji = emoji; });
      document.getElementById('avatar-preview').textContent = emoji;
      
      container.querySelectorAll('.avatar-emoji-btn').forEach(b => {
        b.style.borderColor = b.dataset.emoji === emoji ? 'var(--primary)' : 'var(--border)';
        b.style.background = b.dataset.emoji === emoji ? 'var(--primary-subtle)' : 'var(--bg-elevated)';
      });
      showToast(`Avatar updated! ${emoji}`, 'success');
    });
  });

  // Background selection
  container.querySelectorAll('.avatar-bg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const bgId = btn.dataset.bg;
      updateState(s => { s.user.avatarStyle.bg = bgId; });
      
      const bgOption = bgOptions.find(b => b.id === bgId);
      const preview = document.getElementById('avatar-preview');
      if (preview && bgOption) preview.style.background = bgOption.bg;
      
      container.querySelectorAll('.avatar-bg-btn').forEach(b => {
        b.style.borderColor = b.dataset.bg === bgId ? 'white' : 'transparent';
        b.style.boxShadow = b.dataset.bg === bgId ? '0 0 15px hsla(0,0%,100%,0.3)' : 'none';
      });
    });
  });

  // Name editing
  const nameInput = container.querySelector('#avatar-name');
  nameInput.addEventListener('change', () => {
    const name = nameInput.value.trim() || 'Explorer';
    updateState(s => { s.user.name = name; });
    showToast(`Name updated to "${name}"`, 'success');
  });
  nameInput.addEventListener('focus', () => {
    nameInput.style.borderColor = 'var(--primary)';
  });
  nameInput.addEventListener('blur', () => {
    nameInput.style.borderColor = 'transparent';
  });
}

function getBgStyle(bgId, options) {
  const opt = options.find(b => b.id === bgId);
  return opt ? opt.bg : 'var(--gradient-primary)';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

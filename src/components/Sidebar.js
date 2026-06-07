// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Sidebar Component
// Navigation, user info, XP bar, streak display
// ═══════════════════════════════════════════════════════════════

import { getState, subscribe } from '../store.js';
import { navigate } from '../router.js';
import { getLevelTitle } from '../services/GamificationService.js';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: 'layout-dashboard', route: '#/dashboard' },
  { label: 'Tasks', icon: 'check-square', route: '#/tasks', group: 'Productivity' },
  { label: 'Notes', icon: 'file-text', route: '#/notes' },
  { label: 'Pomodoro', icon: 'timer', route: '#/pomodoro' },
  { label: 'Flashcards', icon: 'layers', route: '#/flashcards', group: 'Learning' },
  { label: 'Quiz', icon: 'brain', route: '#/quiz' },
  { label: 'AI Mentor', icon: 'bot', route: '#/mentor', group: 'AI' },
  { label: 'Analytics', icon: 'bar-chart-2', route: '#/analytics', group: 'Insights' },
  { label: 'Avatar', icon: 'user', route: '#/avatar' },
  { label: 'Settings', icon: 'settings', route: '#/settings', group: 'System' },
];

export function renderSidebar(container) {
  const state = getState();
  const xpPercent = Math.min((state.user.xp / state.user.xpToNext) * 100, 100);
  
  let currentGroup = null;
  let navHTML = '';
  
  NAV_ITEMS.forEach(item => {
    if (item.group && item.group !== currentGroup) {
      currentGroup = item.group;
      navHTML += `<div class="sidebar-nav-label">${item.group}</div>`;
    }
    const activeClass = window.location.hash === item.route ? 'active' : '';
    navHTML += `
      <a class="nav-item ${activeClass}" data-route="${item.route}" href="${item.route}" id="nav-${item.label.toLowerCase().replace(/\s+/g, '-')}">
        <i data-lucide="${item.icon}" class="nav-item-icon"></i>
        <span>${item.label}</span>
      </a>
    `;
  });
  
  container.innerHTML = `
    <div class="sidebar" id="main-sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo">
          <i data-lucide="zap" class="sidebar-logo-icon"></i>
        </div>
        <div class="sidebar-brand">Focus<span>Flow</span></div>
      </div>
      
      <div class="sidebar-user">
        <div class="sidebar-user-info">
          <div class="avatar" id="sidebar-avatar">
            ${state.user.avatarStyle.emoji || '🚀'}
          </div>
          <div>
            <div class="sidebar-user-name">${state.user.name}</div>
            <div class="sidebar-user-level">${getLevelTitle(state.user.level)}</div>
          </div>
        </div>
        
        <div class="xp-bar-container">
          <div class="xp-bar-info">
            <span class="xp-bar-level">Level ${state.user.level}</span>
            <span class="xp-bar-amount">${state.user.xp} / ${state.user.xpToNext} XP</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill warm" style="width: ${xpPercent}%"></div>
          </div>
        </div>
        
        <div class="sidebar-streak">
          <div class="streak-display">
            <span class="streak-flame">${state.streaks.current > 0 ? '🔥' : '💤'}</span>
            <span class="streak-count">${state.streaks.current}</span>
            <span class="streak-label">day streak</span>
          </div>
        </div>
      </div>
      
      <nav class="sidebar-nav">
        <div class="sidebar-nav-group">
          ${navHTML}
        </div>
      </nav>
      
      <div class="sidebar-footer">
        <div class="nav-item" id="nav-help" onclick="window.location.hash='#/mentor'">
          <i data-lucide="help-circle" class="nav-item-icon"></i>
          <span>Need Help?</span>
        </div>
      </div>
    </div>
  `;
  
  // Click handlers
  container.querySelectorAll('.nav-item[data-route]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      navigate(item.dataset.route);
    });
  });
  
  // Subscribe to state changes
  const unsub = subscribe(() => updateSidebar());
  
  return unsub;
}

function updateSidebar() {
  const state = getState();
  const xpPercent = Math.min((state.user.xp / state.user.xpToNext) * 100, 100);
  
  const xpFill = document.querySelector('.sidebar .progress-fill');
  if (xpFill) xpFill.style.width = `${xpPercent}%`;
  
  const xpLevel = document.querySelector('.xp-bar-level');
  if (xpLevel) xpLevel.textContent = `Level ${state.user.level}`;
  
  const xpAmount = document.querySelector('.xp-bar-amount');
  if (xpAmount) xpAmount.textContent = `${state.user.xp} / ${state.user.xpToNext} XP`;
  
  const streakCount = document.querySelector('.streak-count');
  if (streakCount) streakCount.textContent = state.streaks.current;
  
  const streakFlame = document.querySelector('.streak-flame');
  if (streakFlame) streakFlame.textContent = state.streaks.current > 0 ? '🔥' : '💤';
  
  const avatar = document.getElementById('sidebar-avatar');
  if (avatar) avatar.textContent = state.user.avatarStyle.emoji || '🚀';
  
  const userName = document.querySelector('.sidebar-user-name');
  if (userName) userName.textContent = state.user.name;
  
  const userLevel = document.querySelector('.sidebar-user-level');
  if (userLevel) userLevel.textContent = getLevelTitle(state.user.level);
  
  // Update active nav
  document.querySelectorAll('.nav-item[data-route]').forEach(item => {
    item.classList.toggle('active', window.location.hash === item.dataset.route);
  });
}

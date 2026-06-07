// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Main Entry Point
// App initialization, routing, sidebar, global event handling
// ═══════════════════════════════════════════════════════════════

import { getState, checkAndUpdateStreak } from './store.js';
import { registerRoute, initRouter } from './router.js';
import { renderSidebar } from './components/Sidebar.js';
import { initEffects, triggerConfetti, showToast } from './components/Confetti.js';
import { dailyCheckIn } from './services/GamificationService.js';

// Import pages
import DashboardPage from './pages/Dashboard.js';
import TasksPage from './pages/Tasks.js';
import NotesPage from './pages/Notes.js';
import FlashcardsPage from './pages/Flashcards.js';
import QuizPage from './pages/Quiz.js';
import PomodoroPage from './pages/Pomodoro.js';
import MentorPage from './pages/Mentor.js';
import AnalyticsPage from './pages/Analytics.js';
import AvatarPage from './pages/Avatar.js';
import SettingsPage from './pages/Settings.js';

// ── Initialize App ──
async function init() {
  const app = document.getElementById('app');
  
  // Check streak
  checkAndUpdateStreak();
  
  // Build app shell
  app.innerHTML = `
    <div class="app-layout">
      <div id="sidebar-container"></div>
      <main class="main-content" id="main-content"></main>
    </div>
  `;
  
  // Render sidebar
  const sidebarContainer = document.getElementById('sidebar-container');
  renderSidebar(sidebarContainer);
  
  // Register routes
  registerRoute('#/dashboard', DashboardPage);
  registerRoute('#/tasks', TasksPage);
  registerRoute('#/notes', NotesPage);
  registerRoute('#/flashcards', FlashcardsPage);
  registerRoute('#/quiz', QuizPage);
  registerRoute('#/pomodoro', PomodoroPage);
  registerRoute('#/mentor', MentorPage);
  registerRoute('#/analytics', AnalyticsPage);
  registerRoute('#/avatar', AvatarPage);
  registerRoute('#/settings', SettingsPage);
  
  // Initialize router
  const mainContent = document.getElementById('main-content');
  initRouter(mainContent);
  
  // Initialize visual effects
  initEffects();
  
  // Initialize Lucide icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
  
  // Daily check-in
  dailyCheckIn();
  
  // Global level-up celebration
  window.addEventListener('focusflow:levelup', (e) => {
    const { level } = e.detail;
    triggerConfetti();
    showToast(`🎉 Level Up! You're now Level ${level}!`, 'success');
  });
  
  console.log('⚡ FocusFlow AI initialized!');
}

// Wait for DOM
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Settings Page
// Theme, Pomodoro config, data management, integrations
// ═══════════════════════════════════════════════════════════════

import { getState, updateState, resetState } from '../store.js';
import { showToast } from '../components/Confetti.js';

export default async function SettingsPage(container) {
  const state = getState();

  container.innerHTML = `
    <div class="page" style="max-width: 800px;">
      <div class="page-header">
        <h1 class="page-title"><i data-lucide="settings"></i> Settings</h1>
        <p class="page-subtitle">Customize your FocusFlow experience</p>
      </div>

      <!-- Profile -->
      <div class="card mb-6 animate-fadeInUp">
        <div class="card-title mb-4"><i data-lucide="user" style="width:18px;height:18px;"></i> Profile</div>
        <div class="input-group mb-4">
          <label class="input-label">Display Name</label>
          <input class="input" id="setting-name" value="${escapeHtml(state.user.name)}" placeholder="Your name" />
        </div>
        <button class="btn btn-primary btn-sm" id="save-profile">Save</button>
      </div>

      <!-- Pomodoro Settings -->
      <div class="card mb-6 animate-fadeInUp stagger-1">
        <div class="card-title mb-4"><i data-lucide="timer" style="width:18px;height:18px;"></i> Pomodoro Settings</div>
        <div class="grid grid-3" style="gap: var(--space-4);">
          <div class="input-group">
            <label class="input-label">Work Duration (min)</label>
            <input type="number" class="input" id="setting-work" value="${state.pomodoro.workMinutes}" min="1" max="60" />
          </div>
          <div class="input-group">
            <label class="input-label">Short Break (min)</label>
            <input type="number" class="input" id="setting-short-break" value="${state.pomodoro.shortBreak}" min="1" max="30" />
          </div>
          <div class="input-group">
            <label class="input-label">Long Break (min)</label>
            <input type="number" class="input" id="setting-long-break" value="${state.pomodoro.longBreak}" min="1" max="45" />
          </div>
        </div>
        <div class="input-group mt-4">
          <label class="input-label">Sessions before long break</label>
          <input type="number" class="input" id="setting-sessions" value="${state.pomodoro.sessionsBeforeLong}" min="1" max="10" style="max-width: 120px;" />
        </div>
        <button class="btn btn-primary btn-sm mt-4" id="save-pomodoro">Save Pomodoro Settings</button>
      </div>

      <!-- Integrations -->
      <div class="card mb-6 animate-fadeInUp stagger-2">
        <div class="card-title mb-4"><i data-lucide="link" style="width:18px;height:18px;"></i> Integrations</div>
        <p class="text-muted mb-4" style="font-size: var(--text-sm);">Connect external tools to enhance your workflow.</p>
        <div class="flex flex-col gap-3">
          <div class="flex items-center justify-between card" style="padding: var(--space-3) var(--space-4); background: var(--bg-elevated);">
            <div class="flex items-center gap-3">
              <span style="font-size: 1.3rem;">📅</span>
              <div>
                <div class="font-semibold" style="font-size: var(--text-sm);">Google Calendar</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Sync tasks and Pomodoro sessions</div>
              </div>
            </div>
            <span class="badge badge-warning">Coming Soon</span>
          </div>
          <div class="flex items-center justify-between card" style="padding: var(--space-3) var(--space-4); background: var(--bg-elevated);">
            <div class="flex items-center gap-3">
              <span style="font-size: 1.3rem;">📋</span>
              <div>
                <div class="font-semibold" style="font-size: var(--text-sm);">Notion</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Import notes and tasks</div>
              </div>
            </div>
            <span class="badge badge-warning">Coming Soon</span>
          </div>
          <div class="flex items-center justify-between card" style="padding: var(--space-3) var(--space-4); background: var(--bg-elevated);">
            <div class="flex items-center gap-3">
              <span style="font-size: 1.3rem;">📊</span>
              <div>
                <div class="font-semibold" style="font-size: var(--text-sm);">Trello</div>
                <div class="text-muted" style="font-size: var(--text-xs);">Sync task boards</div>
              </div>
            </div>
            <span class="badge badge-warning">Coming Soon</span>
          </div>
        </div>
      </div>

      <!-- Data Management -->
      <div class="card mb-6 animate-fadeInUp stagger-3">
        <div class="card-title mb-4"><i data-lucide="database" style="width:18px;height:18px;"></i> Data Management</div>
        <div class="flex gap-3 flex-wrap">
          <button class="btn btn-ghost" id="export-data"><i data-lucide="download" style="width:14px;height:14px;"></i> Export Data</button>
          <button class="btn btn-ghost" id="import-data"><i data-lucide="upload" style="width:14px;height:14px;"></i> Import Data</button>
          <button class="btn btn-danger btn-sm" id="reset-data"><i data-lucide="trash-2" style="width:14px;height:14px;"></i> Reset All Data</button>
        </div>
        <input type="file" id="import-file" accept=".json" style="display: none;" />
      </div>

      <!-- About -->
      <div class="card animate-fadeInUp stagger-4" style="text-align: center;">
        <div style="font-size: 2rem; margin-bottom: var(--space-2);">⚡</div>
        <div class="font-display font-bold" style="font-size: var(--text-lg);">FocusFlow<span class="text-accent">AI</span></div>
        <div class="text-muted mt-1" style="font-size: var(--text-xs);">v1.0.0 • Powered by Gemini AI</div>
        <div class="text-muted mt-1" style="font-size: var(--text-xs);">Built with 💜 for learners and creators</div>
      </div>
    </div>
  `;

  setupSettingsEvents(container);
}

function setupSettingsEvents(container) {
  // Save profile
  container.querySelector('#save-profile').addEventListener('click', () => {
    const name = container.querySelector('#setting-name').value.trim() || 'Explorer';
    updateState(s => { s.user.name = name; });
    showToast('Profile updated!', 'success');
  });

  // Save pomodoro settings
  container.querySelector('#save-pomodoro').addEventListener('click', () => {
    const work = parseInt(container.querySelector('#setting-work').value) || 25;
    const shortBreak = parseInt(container.querySelector('#setting-short-break').value) || 5;
    const longBreak = parseInt(container.querySelector('#setting-long-break').value) || 15;
    const sessions = parseInt(container.querySelector('#setting-sessions').value) || 4;

    updateState(s => {
      s.pomodoro.workMinutes = Math.max(1, Math.min(60, work));
      s.pomodoro.shortBreak = Math.max(1, Math.min(30, shortBreak));
      s.pomodoro.longBreak = Math.max(1, Math.min(45, longBreak));
      s.pomodoro.sessionsBeforeLong = Math.max(1, Math.min(10, sessions));
    });
    showToast('Pomodoro settings saved!', 'success');
  });

  // Export data
  container.querySelector('#export-data').addEventListener('click', () => {
    const data = JSON.stringify(getState(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data exported!', 'success');
  });

  // Import data
  container.querySelector('#import-data').addEventListener('click', () => {
    container.querySelector('#import-file').click();
  });

  container.querySelector('#import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      Object.keys(data).forEach(key => {
        updateState(s => { s[key] = data[key]; });
      });
      showToast('Data imported successfully!', 'success');
      setTimeout(() => location.reload(), 1000);
    } catch (err) {
      showToast('Import failed: Invalid file format', 'error');
    }
  });

  // Reset data
  container.querySelector('#reset-data').addEventListener('click', () => {
    if (confirm('Are you sure? This will delete ALL your data including tasks, notes, flashcards, XP, and progress. This cannot be undone!')) {
      resetState();
      showToast('All data has been reset', 'info');
      setTimeout(() => location.reload(), 1000);
    }
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

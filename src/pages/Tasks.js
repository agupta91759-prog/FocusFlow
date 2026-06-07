// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Tasks Page
// Kanban board with drag-and-drop, AI task breakdown
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { breakdownTask } from '../api.js';
import { awardXP, checkBadges, XP_VALUES } from '../services/GamificationService.js';
import { showToast, triggerConfetti } from '../components/Confetti.js';

export default async function TasksPage(container) {
  const state = getState();

  container.innerHTML = `
    <div class="page">
      <div class="page-header">
        <h1 class="page-title"><i data-lucide="check-square"></i> Task Manager</h1>
        <p class="page-subtitle">Organize, prioritize, and conquer your tasks</p>
        <div class="page-actions">
          <button class="btn btn-primary" id="add-task-btn"><i data-lucide="plus" style="width:16px;height:16px;"></i> Add Task</button>
        </div>
      </div>

      <div class="kanban" id="kanban-board">
        <div class="kanban-column" data-status="todo">
          <div class="kanban-column-header">
            <div class="kanban-column-title">
              <span style="color: var(--warning);">●</span> To Do
              <span class="kanban-column-count" id="count-todo">0</span>
            </div>
          </div>
          <div class="kanban-cards" id="cards-todo"></div>
        </div>
        <div class="kanban-column" data-status="inprogress">
          <div class="kanban-column-header">
            <div class="kanban-column-title">
              <span style="color: var(--accent);">●</span> In Progress
              <span class="kanban-column-count" id="count-inprogress">0</span>
            </div>
          </div>
          <div class="kanban-cards" id="cards-inprogress"></div>
        </div>
        <div class="kanban-column" data-status="done">
          <div class="kanban-column-header">
            <div class="kanban-column-title">
              <span style="color: var(--success);">●</span> Done
              <span class="kanban-column-count" id="count-done">0</span>
            </div>
          </div>
          <div class="kanban-cards" id="cards-done"></div>
        </div>
      </div>
    </div>

    <!-- Add Task Modal -->
    <div class="modal-overlay" id="task-modal" style="display:none;">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title" id="modal-title">New Task</h3>
          <button class="modal-close" id="modal-close-btn"><i data-lucide="x"></i></button>
        </div>
        <div class="input-group mb-4">
          <label class="input-label">Task Title</label>
          <input class="input" id="task-title-input" placeholder="What needs to be done?" maxlength="200" />
        </div>
        <div class="input-group mb-4">
          <label class="input-label">Description (optional)</label>
          <textarea class="input textarea" id="task-desc-input" placeholder="Add details..." rows="3"></textarea>
        </div>
        <div class="flex gap-4 mb-4">
          <div class="input-group flex-1">
            <label class="input-label">Priority</label>
            <select class="select" id="task-priority">
              <option value="low">🟢 Low</option>
              <option value="medium" selected>🟡 Medium</option>
              <option value="high">🟠 High</option>
              <option value="urgent">🔴 Urgent</option>
            </select>
          </div>
          <div class="input-group flex-1">
            <label class="input-label">Due Date</label>
            <input type="date" class="input" id="task-due" />
          </div>
        </div>
        <button class="btn btn-sm btn-ghost mb-4" id="ai-breakdown-btn">
          <i data-lucide="sparkles" style="width:14px;height:14px;"></i> AI: Break into subtasks
        </button>
        <div id="subtasks-container" class="mb-4" style="display:none;">
          <label class="input-label mb-2">Subtasks</label>
          <div id="subtasks-list"></div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="modal-save">Create Task</button>
        </div>
      </div>
    </div>
  `;

  renderKanban();
  setupTaskEvents(container);
}

function renderKanban() {
  const state = getState();
  const columns = { todo: [], inprogress: [], done: [] };

  state.tasks.forEach(task => {
    const col = columns[task.status] || columns.todo;
    col.push(task);
  });

  Object.keys(columns).forEach(status => {
    const cardsEl = document.getElementById(`cards-${status}`);
    const countEl = document.getElementById(`count-${status}`);
    if (!cardsEl) return;

    countEl.textContent = columns[status].length;

    if (columns[status].length === 0) {
      cardsEl.innerHTML = `<div class="empty-state" style="padding: var(--space-8);"><p class="text-muted" style="font-size: var(--text-xs);">Drop tasks here</p></div>`;
      return;
    }

    cardsEl.innerHTML = columns[status].map(task => {
      const priorityColors = { low: 'var(--success)', medium: 'var(--warning)', high: '#ff8c42', urgent: 'var(--danger)' };
      const priorityLabels = { low: '🟢 Low', medium: '🟡 Med', high: '🟠 High', urgent: '🔴 Urgent' };
      return `
        <div class="kanban-card" draggable="true" data-id="${task.id}">
          <div class="flex justify-between items-start mb-2">
            <div class="kanban-card-title">${escapeHtml(task.title)}</div>
            <button class="btn-icon" style="padding:2px;" data-delete="${task.id}"><i data-lucide="trash-2" style="width:14px;height:14px;color:var(--text-muted);"></i></button>
          </div>
          ${task.description ? `<p class="text-muted mb-2" style="font-size:var(--text-xs);line-height:1.5;">${escapeHtml(task.description).slice(0, 80)}</p>` : ''}
          <div class="kanban-card-meta">
            <span class="badge" style="background: ${priorityColors[task.priority]}22; color: ${priorityColors[task.priority]}; border: 1px solid ${priorityColors[task.priority]}33; font-size:10px;">${priorityLabels[task.priority]}</span>
            ${task.dueDate ? `<span class="text-muted" style="font-size:10px;"><i data-lucide="calendar" style="width:10px;height:10px;display:inline;vertical-align:middle;"></i> ${task.dueDate}</span>` : ''}
            ${task.subtasks?.length ? `<span class="text-muted" style="font-size:10px;">${task.subtasks.filter(s=>s.done).length}/${task.subtasks.length} subtasks</span>` : ''}
          </div>
        </div>
      `;
    }).join('');

    // Drag and drop
    cardsEl.querySelectorAll('.kanban-card').forEach(card => {
      card.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', card.dataset.id);
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });
  });

  // Column drop zones
  document.querySelectorAll('.kanban-cards').forEach(col => {
    col.addEventListener('dragover', e => {
      e.preventDefault();
      col.style.background = 'hsla(262,80%,55%,0.05)';
    });
    col.addEventListener('dragleave', () => {
      col.style.background = '';
    });
    col.addEventListener('drop', e => {
      e.preventDefault();
      col.style.background = '';
      const taskId = e.dataTransfer.getData('text/plain');
      const newStatus = col.id.replace('cards-', '');
      moveTask(taskId, newStatus);
    });
  });

  // Delete handlers
  document.querySelectorAll('[data-delete]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const id = btn.dataset.delete;
      updateState(s => { s.tasks = s.tasks.filter(t => t.id !== id); });
      renderKanban();
      showToast('Task deleted', 'info');
      if (window.lucide) window.lucide.createIcons();
    });
  });

  if (window.lucide) window.lucide.createIcons();
}

function moveTask(taskId, newStatus) {
  const state = getState();
  const task = state.tasks.find(t => t.id === taskId);
  if (!task || task.status === newStatus) return;

  const wasNotDone = task.status !== 'done';

  updateState(s => {
    const t = s.tasks.find(t => t.id === taskId);
    if (t) {
      t.status = newStatus;
      if (newStatus === 'done' && wasNotDone) {
        t.completedDate = new Date().toISOString().split('T')[0];
        const today = t.completedDate;
        s.analytics.taskCompletionHistory[today] = (s.analytics.taskCompletionHistory[today] || 0) + 1;
      }
    }
  });

  if (newStatus === 'done' && wasNotDone) {
    awardXP(XP_VALUES.taskComplete, 'task');
    triggerConfetti();
    showToast('🎉 Task completed!', 'success');
    checkBadges();
  }

  renderKanban();
}

function setupTaskEvents(container) {
  const modal = container.querySelector('#task-modal');
  const addBtn = container.querySelector('#add-task-btn');
  const closeBtn = container.querySelector('#modal-close-btn');
  const cancelBtn = container.querySelector('#modal-cancel');
  const saveBtn = container.querySelector('#modal-save');
  const aiBtn = container.querySelector('#ai-breakdown-btn');

  addBtn.addEventListener('click', () => { modal.style.display = 'flex'; });
  closeBtn.addEventListener('click', () => { modal.style.display = 'none'; });
  cancelBtn.addEventListener('click', () => { modal.style.display = 'none'; });
  modal.addEventListener('click', e => { if (e.target === modal) modal.style.display = 'none'; });

  saveBtn.addEventListener('click', () => {
    const title = container.querySelector('#task-title-input').value.trim();
    if (!title) { showToast('Please enter a task title', 'warning'); return; }

    const subtaskEls = container.querySelectorAll('.subtask-input');
    const subtasks = Array.from(subtaskEls).map(el => ({ text: el.value, done: false })).filter(s => s.text);

    const task = {
      id: 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      title,
      description: container.querySelector('#task-desc-input').value.trim(),
      priority: container.querySelector('#task-priority').value,
      status: 'todo',
      dueDate: container.querySelector('#task-due').value || null,
      subtasks,
      createdAt: new Date().toISOString(),
      completedDate: null,
    };

    updateState(s => { s.tasks.push(task); });
    awardXP(XP_VALUES.taskCreate, 'task_create');

    modal.style.display = 'none';
    container.querySelector('#task-title-input').value = '';
    container.querySelector('#task-desc-input').value = '';
    container.querySelector('#subtasks-container').style.display = 'none';

    renderKanban();
    showToast('✅ Task created!', 'success');
    checkBadges();
  });

  aiBtn.addEventListener('click', async () => {
    const title = container.querySelector('#task-title-input').value.trim();
    if (!title) { showToast('Enter a task title first', 'warning'); return; }

    aiBtn.disabled = true;
    aiBtn.innerHTML = '<span class="animate-spin" style="display:inline-block;">⚡</span> Thinking...';

    try {
      const { subtasks } = await breakdownTask(title, container.querySelector('#task-desc-input').value);
      const subContainer = container.querySelector('#subtasks-container');
      const subList = container.querySelector('#subtasks-list');
      subContainer.style.display = 'block';
      subList.innerHTML = subtasks.map(s => `
        <div class="flex items-center gap-2 mb-2">
          <i data-lucide="grip-vertical" style="width:14px;height:14px;color:var(--text-muted);"></i>
          <input class="input subtask-input" value="${escapeHtml(s)}" style="padding:var(--space-2) var(--space-3);font-size:var(--text-sm);" />
        </div>
      `).join('');
      if (window.lucide) window.lucide.createIcons();
    } catch (err) {
      showToast('AI breakdown failed: ' + err.message, 'error');
    }

    aiBtn.disabled = false;
    aiBtn.innerHTML = '<i data-lucide="sparkles" style="width:14px;height:14px;"></i> AI: Break into subtasks';
    if (window.lucide) window.lucide.createIcons();
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

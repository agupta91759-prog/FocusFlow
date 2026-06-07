// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Notes Page
// Rich notes with AI summarization, flashcard/quiz generation
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { summarizeText, generateFlashcards, generateQuiz } from '../api.js';
import { awardXP, checkBadges, XP_VALUES } from '../services/GamificationService.js';
import { showToast } from '../components/Confetti.js';
import { navigate } from '../router.js';

let activeNoteId = null;
let autoSaveTimer = null;

export default async function NotesPage(container) {
  const state = getState();

  container.innerHTML = `
    <div class="page" style="max-width: 1400px;">
      <div class="page-header">
        <h1 class="page-title"><i data-lucide="file-text"></i> Notes</h1>
        <p class="page-subtitle">Capture ideas, summarize with AI, convert to flashcards & quizzes</p>
      </div>

      <div class="notes-layout">
        <div class="notes-sidebar">
          <div class="notes-sidebar-header">
            <button class="btn btn-primary btn-sm" id="new-note-btn" style="width:100%;"><i data-lucide="plus" style="width:14px;height:14px;"></i> New Note</button>
            <input class="input input-search mt-3" id="note-search" placeholder="Search notes..." style="font-size: var(--text-xs); padding: var(--space-2) var(--space-3) var(--space-2) var(--space-8);" />
          </div>
          <div class="notes-list" id="notes-list"></div>
        </div>

        <div class="note-editor" id="note-editor">
          <div class="note-editor-toolbar">
            <input class="input" id="note-title-input" placeholder="Note title..." style="border:none;background:transparent;font-size:var(--text-lg);font-weight:700;padding:var(--space-1);font-family:var(--font-display);" />
          </div>
          <div class="note-editor-toolbar" style="border-bottom: 1px solid var(--border); gap: var(--space-1);">
            <button class="btn btn-sm btn-ghost" id="ai-summarize"><i data-lucide="sparkles" style="width:14px;height:14px;"></i> Summarize</button>
            <button class="btn btn-sm btn-ghost" id="ai-flashcards"><i data-lucide="layers" style="width:14px;height:14px;"></i> → Flashcards</button>
            <button class="btn btn-sm btn-ghost" id="ai-quiz"><i data-lucide="brain" style="width:14px;height:14px;"></i> → Quiz</button>
            <div class="flex-1"></div>
            <button class="btn btn-sm btn-ghost" id="delete-note" style="color: var(--danger);"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>
          </div>
          <div class="note-editor-content">
            <textarea class="note-editor-textarea" id="note-content" placeholder="Start writing your notes here...&#10;&#10;Tips:&#10;• Write your study notes or ideas&#10;• Click 'Summarize' to get an AI summary&#10;• Convert to flashcards or quizzes instantly"></textarea>
          </div>
          <div class="note-editor-footer">
            <span id="note-word-count">0 words</span>
            <span id="note-saved-status">Ready</span>
          </div>
        </div>
      </div>

      <!-- AI Summary Modal -->
      <div class="modal-overlay" id="summary-modal" style="display:none;">
        <div class="modal" style="max-width:640px;">
          <div class="modal-header">
            <h3 class="modal-title">✨ AI Summary</h3>
            <button class="modal-close" id="summary-close"><i data-lucide="x"></i></button>
          </div>
          <div id="summary-content" style="line-height:1.8;font-size:var(--text-sm);white-space:pre-wrap;"></div>
          <div class="modal-actions">
            <button class="btn btn-ghost" id="summary-close-2">Close</button>
            <button class="btn btn-primary" id="summary-add">Add to Note</button>
          </div>
        </div>
      </div>
    </div>
  `;

  renderNotesList(state);
  if (state.notes.length > 0) {
    selectNote(state.notes[0].id);
  }
  setupNotesEvents(container);
}

function renderNotesList(state, filter = '') {
  const listEl = document.getElementById('notes-list');
  if (!listEl) return;

  let notes = state.notes;
  if (filter) {
    const f = filter.toLowerCase();
    notes = notes.filter(n => n.title.toLowerCase().includes(f) || n.content.toLowerCase().includes(f));
  }

  if (notes.length === 0) {
    listEl.innerHTML = `<div class="empty-state" style="padding:var(--space-8);"><p class="text-muted" style="font-size:var(--text-xs);">${filter ? 'No matching notes' : 'Create your first note!'}</p></div>`;
    return;
  }

  listEl.innerHTML = notes.map(note => `
    <div class="note-item ${note.id === activeNoteId ? 'active' : ''}" data-id="${note.id}">
      <div class="note-item-title">${escapeHtml(note.title || 'Untitled')}</div>
      <div class="note-item-preview">${escapeHtml(note.content.slice(0, 80))}</div>
      <div class="note-item-date">${new Date(note.updatedAt).toLocaleDateString()}</div>
    </div>
  `).join('');

  listEl.querySelectorAll('.note-item').forEach(item => {
    item.addEventListener('click', () => selectNote(item.dataset.id));
  });
}

function selectNote(noteId) {
  const state = getState();
  const note = state.notes.find(n => n.id === noteId);
  if (!note) return;

  activeNoteId = noteId;
  const titleInput = document.getElementById('note-title-input');
  const contentEl = document.getElementById('note-content');
  if (titleInput) titleInput.value = note.title;
  if (contentEl) contentEl.value = note.content;
  updateWordCount(note.content);
  renderNotesList(state);
}

function saveCurrentNote() {
  if (!activeNoteId) return;
  const titleInput = document.getElementById('note-title-input');
  const contentEl = document.getElementById('note-content');
  if (!titleInput || !contentEl) return;

  updateState(s => {
    const note = s.notes.find(n => n.id === activeNoteId);
    if (note) {
      note.title = titleInput.value || 'Untitled';
      note.content = contentEl.value;
      note.updatedAt = new Date().toISOString();
    }
  });

  const statusEl = document.getElementById('note-saved-status');
  if (statusEl) statusEl.textContent = 'Saved ✓';

  renderNotesList(getState());
}

function updateWordCount(text) {
  const el = document.getElementById('note-word-count');
  if (el) {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    el.textContent = `${words} word${words !== 1 ? 's' : ''}`;
  }
}

function setupNotesEvents(container) {
  // New note
  container.querySelector('#new-note-btn').addEventListener('click', () => {
    const note = {
      id: 'note_' + Date.now(),
      title: 'Untitled Note',
      content: '',
      tags: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    updateState(s => { s.notes.unshift(note); });
    selectNote(note.id);
    awardXP(XP_VALUES.noteCreate, 'note');
    checkBadges();
    showToast('📝 New note created!', 'success');
  });

  // Auto-save on type
  const contentEl = container.querySelector('#note-content');
  const titleInput = container.querySelector('#note-title-input');

  [contentEl, titleInput].forEach(el => {
    el.addEventListener('input', () => {
      const statusEl = document.getElementById('note-saved-status');
      if (statusEl) statusEl.textContent = 'Saving...';
      updateWordCount(contentEl.value);
      clearTimeout(autoSaveTimer);
      autoSaveTimer = setTimeout(saveCurrentNote, 800);
    });
  });

  // Search
  container.querySelector('#note-search').addEventListener('input', e => {
    renderNotesList(getState(), e.target.value);
  });

  // Delete note
  container.querySelector('#delete-note').addEventListener('click', () => {
    if (!activeNoteId) return;
    updateState(s => { s.notes = s.notes.filter(n => n.id !== activeNoteId); });
    activeNoteId = null;
    const state = getState();
    if (state.notes.length > 0) selectNote(state.notes[0].id);
    else {
      document.getElementById('note-title-input').value = '';
      document.getElementById('note-content').value = '';
    }
    renderNotesList(state);
    showToast('Note deleted', 'info');
  });

  // AI Summarize
  container.querySelector('#ai-summarize').addEventListener('click', async () => {
    const text = contentEl.value.trim();
    if (!text || text.length < 30) { showToast('Write more content to summarize', 'warning'); return; }

    const btn = container.querySelector('#ai-summarize');
    btn.disabled = true;
    btn.innerHTML = '<span class="animate-spin" style="display:inline-block;">✨</span> Summarizing...';

    try {
      const { summary } = await summarizeText(text);
      const modal = container.querySelector('#summary-modal');
      document.getElementById('summary-content').textContent = summary;
      modal.style.display = 'flex';
      awardXP(XP_VALUES.noteSummarize, 'summarize');
    } catch (err) {
      showToast('Summarization failed: ' + err.message, 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="sparkles" style="width:14px;height:14px;"></i> Summarize';
    if (window.lucide) window.lucide.createIcons();
  });

  // Summary modal controls
  container.querySelector('#summary-close').addEventListener('click', () => { container.querySelector('#summary-modal').style.display = 'none'; });
  container.querySelector('#summary-close-2').addEventListener('click', () => { container.querySelector('#summary-modal').style.display = 'none'; });
  container.querySelector('#summary-add').addEventListener('click', () => {
    const summary = document.getElementById('summary-content').textContent;
    contentEl.value += '\n\n--- AI Summary ---\n' + summary;
    saveCurrentNote();
    container.querySelector('#summary-modal').style.display = 'none';
    showToast('Summary added to note!', 'success');
  });

  // AI → Flashcards
  container.querySelector('#ai-flashcards').addEventListener('click', async () => {
    const text = contentEl.value.trim();
    if (!text || text.length < 30) { showToast('Write more content to generate flashcards', 'warning'); return; }

    const btn = container.querySelector('#ai-flashcards');
    btn.disabled = true;
    btn.innerHTML = '<span class="animate-spin" style="display:inline-block;">🃏</span> Generating...';

    try {
      const { flashcards } = await generateFlashcards(text, 5);
      const deck = {
        id: 'deck_' + Date.now(),
        name: document.getElementById('note-title-input').value || 'From Notes',
        cards: flashcards.map((c, i) => ({
          id: 'card_' + Date.now() + '_' + i,
          front: c.front,
          back: c.back,
          ease: 2.5,
          interval: 0,
          nextReview: new Date().toISOString(),
          reviews: 0,
        })),
        createdAt: new Date().toISOString(),
      };
      updateState(s => { s.flashcardDecks.push(deck); });
      showToast(`🃏 ${flashcards.length} flashcards created! Go to Flashcards to study.`, 'success');
      checkBadges();
    } catch (err) {
      showToast('Flashcard generation failed: ' + err.message, 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="layers" style="width:14px;height:14px;"></i> → Flashcards';
    if (window.lucide) window.lucide.createIcons();
  });

  // AI → Quiz
  container.querySelector('#ai-quiz').addEventListener('click', async () => {
    const text = contentEl.value.trim();
    if (!text || text.length < 30) { showToast('Write more content to generate a quiz', 'warning'); return; }

    const btn = container.querySelector('#ai-quiz');
    btn.disabled = true;
    btn.innerHTML = '<span class="animate-spin" style="display:inline-block;">🧠</span> Generating...';

    try {
      const { questions } = await generateQuiz(text, 5, 'medium');
      // Store quiz data temporarily for the Quiz page
      sessionStorage.setItem('focusflow_temp_quiz', JSON.stringify({
        questions,
        source: document.getElementById('note-title-input').value || 'Notes',
        generatedAt: new Date().toISOString(),
      }));
      showToast('🧠 Quiz ready! Redirecting...', 'success');
      setTimeout(() => navigate('#/quiz'), 800);
    } catch (err) {
      showToast('Quiz generation failed: ' + err.message, 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="brain" style="width:14px;height:14px;"></i> → Quiz';
    if (window.lucide) window.lucide.createIcons();
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Mentor Chat Page
// Conversational AI mentor with context-aware responses
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { chatWithMentor } from '../api.js';
import { awardXP, XP_VALUES } from '../services/GamificationService.js';
import { showToast } from '../components/Confetti.js';

export default async function MentorPage(container) {
  const state = getState();
  const history = state.mentor.conversationHistory || [];

  container.innerHTML = `
    <div class="page" style="padding-bottom: 0; max-width: 900px; height: calc(100vh - 0px); display: flex; flex-direction: column;">
      <div class="page-header" style="flex-shrink: 0;">
        <h1 class="page-title"><i data-lucide="bot"></i> AI Mentor</h1>
        <p class="page-subtitle">Your personal productivity coach powered by AI</p>
      </div>

      <div class="chat-layout flex-1" style="overflow: hidden; background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-xl);">
        <div class="chat-chips" style="border-bottom: 1px solid var(--border); flex-shrink: 0;">
          <button class="chip quick-chip" data-msg="Motivate me! I need a productivity boost.">🚀 Motivate me</button>
          <button class="chip quick-chip" data-msg="Give me study tips based on my current progress.">📚 Study tips</button>
          <button class="chip quick-chip" data-msg="Review my productivity and suggest improvements.">📊 Review progress</button>
          <button class="chip quick-chip" data-msg="How should I plan my study session today?">📅 Plan my day</button>
          <button class="chip quick-chip" data-msg="I'm feeling stuck and unmotivated. Help me get back on track.">😔 Feeling stuck</button>
        </div>
        
        <div class="chat-messages" id="chat-messages">
          ${history.length === 0 ? `
            <div class="flex-col items-center justify-center" style="display:flex;flex:1;text-align:center;padding:var(--space-8);">
              <div style="font-size: 3rem;" class="animate-float">🤖</div>
              <h3 class="font-display font-bold mt-4" style="font-size: var(--text-lg);">Hey ${state.user.name}! 👋</h3>
              <p class="text-secondary mt-2" style="font-size: var(--text-sm); max-width: 400px;">
                I'm your AI mentor. Ask me anything about productivity, studying, or just chat when you need motivation!
              </p>
            </div>
          ` : history.map(msg => renderMessage(msg.role, msg.text)).join('')}
        </div>

        <div class="chat-input-area">
          <textarea class="chat-input" id="mentor-input" placeholder="Ask your mentor anything..." rows="1"></textarea>
          <button class="chat-send-btn" id="mentor-send" title="Send">
            <i data-lucide="send" style="width:18px;height:18px;"></i>
          </button>
        </div>
      </div>
    </div>
  `;

  scrollToBottom();
  setupMentorEvents(container);
}

function renderMessage(role, text) {
  if (role === 'user') {
    return `
      <div class="chat-message user">
        <div class="chat-bubble user">${escapeHtml(text)}</div>
      </div>
    `;
  } else {
    return `
      <div class="chat-message">
        <div class="avatar avatar-sm" style="flex-shrink:0;background:var(--gradient-accent);color:var(--text-inverse);font-size:var(--text-sm);">🤖</div>
        <div class="chat-bubble ai">${formatAIResponse(text)}</div>
      </div>
    `;
  }
}

function formatAIResponse(text) {
  // Basic markdown-like formatting
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

function addMessage(role, text) {
  const messagesEl = document.getElementById('chat-messages');
  if (!messagesEl) return;

  // Remove welcome message if present
  const welcome = messagesEl.querySelector('.flex-col');
  if (welcome) welcome.remove();

  messagesEl.insertAdjacentHTML('beforeend', renderMessage(role, text));
  scrollToBottom();
}

function addTypingIndicator() {
  const messagesEl = document.getElementById('chat-messages');
  if (!messagesEl) return;

  const indicator = document.createElement('div');
  indicator.id = 'typing-indicator';
  indicator.className = 'chat-message';
  indicator.innerHTML = `
    <div class="avatar avatar-sm" style="flex-shrink:0;background:var(--gradient-accent);color:var(--text-inverse);font-size:var(--text-sm);">🤖</div>
    <div class="chat-bubble ai" style="display:flex;gap:4px;padding:var(--space-3) var(--space-5);">
      <span class="animate-bounce" style="animation-delay:0ms;font-size:1.2rem;">·</span>
      <span class="animate-bounce" style="animation-delay:150ms;font-size:1.2rem;">·</span>
      <span class="animate-bounce" style="animation-delay:300ms;font-size:1.2rem;">·</span>
    </div>
  `;
  messagesEl.appendChild(indicator);
  scrollToBottom();
}

function removeTypingIndicator() {
  const indicator = document.getElementById('typing-indicator');
  if (indicator) indicator.remove();
}

function scrollToBottom() {
  const messagesEl = document.getElementById('chat-messages');
  if (messagesEl) {
    setTimeout(() => { messagesEl.scrollTop = messagesEl.scrollHeight; }, 50);
  }
}

async function sendMessage(text) {
  if (!text.trim()) return;

  const state = getState();
  addMessage('user', text);

  // Save to history
  const history = state.mentor.conversationHistory || [];
  history.push({ role: 'user', text });

  addTypingIndicator();

  const sendBtn = document.getElementById('mentor-send');
  const inputEl = document.getElementById('mentor-input');
  if (sendBtn) sendBtn.disabled = true;
  if (inputEl) inputEl.disabled = true;

  try {
    const apiHistory = history.slice(-10).map(h => ({
      role: h.role === 'user' ? 'user' : 'model',
      text: h.text,
    }));

    const userData = {
      level: state.user.level,
      xp: state.user.xp,
      streak: state.streaks.current,
      tasksToday: state.tasks.filter(t => t.status === 'done' && t.completedDate === new Date().toISOString().split('T')[0]).length,
      pomodorosToday: state.pomodoro.todaySessions,
      mood: state.user.mood,
    };

    const { reply } = await chatWithMentor(text, apiHistory.slice(0, -1), userData);

    removeTypingIndicator();
    addMessage('model', reply);

    history.push({ role: 'model', text: reply });
    updateState(s => { s.mentor.conversationHistory = history.slice(-50); });

    awardXP(XP_VALUES.mentorChat, 'mentor');
  } catch (err) {
    removeTypingIndicator();
    addMessage('model', "Hmm, I'm having trouble connecting right now. Let's try again in a moment! 🔄");
    showToast('Mentor connection failed', 'error');
  }

  if (sendBtn) sendBtn.disabled = false;
  if (inputEl) { inputEl.disabled = false; inputEl.focus(); }
}

function setupMentorEvents(container) {
  const input = container.querySelector('#mentor-input');
  const sendBtn = container.querySelector('#mentor-send');

  sendBtn.addEventListener('click', () => {
    sendMessage(input.value);
    input.value = '';
    input.style.height = 'auto';
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input.value);
      input.value = '';
      input.style.height = 'auto';
    }
  });

  // Auto-resize textarea
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  });

  // Quick chips
  container.querySelectorAll('.quick-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const msg = chip.dataset.msg;
      input.value = msg;
      sendMessage(msg);
      input.value = '';
    });
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

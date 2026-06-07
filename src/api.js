// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — API Client
// Fetch wrapper for all backend API calls
// ═══════════════════════════════════════════════════════════════

const BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? `http://${window.location.hostname}:3001/api`
  : '/api';

async function request(endpoint, options = {}) {
  const { method = 'GET', body, timeout = 30000 } = options;
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const fetchOptions = {
      method,
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
    };
    
    if (body) {
      fetchOptions.body = JSON.stringify(body);
    }
    
    const res = await fetch(`${BASE_URL}${endpoint}`, fetchOptions);
    clearTimeout(timeoutId);
    
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || `Request failed: ${res.status}`);
    }
    
    return await res.json();
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Request timed out');
    }
    throw err;
  }
}

// ── AI Endpoints ──

export async function chatWithMentor(message, history = [], userData = {}) {
  return request('/ai/chat', {
    method: 'POST',
    body: { message, history, userData },
    timeout: 45000,
  });
}

export async function summarizeText(text, style = 'concise') {
  return request('/ai/summarize', {
    method: 'POST',
    body: { text, style },
    timeout: 30000,
  });
}

export async function generateFlashcards(text, count = 5) {
  return request('/ai/flashcards', {
    method: 'POST',
    body: { text, count },
    timeout: 30000,
  });
}

export async function rephraseFlashcard(front, back, mode = 'rephrase') {
  return request('/ai/rephrase', {
    method: 'POST',
    body: { front, back, mode },
    timeout: 20000,
  });
}

export async function generateQuiz(text, count = 5, difficulty = 'medium', types = ['mcq', 'truefalse']) {
  return request('/ai/quiz', {
    method: 'POST',
    body: { text, count, difficulty, types },
    timeout: 30000,
  });
}

export async function breakdownTask(task, context = '') {
  return request('/ai/breakdown', {
    method: 'POST',
    body: { task, context },
    timeout: 20000,
  });
}

export async function getDailyTheme(userData = {}) {
  return request('/ai/daily-theme', {
    method: 'POST',
    body: { userData },
    timeout: 15000,
  });
}

export async function getMotivationalNudge(userData = {}, context = 'general') {
  return request('/ai/nudge', {
    method: 'POST',
    body: { userData, context },
    timeout: 15000,
  });
}

export async function getBreakSuggestion(sessionCount, timeOfDay, totalMinutes, mood = 'neutral') {
  return request('/ai/break-suggestion', {
    method: 'POST',
    body: { sessionCount, timeOfDay, totalMinutes, mood },
    timeout: 15000,
  });
}

// ── Data Persistence ──

export async function saveDataToServer(key, data) {
  return request(`/data/${key}`, {
    method: 'POST',
    body: data,
  });
}

export async function loadDataFromServer(key) {
  return request(`/data/${key}`);
}

// ── Health Check ──

export async function healthCheck() {
  return request('/health');
}

// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — State Store
// Reactive state management with LocalStorage persistence
// ═══════════════════════════════════════════════════════════════

const STORAGE_KEY = 'focusflow_data';
const SAVE_DEBOUNCE = 500;

let saveTimeout = null;

// Default state
function getDefaultState() {
  const today = new Date().toISOString().split('T')[0];
  return {
    user: {
      name: 'Explorer',
      level: 1,
      xp: 0,
      xpToNext: 100,
      totalXp: 0,
      streak: 0,
      lastActiveDate: today,
      avatarStyle: { bg: 'gradient-primary', emoji: '🚀' },
      unlockedItems: ['default'],
      achievements: [],
      mood: null,
      energy: null,
      moodHistory: [],
      joinDate: today,
    },
    tasks: [],
    notes: [],
    flashcardDecks: [],
    quizHistory: [],
    pomodoro: {
      workMinutes: 25,
      shortBreak: 5,
      longBreak: 15,
      sessionsBeforeLong: 4,
      totalSessions: 0,
      totalFocusMinutes: 0,
      todaySessions: 0,
      todayFocusMinutes: 0,
      lastSessionDate: null,
    },
    streaks: {
      current: 0,
      best: 0,
      history: {}, // { 'YYYY-MM-DD': true }
    },
    gamification: {
      badges: [],
      dailyXpLog: {}, // { 'YYYY-MM-DD': amount }
    },
    settings: {
      theme: 'dark',
      notifications: true,
      soundEnabled: true,
      pomodoroWork: 25,
      pomodoroBreak: 5,
    },
    mentor: {
      conversationHistory: [],
    },
    analytics: {
      taskCompletionHistory: {}, // { 'YYYY-MM-DD': count }
      studyTimeHistory: {}, // { 'YYYY-MM-DD': minutes }
    },
  };
}

// Load from localStorage
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Deep merge with defaults to handle new fields
      return deepMerge(getDefaultState(), parsed);
    }
  } catch (e) {
    console.warn('Failed to load state:', e);
  }
  return getDefaultState();
}

function deepMerge(target, source) {
  const result = { ...target };
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(target[key] || {}, source[key]);
    } else {
      result[key] = source[key];
    }
  }
  return result;
}

// Save to localStorage (debounced)
function persistState(state) {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Failed to save state:', e);
    }
  }, SAVE_DEBOUNCE);
}

// Subscribers
const subscribers = new Set();

// Create reactive store
const rawState = loadState();

const store = new Proxy(rawState, {
  set(target, key, value) {
    target[key] = value;
    persistState(target);
    notifySubscribers();
    return true;
  },
  get(target, key) {
    return target[key];
  }
});

function notifySubscribers() {
  subscribers.forEach(fn => {
    try { fn(store); } catch (e) { console.error('Subscriber error:', e); }
  });
}

// Public API
export function getState() {
  return store;
}

export function setState(path, value) {
  const keys = path.split('.');
  let obj = store;
  for (let i = 0; i < keys.length - 1; i++) {
    obj = obj[keys[i]];
  }
  obj[keys[keys.length - 1]] = value;
  persistState(store);
  notifySubscribers();
}

export function updateState(updater) {
  updater(store);
  persistState(store);
  notifySubscribers();
}

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function resetState() {
  const defaults = getDefaultState();
  Object.keys(defaults).forEach(key => {
    store[key] = defaults[key];
  });
  persistState(store);
  notifySubscribers();
}

// ── Streak Management ──
export function checkAndUpdateStreak() {
  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
  
  if (store.user.lastActiveDate === today) return; // Already active today
  
  if (store.user.lastActiveDate === yesterday) {
    // Consecutive day
    store.streaks.current += 1;
    store.user.streak = store.streaks.current;
  } else if (store.user.lastActiveDate !== today) {
    // Streak broken
    store.streaks.current = 1;
    store.user.streak = 1;
  }
  
  if (store.streaks.current > store.streaks.best) {
    store.streaks.best = store.streaks.current;
  }
  
  store.streaks.history[today] = true;
  store.user.lastActiveDate = today;
  
  // Reset daily counters
  store.pomodoro.todaySessions = 0;
  store.pomodoro.todayFocusMinutes = 0;
  
  persistState(store);
  notifySubscribers();
}

// ── XP System ──
export function addXP(amount, source = 'general') {
  const today = new Date().toISOString().split('T')[0];
  
  store.user.xp += amount;
  store.user.totalXp += amount;
  
  // Daily XP log
  store.gamification.dailyXpLog[today] = (store.gamification.dailyXpLog[today] || 0) + amount;
  
  // Level up check
  while (store.user.xp >= store.user.xpToNext) {
    store.user.xp -= store.user.xpToNext;
    store.user.level += 1;
    store.user.xpToNext = Math.floor(100 * Math.pow(1.5, store.user.level - 1));
    
    // Dispatch level up event
    window.dispatchEvent(new CustomEvent('focusflow:levelup', { 
      detail: { level: store.user.level } 
    }));
  }
  
  // Dispatch XP event
  window.dispatchEvent(new CustomEvent('focusflow:xp', { 
    detail: { amount, source } 
  }));
  
  persistState(store);
  notifySubscribers();
}

export default store;

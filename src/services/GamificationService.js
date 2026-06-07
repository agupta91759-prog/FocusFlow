// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Gamification Service
// XP, levels, badges, achievements, streak rewards
// ═══════════════════════════════════════════════════════════════

import { getState, addXP, updateState } from '../store.js';
import { showXPPopup, showToast, triggerConfetti } from '../components/Confetti.js';

// XP values for different actions
export const XP_VALUES = {
  taskComplete: 25,
  taskCreate: 5,
  noteCreate: 10,
  noteSummarize: 15,
  flashcardStudy: 10,
  flashcardDeckComplete: 50,
  quizComplete: 30,
  quizPerfect: 75,
  pomodoroComplete: 20,
  streakDay: 15,
  moodLog: 5,
  mentorChat: 5,
  dailyLogin: 10,
};

// Badge definitions
export const BADGES = [
  { id: 'first_task', name: 'First Step', emoji: '👣', desc: 'Complete your first task', condition: s => s.analytics.taskCompletionHistory && Object.values(s.analytics.taskCompletionHistory).reduce((a,b) => a+b, 0) >= 1 },
  { id: 'task_10', name: 'Task Master', emoji: '✅', desc: 'Complete 10 tasks', condition: s => countAllTasks(s, 'done') >= 10 },
  { id: 'task_50', name: 'Productivity Pro', emoji: '🏆', desc: 'Complete 50 tasks', condition: s => countAllTasks(s, 'done') >= 50 },
  { id: 'streak_3', name: 'On Fire', emoji: '🔥', desc: '3-day streak', condition: s => s.streaks.current >= 3 },
  { id: 'streak_7', name: 'Week Warrior', emoji: '⚡', desc: '7-day streak', condition: s => s.streaks.current >= 7 },
  { id: 'streak_30', name: 'Monthly Master', emoji: '🌟', desc: '30-day streak', condition: s => s.streaks.current >= 30 },
  { id: 'level_5', name: 'Rising Star', emoji: '⭐', desc: 'Reach level 5', condition: s => s.user.level >= 5 },
  { id: 'level_10', name: 'Veteran', emoji: '🎖️', desc: 'Reach level 10', condition: s => s.user.level >= 10 },
  { id: 'pomodoro_1', name: 'Focus Starter', emoji: '🍅', desc: 'Complete first Pomodoro', condition: s => s.pomodoro.totalSessions >= 1 },
  { id: 'pomodoro_10', name: 'Deep Focus', emoji: '🧠', desc: 'Complete 10 Pomodoro sessions', condition: s => s.pomodoro.totalSessions >= 10 },
  { id: 'pomodoro_50', name: 'Zen Master', emoji: '🧘', desc: 'Complete 50 Pomodoro sessions', condition: s => s.pomodoro.totalSessions >= 50 },
  { id: 'notes_5', name: 'Note Taker', emoji: '📝', desc: 'Create 5 notes', condition: s => s.notes.length >= 5 },
  { id: 'flashcard_deck', name: 'Card Collector', emoji: '🃏', desc: 'Create first flashcard deck', condition: s => s.flashcardDecks.length >= 1 },
  { id: 'quiz_ace', name: 'Quiz Ace', emoji: '🎯', desc: 'Score 100% on a quiz', condition: s => s.quizHistory.some(q => q.score === q.total) },
  { id: 'xp_1000', name: 'XP Hunter', emoji: '💰', desc: 'Earn 1,000 XP', condition: s => s.user.totalXp >= 1000 },
  { id: 'xp_5000', name: 'XP Legend', emoji: '💎', desc: 'Earn 5,000 XP', condition: s => s.user.totalXp >= 5000 },
];

function countAllTasks(state, status) {
  return state.tasks.filter(t => t.status === status).length;
}

// Award XP with visual feedback
export function awardXP(amount, source) {
  addXP(amount, source);
  showXPPopup(amount);
  showToast(`+${amount} XP earned!`, 'xp');
}

// Check for new badges
export function checkBadges() {
  const state = getState();
  const earned = state.gamification.badges || [];
  let newBadges = [];
  
  BADGES.forEach(badge => {
    if (!earned.includes(badge.id) && badge.condition(state)) {
      newBadges.push(badge);
    }
  });
  
  if (newBadges.length > 0) {
    updateState(s => {
      s.gamification.badges = [...earned, ...newBadges.map(b => b.id)];
    });
    
    // Show notifications for each new badge
    newBadges.forEach((badge, i) => {
      setTimeout(() => {
        showToast(`${badge.emoji} Badge unlocked: ${badge.name}!`, 'success');
        if (i === 0) triggerConfetti();
      }, i * 1500);
    });
  }
  
  return newBadges;
}

// Get user's earned badges
export function getEarnedBadges() {
  const state = getState();
  const earned = state.gamification.badges || [];
  return BADGES.filter(b => earned.includes(b.id));
}

// Get unearned badges
export function getLockedBadges() {
  const state = getState();
  const earned = state.gamification.badges || [];
  return BADGES.filter(b => !earned.includes(b.id));
}

// Get level title
export function getLevelTitle(level) {
  const titles = [
    'Novice Explorer', 'Curious Mind', 'Learning Padawan', 'Focus Apprentice',
    'Rising Star', 'Knowledge Seeker', 'Study Knight', 'Wisdom Sage',
    'Productivity Master', 'Zen Guru', 'Focus Legend', 'Enlightened One',
    'Grand Master', 'Cosmic Scholar', 'Infinite Mind'
  ];
  return titles[Math.min(level - 1, titles.length - 1)] || 'Transcendent';
}

// Get avatar unlocks based on level
export function getAvatarUnlocks(level) {
  const unlocks = [
    { level: 1, items: ['🚀', '😊', '🎯'] },
    { level: 3, items: ['🦊', '🐱', '🎨'] },
    { level: 5, items: ['🦁', '🐉', '⚡'] },
    { level: 8, items: ['🦅', '🌟', '💎'] },
    { level: 10, items: ['👑', '🔮', '🌈'] },
    { level: 15, items: ['🏆', '✨', '🎭'] },
  ];
  
  return unlocks.filter(u => u.level <= level).flatMap(u => u.items);
}

// Daily check-in reward
export function dailyCheckIn() {
  const state = getState();
  const today = new Date().toISOString().split('T')[0];
  
  if (state.gamification.dailyXpLog[today]) return false; // Already checked in
  
  awardXP(XP_VALUES.dailyLogin, 'daily_login');
  checkBadges();
  return true;
}

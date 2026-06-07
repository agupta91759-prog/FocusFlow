// ═══════════════════════════════════════════════════════════════
// FocusFlow AI — Flashcards Page
// Spaced repetition, AI rephrase/expand, 3D flip animation
// ═══════════════════════════════════════════════════════════════

import { getState, updateState } from '../store.js';
import { rephraseFlashcard, generateFlashcards } from '../api.js';
import { awardXP, checkBadges, XP_VALUES } from '../services/GamificationService.js';
import { showToast, triggerConfetti } from '../components/Confetti.js';

let currentDeckId = null;
let currentCardIndex = 0;
let isFlipped = false;
let studyMode = false;

export default async function FlashcardsPage(container) {
  const state = getState();

  container.innerHTML = `
    <div class="page">
      <div class="page-header">
        <h1 class="page-title"><i data-lucide="layers"></i> Smart Flashcards</h1>
        <p class="page-subtitle">AI-powered spaced repetition for effective learning</p>
        <div class="page-actions">
          <button class="btn btn-primary" id="create-deck-btn"><i data-lucide="plus" style="width:16px;height:16px;"></i> New Deck</button>
          <button class="btn btn-ghost" id="gen-from-text-btn"><i data-lucide="sparkles" style="width:16px;height:16px;"></i> Generate from Text</button>
        </div>
      </div>

      <div id="decks-view">
        <div class="grid grid-auto" id="decks-grid"></div>
      </div>

      <div id="study-view" style="display:none;">
        <div class="flex items-center justify-between mb-6">
          <button class="btn btn-ghost" id="back-to-decks"><i data-lucide="arrow-left" style="width:16px;height:16px;"></i> Back to Decks</button>
          <div class="flex items-center gap-3">
            <span class="text-muted" style="font-size:var(--text-sm);" id="card-progress">1 / 5</span>
            <div class="progress-bar" style="width:200px;">
              <div class="progress-fill" id="study-progress" style="width:20%;"></div>
            </div>
          </div>
        </div>

        <div class="flashcard-container" id="flashcard-container">
          <div class="flashcard" id="flashcard">
            <div class="flashcard-face flashcard-front">
              <div class="flashcard-label">QUESTION</div>
              <div class="flashcard-text" id="card-front">Loading...</div>
              <div class="flashcard-hint">Click to reveal answer</div>
            </div>
            <div class="flashcard-face flashcard-back">
              <div class="flashcard-label">ANSWER</div>
              <div class="flashcard-text" id="card-back">Loading...</div>
              <div class="flashcard-hint">Rate your confidence below</div>
            </div>
          </div>
        </div>

        <div class="flex justify-center gap-3 mt-8" id="difficulty-btns" style="display:none;">
          <button class="btn btn-ghost" data-diff="hard" style="border-color: var(--danger); color: var(--danger);">😓 Hard</button>
          <button class="btn btn-ghost" data-diff="medium" style="border-color: var(--warning); color: var(--warning);">🤔 Medium</button>
          <button class="btn btn-ghost" data-diff="easy" style="border-color: var(--success); color: var(--success);">😊 Easy</button>
        </div>

        <div class="flex justify-center gap-3 mt-4">
          <button class="btn btn-sm btn-ghost" id="ai-rephrase"><i data-lucide="refresh-cw" style="width:14px;height:14px;"></i> AI Rephrase</button>
          <button class="btn btn-sm btn-ghost" id="ai-expand"><i data-lucide="maximize" style="width:14px;height:14px;"></i> AI Expand</button>
        </div>
      </div>

      <!-- Create Deck Modal -->
      <div class="modal-overlay" id="deck-modal" style="display:none;">
        <div class="modal">
          <div class="modal-header">
            <h3 class="modal-title" id="deck-modal-title">New Deck</h3>
            <button class="modal-close" id="deck-modal-close"><i data-lucide="x"></i></button>
          </div>
          <div class="input-group mb-4">
            <label class="input-label">Deck Name</label>
            <input class="input" id="deck-name-input" placeholder="e.g., Biology Chapter 5" />
          </div>
          <div class="input-group mb-4">
            <label class="input-label">Add Card</label>
            <input class="input mb-2" id="card-front-input" placeholder="Front (question)" />
            <textarea class="input textarea" id="card-back-input" placeholder="Back (answer)" rows="2"></textarea>
          </div>
          <button class="btn btn-sm btn-ghost mb-4" id="add-card-to-deck"><i data-lucide="plus" style="width:14px;height:14px;"></i> Add Card</button>
          <div id="deck-cards-preview" class="mb-4"></div>
          <div class="modal-actions">
            <button class="btn btn-ghost" id="deck-modal-cancel">Cancel</button>
            <button class="btn btn-primary" id="deck-modal-save">Create Deck</button>
          </div>
        </div>
      </div>

      <!-- Generate from Text Modal -->
      <div class="modal-overlay" id="gen-modal" style="display:none;">
        <div class="modal" style="max-width:600px;">
          <div class="modal-header">
            <h3 class="modal-title">✨ Generate Flashcards from Text</h3>
            <button class="modal-close" id="gen-modal-close"><i data-lucide="x"></i></button>
          </div>
          <div class="input-group mb-4">
            <label class="input-label">Deck Name</label>
            <input class="input" id="gen-deck-name" placeholder="e.g., History Notes" />
          </div>
          <div class="input-group mb-4">
            <label class="input-label">Paste your text / notes</label>
            <textarea class="input textarea" id="gen-text" placeholder="Paste study material here..." rows="8"></textarea>
          </div>
          <div class="input-group mb-4">
            <label class="input-label">Number of cards</label>
            <select class="select" id="gen-count">
              <option value="3">3 cards</option>
              <option value="5" selected>5 cards</option>
              <option value="8">8 cards</option>
              <option value="10">10 cards</option>
            </select>
          </div>
          <div class="modal-actions">
            <button class="btn btn-ghost" id="gen-modal-cancel">Cancel</button>
            <button class="btn btn-primary" id="gen-modal-go">✨ Generate</button>
          </div>
        </div>
      </div>
    </div>
  `;

  renderDecks();
  setupFlashcardEvents(container);
}

function renderDecks() {
  const state = getState();
  const grid = document.getElementById('decks-grid');
  if (!grid) return;

  if (state.flashcardDecks.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1;">
        <div class="empty-state-icon">🃏</div>
        <h2 class="empty-state-title">No flashcard decks yet</h2>
        <p class="empty-state-text">Create a deck manually or generate one from your notes using AI!</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = state.flashcardDecks.map(deck => {
    const reviewed = deck.cards.filter(c => c.reviews > 0).length;
    const progress = deck.cards.length > 0 ? Math.round((reviewed / deck.cards.length) * 100) : 0;
    return `
      <div class="card-gradient" style="cursor:pointer;" data-deck="${deck.id}">
        <div class="card-header">
          <div class="card-title">${escapeHtml(deck.name)}</div>
          <button class="btn-icon" data-delete-deck="${deck.id}" title="Delete deck"><i data-lucide="trash-2" style="width:14px;height:14px;color:var(--text-muted);"></i></button>
        </div>
        <div class="text-muted mb-3" style="font-size:var(--text-sm);">${deck.cards.length} cards</div>
        <div class="progress-bar mb-2">
          <div class="progress-fill accent" style="width:${progress}%"></div>
        </div>
        <div class="flex justify-between" style="font-size:var(--text-xs);">
          <span class="text-muted">${reviewed}/${deck.cards.length} reviewed</span>
          <span class="text-accent">${progress}%</span>
        </div>
        <button class="btn btn-sm btn-primary mt-4" style="width:100%;" data-study="${deck.id}">Study Now</button>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('[data-study]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      startStudy(btn.dataset.study);
    });
  });

  grid.querySelectorAll('[data-delete-deck]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      updateState(s => { s.flashcardDecks = s.flashcardDecks.filter(d => d.id !== btn.dataset.deleteDeck); });
      renderDecks();
      showToast('Deck deleted', 'info');
      if (window.lucide) window.lucide.createIcons();
    });
  });

  if (window.lucide) window.lucide.createIcons();
}

function startStudy(deckId) {
  currentDeckId = deckId;
  currentCardIndex = 0;
  isFlipped = false;
  studyMode = true;

  document.getElementById('decks-view').style.display = 'none';
  document.getElementById('study-view').style.display = 'block';

  showCard();
}

function showCard() {
  const state = getState();
  const deck = state.flashcardDecks.find(d => d.id === currentDeckId);
  if (!deck || currentCardIndex >= deck.cards.length) {
    finishStudy();
    return;
  }

  const card = deck.cards[currentCardIndex];
  const flashcardEl = document.getElementById('flashcard');
  const frontEl = document.getElementById('card-front');
  const backEl = document.getElementById('card-back');

  if (flashcardEl) flashcardEl.classList.remove('flipped');
  if (frontEl) frontEl.textContent = card.front;
  if (backEl) backEl.textContent = card.back;

  document.getElementById('difficulty-btns').style.display = 'none';
  isFlipped = false;

  const progress = document.getElementById('study-progress');
  const progressText = document.getElementById('card-progress');
  if (progress) progress.style.width = `${((currentCardIndex + 1) / deck.cards.length) * 100}%`;
  if (progressText) progressText.textContent = `${currentCardIndex + 1} / ${deck.cards.length}`;
}

function flipCard() {
  const flashcardEl = document.getElementById('flashcard');
  if (!flashcardEl) return;

  isFlipped = !isFlipped;
  flashcardEl.classList.toggle('flipped', isFlipped);

  if (isFlipped) {
    document.getElementById('difficulty-btns').style.display = 'flex';
  }
}

function rateCard(difficulty) {
  const state = getState();
  const deck = state.flashcardDecks.find(d => d.id === currentDeckId);
  if (!deck) return;

  // SM-2 algorithm simplified
  const easeMap = { easy: 0.15, medium: 0, hard: -0.2 };
  updateState(s => {
    const d = s.flashcardDecks.find(d => d.id === currentDeckId);
    const card = d.cards[currentCardIndex];
    card.ease = Math.max(1.3, (card.ease || 2.5) + (easeMap[difficulty] || 0));
    card.interval = difficulty === 'easy' ? Math.max(1, (card.interval || 0) * card.ease + 1) : difficulty === 'hard' ? 0 : Math.max(1, (card.interval || 0) + 1);
    card.reviews = (card.reviews || 0) + 1;
    card.nextReview = new Date(Date.now() + card.interval * 86400000).toISOString();
  });

  currentCardIndex++;
  showCard();
}

function finishStudy() {
  const state = getState();
  const deck = state.flashcardDecks.find(d => d.id === currentDeckId);
  const cardCount = deck ? deck.cards.length : 0;

  document.getElementById('study-view').innerHTML = `
    <div class="flex-col items-center justify-center" style="display:flex;min-height:60vh;text-align:center;">
      <div style="font-size:4rem;" class="animate-bounce">🎉</div>
      <h2 class="font-display font-bold mt-4" style="font-size:var(--text-2xl);">Deck Complete!</h2>
      <p class="text-secondary mt-2">You reviewed ${cardCount} cards</p>
      <div class="badge badge-xp mt-3" style="font-size:var(--text-lg);padding:var(--space-2) var(--space-4);">+${XP_VALUES.flashcardDeckComplete} XP</div>
      <button class="btn btn-primary mt-6" id="finish-study-btn">Back to Decks</button>
    </div>
  `;

  awardXP(XP_VALUES.flashcardDeckComplete, 'flashcard_deck');
  triggerConfetti();
  checkBadges();

  document.getElementById('finish-study-btn').addEventListener('click', () => {
    studyMode = false;
    document.getElementById('study-view').style.display = 'none';
    document.getElementById('decks-view').style.display = 'block';
    renderDecks();
  });
}

function setupFlashcardEvents(container) {
  // Flip on click
  container.querySelector('#flashcard-container').addEventListener('click', flipCard);

  // Difficulty rating
  container.querySelectorAll('[data-diff]').forEach(btn => {
    btn.addEventListener('click', () => rateCard(btn.dataset.diff));
  });

  // Back to decks
  container.querySelector('#back-to-decks').addEventListener('click', () => {
    studyMode = false;
    document.getElementById('study-view').style.display = 'none';
    document.getElementById('decks-view').style.display = 'block';
    renderDecks();
  });

  // AI Rephrase
  container.querySelector('#ai-rephrase').addEventListener('click', async () => {
    const state = getState();
    const deck = state.flashcardDecks.find(d => d.id === currentDeckId);
    if (!deck) return;
    const card = deck.cards[currentCardIndex];

    const btn = container.querySelector('#ai-rephrase');
    btn.disabled = true;
    btn.innerHTML = '<span class="animate-spin" style="display:inline-block;">🔄</span> Rephrasing...';

    try {
      const result = await rephraseFlashcard(card.front, card.back, 'rephrase');
      updateState(s => {
        const d = s.flashcardDecks.find(d => d.id === currentDeckId);
        const c = d.cards[currentCardIndex];
        if (result.front) c.front = result.front;
        if (result.back) c.back = result.back;
      });
      showCard();
      showToast('Card rephrased!', 'success');
    } catch (err) {
      showToast('Rephrase failed', 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="refresh-cw" style="width:14px;height:14px;"></i> AI Rephrase';
    if (window.lucide) window.lucide.createIcons();
  });

  // AI Expand
  container.querySelector('#ai-expand').addEventListener('click', async () => {
    const state = getState();
    const deck = state.flashcardDecks.find(d => d.id === currentDeckId);
    if (!deck) return;
    const card = deck.cards[currentCardIndex];

    const btn = container.querySelector('#ai-expand');
    btn.disabled = true;
    btn.innerHTML = '<span class="animate-spin" style="display:inline-block;">📖</span> Expanding...';

    try {
      const result = await rephraseFlashcard(card.front, card.back, 'expand');
      updateState(s => {
        const d = s.flashcardDecks.find(d => d.id === currentDeckId);
        d.cards[currentCardIndex].back = result.back;
      });
      if (isFlipped) {
        document.getElementById('card-back').textContent = result.back;
      }
      showToast('Answer expanded!', 'success');
    } catch (err) {
      showToast('Expand failed', 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '<i data-lucide="maximize" style="width:14px;height:14px;"></i> AI Expand';
    if (window.lucide) window.lucide.createIcons();
  });

  // Create deck modal
  let tempCards = [];
  const deckModal = container.querySelector('#deck-modal');
  container.querySelector('#create-deck-btn').addEventListener('click', () => {
    tempCards = [];
    deckModal.style.display = 'flex';
    updateDeckPreview();
  });
  container.querySelector('#deck-modal-close').addEventListener('click', () => { deckModal.style.display = 'none'; });
  container.querySelector('#deck-modal-cancel').addEventListener('click', () => { deckModal.style.display = 'none'; });

  container.querySelector('#add-card-to-deck').addEventListener('click', () => {
    const front = container.querySelector('#card-front-input').value.trim();
    const back = container.querySelector('#card-back-input').value.trim();
    if (!front || !back) { showToast('Fill in both front and back', 'warning'); return; }
    tempCards.push({ front, back });
    container.querySelector('#card-front-input').value = '';
    container.querySelector('#card-back-input').value = '';
    updateDeckPreview();
  });

  function updateDeckPreview() {
    const preview = container.querySelector('#deck-cards-preview');
    if (tempCards.length === 0) { preview.innerHTML = '<p class="text-muted" style="font-size:var(--text-xs);">No cards added yet</p>'; return; }
    preview.innerHTML = tempCards.map((c, i) => `
      <div class="flex items-center gap-2 mb-2 card" style="padding:var(--space-2) var(--space-3);background:var(--bg-elevated);">
        <span class="badge badge-primary" style="font-size:10px;">${i+1}</span>
        <span class="flex-1 truncate" style="font-size:var(--text-xs);">${escapeHtml(c.front)}</span>
        <button class="btn-icon" onclick="this.closest('.card').remove()" style="padding:2px;"><i data-lucide="x" style="width:12px;height:12px;"></i></button>
      </div>
    `).join('');
    if (window.lucide) window.lucide.createIcons();
  }

  container.querySelector('#deck-modal-save').addEventListener('click', () => {
    const name = container.querySelector('#deck-name-input').value.trim();
    if (!name) { showToast('Enter a deck name', 'warning'); return; }
    if (tempCards.length === 0) { showToast('Add at least one card', 'warning'); return; }

    const deck = {
      id: 'deck_' + Date.now(),
      name,
      cards: tempCards.map((c, i) => ({
        id: 'card_' + Date.now() + '_' + i,
        front: c.front,
        back: c.back,
        ease: 2.5, interval: 0, nextReview: new Date().toISOString(), reviews: 0,
      })),
      createdAt: new Date().toISOString(),
    };
    updateState(s => { s.flashcardDecks.push(deck); });
    deckModal.style.display = 'none';
    renderDecks();
    awardXP(XP_VALUES.flashcardStudy, 'flashcard_create');
    checkBadges();
    showToast(`🃏 Deck "${name}" created with ${tempCards.length} cards!`, 'success');
  });

  // Generate from text modal
  const genModal = container.querySelector('#gen-modal');
  container.querySelector('#gen-from-text-btn').addEventListener('click', () => { genModal.style.display = 'flex'; });
  container.querySelector('#gen-modal-close').addEventListener('click', () => { genModal.style.display = 'none'; });
  container.querySelector('#gen-modal-cancel').addEventListener('click', () => { genModal.style.display = 'none'; });

  container.querySelector('#gen-modal-go').addEventListener('click', async () => {
    const text = container.querySelector('#gen-text').value.trim();
    const name = container.querySelector('#gen-deck-name').value.trim() || 'AI Generated';
    const count = parseInt(container.querySelector('#gen-count').value);

    if (!text || text.length < 30) { showToast('Paste more text to generate flashcards', 'warning'); return; }

    const btn = container.querySelector('#gen-modal-go');
    btn.disabled = true;
    btn.innerHTML = '<span class="animate-spin" style="display:inline-block;">✨</span> Generating...';

    try {
      const { flashcards } = await generateFlashcards(text, count);
      const deck = {
        id: 'deck_' + Date.now(),
        name,
        cards: flashcards.map((c, i) => ({
          id: 'card_' + Date.now() + '_' + i,
          front: c.front, back: c.back,
          ease: 2.5, interval: 0, nextReview: new Date().toISOString(), reviews: 0,
        })),
        createdAt: new Date().toISOString(),
      };
      updateState(s => { s.flashcardDecks.push(deck); });
      genModal.style.display = 'none';
      renderDecks();
      showToast(`✨ ${flashcards.length} AI flashcards generated!`, 'success');
      checkBadges();
    } catch (err) {
      showToast('Generation failed: ' + err.message, 'error');
    }

    btn.disabled = false;
    btn.innerHTML = '✨ Generate';
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

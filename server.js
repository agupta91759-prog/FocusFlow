import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-3-flash-preview',
];

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// ── Data persistence helpers ──
const DATA_DIR = join(__dirname, 'data');
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

function loadData(file, fallback = {}) {
  const p = join(DATA_DIR, file);
  if (!existsSync(p)) return fallback;
  try { return JSON.parse(readFileSync(p, 'utf-8')); } catch { return fallback; }
}

function saveData(file, data) {
  saveData_impl(file, data);
}

function saveData_impl(file, data) {
  writeFileSync(join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

// ── Gemini API proxy with retry and model fallback ──
async function callGemini(prompt, systemInstruction = '', history = [], retries = 2) {
  const contents = [];

  if (history.length) {
    history.forEach(h => {
      contents.push({ role: h.role, parts: [{ text: h.text }] });
    });
  }

  contents.push({ role: 'user', parts: [{ text: prompt }] });

  const body = { contents };

  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  body.generationConfig = {
    temperature: 0.8,
    topK: 40,
    topP: 0.95,
    maxOutputTokens: 4096,
  };

  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await fetch(`${url}?key=${GEMINI_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        if (res.status === 429) {
          const errText = await res.clone().text();
          if (errText.includes('RESOURCE_EXHAUSTED') && (errText.includes('quota') || errText.includes('Quota'))) {
            console.warn(`⚠️ Model ${model} quota exhausted. Trying next model...`);
            break; // Skip to next model
          }

          if (attempt < retries) {
            const wait = (attempt + 1) * 2000;
            console.log(`Rate limited on ${model}, retrying in ${wait}ms (attempt ${attempt + 1}/${retries})...`);
            await new Promise(r => setTimeout(r, wait));
            continue;
          }
        }

        if (!res.ok) {
          const err = await res.text();
          console.error(`Gemini API error on ${model}:`, res.status, err);
          throw new Error(`Gemini API error: ${res.status}`);
        }

        const data = await res.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      } catch (err) {
        if (attempt === retries) {
          console.error(`Failed all retries on model ${model}:`, err.message);
        }
      }
    }
  }

  throw new Error('All Gemini models exhausted or failed to connect.');
}

// ── AI Routes ──

// General chat with AI mentor
app.post('/api/ai/chat', async (req, res) => {
  try {
    const { message, history = [], userData = {} } = req.body;

    const systemPrompt = `You are FocusFlow Mentor, a warm, encouraging AI productivity coach and study companion.
Your personality: supportive, enthusiastic but not over-the-top, insightful, and slightly playful.
You celebrate wins, provide actionable advice, and gently nudge users back on track.

User context:
- Level: ${userData.level || 1}
- XP: ${userData.xp || 0}
- Current streak: ${userData.streak || 0} days
- Tasks completed today: ${userData.tasksToday || 0}
- Pomodoro sessions today: ${userData.pomodorosToday || 0}
- Mood: ${userData.mood || 'unknown'}

Keep responses concise (2-3 paragraphs max). Use emoji sparingly but effectively.
If the user seems tired or frustrated, be extra supportive and suggest breaks.
If the user is on a streak, celebrate it!`;

    const reply = await callGemini(message, systemPrompt, history);
    res.json({ reply });
  } catch (err) {
    console.error('Chat error:', err);
    res.status(500).json({ error: 'AI chat failed', details: err.message });
  }
});

// Summarize notes
app.post('/api/ai/summarize', async (req, res) => {
  try {
    const { text, style = 'concise' } = req.body;

    const prompt = `Summarize the following text in a ${style} style. Use bullet points for key ideas. Be clear and organized.

TEXT:
${text}

Provide:
1. A brief summary (2-3 sentences)
2. Key points (bullet list)
3. Main takeaways`;

    const reply = await callGemini(prompt, 'You are a brilliant academic summarizer. Be precise and insightful.');
    res.json({ summary: reply });
  } catch (err) {
    res.status(500).json({ error: 'Summarization failed', details: err.message });
  }
});

// Generate flashcards from text
app.post('/api/ai/flashcards', async (req, res) => {
  try {
    const { text, count = 5 } = req.body;

    const prompt = `Generate exactly ${count} flashcards from the following text. Each flashcard should test a key concept.

TEXT:
${text}

Return ONLY a valid JSON array with this exact format (no markdown, no code fences):
[
  {"front": "Question here?", "back": "Answer here."},
  {"front": "Question here?", "back": "Answer here."}
]`;

    const reply = await callGemini(prompt, 'You are an expert educator creating study flashcards. Return ONLY valid JSON, no extra text.');
    
    let cards;
    try {
      const cleaned = reply.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
      cards = JSON.parse(cleaned);
    } catch {
      cards = [{ front: 'Error parsing flashcards', back: 'Please try again' }];
    }
    
    res.json({ flashcards: cards });
  } catch (err) {
    res.status(500).json({ error: 'Flashcard generation failed', details: err.message });
  }
});

// Rephrase a flashcard
app.post('/api/ai/rephrase', async (req, res) => {
  try {
    const { front, back, mode = 'rephrase' } = req.body;

    let prompt;
    if (mode === 'expand') {
      prompt = `Expand this flashcard answer with more detail and examples.
Question: ${front}
Current Answer: ${back}

Provide a more detailed answer (3-4 sentences with an example if applicable). Return ONLY the new answer text, nothing else.`;
    } else {
      prompt = `Rephrase this flashcard to test the same concept differently.
Current Question: ${front}
Current Answer: ${back}

Return ONLY a JSON object (no markdown): {"front": "new question", "back": "new answer"}`;
    }

    const reply = await callGemini(prompt, 'You are an expert educator. Be precise and clear.');
    
    if (mode === 'expand') {
      res.json({ back: reply.trim() });
    } else {
      try {
        const cleaned = reply.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
        res.json(JSON.parse(cleaned));
      } catch {
        res.json({ front, back: reply.trim() });
      }
    }
  } catch (err) {
    res.status(500).json({ error: 'Rephrase failed', details: err.message });
  }
});

// Generate quiz from text
app.post('/api/ai/quiz', async (req, res) => {
  try {
    const { text, count = 5, difficulty = 'medium', types = ['mcq', 'truefalse'] } = req.body;

    const prompt = `Generate a quiz with exactly ${count} questions from the following text.
Difficulty: ${difficulty}
Question types to include: ${types.join(', ')}

TEXT:
${text}

Return ONLY a valid JSON array (no markdown, no code fences):
[
  {
    "type": "mcq",
    "question": "Question text?",
    "options": ["A", "B", "C", "D"],
    "correct": 0,
    "explanation": "Why this is correct."
  },
  {
    "type": "truefalse",
    "question": "Statement here.",
    "correct": true,
    "explanation": "Why true/false."
  },
  {
    "type": "fillin",
    "question": "The ___ is important because...",
    "correct": "answer word",
    "explanation": "Explanation here."
  }
]`;

    const reply = await callGemini(prompt, 'You are an expert quiz creator. Return ONLY valid JSON. Make questions challenging but fair.');
    
    let questions;
    try {
      const cleaned = reply.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
      questions = JSON.parse(cleaned);
    } catch {
      questions = [{ type: 'mcq', question: 'Error generating quiz. Try again.', options: ['OK'], correct: 0, explanation: '' }];
    }
    
    res.json({ questions });
  } catch (err) {
    res.status(500).json({ error: 'Quiz generation failed', details: err.message });
  }
});

// AI task breakdown
app.post('/api/ai/breakdown', async (req, res) => {
  try {
    const { task, context = '' } = req.body;

    const prompt = `Break down this task into smaller, actionable subtasks.
Task: ${task}
${context ? `Additional context: ${context}` : ''}

Return ONLY a valid JSON array of subtask strings (no markdown):
["Subtask 1", "Subtask 2", "Subtask 3"]

Keep subtasks specific, actionable, and ordered logically. Aim for 3-6 subtasks.`;

    const reply = await callGemini(prompt, 'You are a productivity expert. Break tasks into clear, manageable steps.');
    
    let subtasks;
    try {
      const cleaned = reply.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
      subtasks = JSON.parse(cleaned);
    } catch {
      subtasks = [task];
    }
    
    res.json({ subtasks });
  } catch (err) {
    res.status(500).json({ error: 'Task breakdown failed', details: err.message });
  }
});

// Daily focus theme
app.post('/api/ai/daily-theme', async (req, res) => {
  try {
    const { userData = {} } = req.body;
    const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const prompt = `Generate a short, inspiring daily focus theme for today (${dayOfWeek}).
User level: ${userData.level || 1}, streak: ${userData.streak || 0} days.

Return ONLY a JSON object (no markdown):
{
  "theme": "Theme Name (2-4 words, e.g. 'Deep Work Day', 'Creative Flow Day')",
  "emoji": "single relevant emoji",
  "message": "A brief motivational message for the day (1-2 sentences)",
  "tip": "One actionable productivity tip for today"
}`;

    const reply = await callGemini(prompt, 'You are an inspiring productivity coach. Be creative and energizing.');
    
    let theme;
    try {
      const cleaned = reply.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
      theme = JSON.parse(cleaned);
    } catch {
      theme = { theme: 'Focus Day', emoji: '🎯', message: 'Make today count!', tip: 'Start with your most important task.' };
    }
    
    res.json(theme);
  } catch (err) {
    res.status(500).json({ error: 'Theme generation failed', details: err.message });
  }
});

// Motivational nudge
app.post('/api/ai/nudge', async (req, res) => {
  try {
    const { userData = {}, context = 'general' } = req.body;

    const prompt = `Generate a short motivational nudge for a productivity app user.
Context: ${context}
User level: ${userData.level || 1}, streak: ${userData.streak || 0}, mood: ${userData.mood || 'neutral'}

Keep it to 1-2 sentences. Be warm, specific, and encouraging. Use one emoji.`;

    const reply = await callGemini(prompt, 'You are a supportive productivity coach. Be brief and uplifting.');
    res.json({ nudge: reply.trim() });
  } catch (err) {
    res.status(500).json({ error: 'Nudge generation failed', details: err.message });
  }
});

// Adaptive Pomodoro break suggestion
app.post('/api/ai/break-suggestion', async (req, res) => {
  try {
    const { sessionCount, timeOfDay, totalMinutes, mood = 'neutral' } = req.body;

    const prompt = `Suggest a break activity and duration for a Pomodoro break.
Sessions completed: ${sessionCount}
Time of day: ${timeOfDay}
Total focus minutes today: ${totalMinutes}
Current mood: ${mood}

Return ONLY a JSON object (no markdown):
{
  "duration": 5,
  "activity": "Brief activity suggestion",
  "message": "Encouraging message about the break"
}

Break duration should be 5-15 minutes. Longer breaks after more sessions.`;

    const reply = await callGemini(prompt, 'You are a wellness-aware productivity coach.');
    
    let suggestion;
    try {
      const cleaned = reply.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
      suggestion = JSON.parse(cleaned);
    } catch {
      suggestion = { duration: 5, activity: 'Stretch and breathe deeply', message: 'You earned this break!' };
    }
    
    res.json(suggestion);
  } catch (err) {
    res.status(500).json({ error: 'Break suggestion failed', details: err.message });
  }
});

// ── Data persistence routes ──
app.get('/api/data/:key', (req, res) => {
  const data = loadData(`${req.params.key}.json`, null);
  if (data === null) return res.status(404).json({ error: 'Not found' });
  res.json(data);
});

app.post('/api/data/:key', (req, res) => {
  saveData(`${req.params.key}.json`, req.body);
  res.json({ success: true });
});

// ── Health check ──
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🚀 FocusFlow API server running on http://localhost:${PORT}`);
});

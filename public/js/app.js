/* ═══════════════════════════════════════════════════════════════
   VoiceNote App — app.js
   Full client-side logic: CRUD, Voice Recognition, Theme, Search
   ═══════════════════════════════════════════════════════════════ */

'use strict';

// ── API base ──────────────────────────────────────────────────────────────────
const API = '/api/notes';

// ── State ─────────────────────────────────────────────────────────────────────
let notes          = [];
let activeNoteId   = null;
let saveTimer      = null;
let recognition    = null;
let isRecording    = false;
let currentFilter  = 'all';
let searchQuery    = '';

// ── DOM refs ──────────────────────────────────────────────────────────────────
const $  = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

const sidebar         = $('sidebar');
const notesList       = $('notesList');
const emptyState      = $('emptyState');
const searchInput     = $('searchInput');
const searchClear     = $('searchClear');
const noteTitle       = $('noteTitle');
const noteContent     = $('noteContent');
const noteTitleDisplay= $('noteTitleDisplay');
const saveStatus      = $('saveStatus');
const wordCount       = $('wordCount');
const noteDate        = $('noteDate');
const micBtn          = $('micBtn');
const voiceWaves      = $('voiceWaves');
const voiceStatus     = $('voiceStatus');
const voiceStatusText = $('voiceStatusText');
const voiceTranscript = $('voiceTranscript');
const liveTranscript  = $('liveTranscript');
const welcomeScreen   = $('welcomeScreen');
const editorArea      = $('editorArea');
const deleteModal     = $('deleteModal');
const pinBtn          = $('pinBtn');
const colorBtn        = $('colorBtn');
const deleteBtn       = $('deleteBtn');
const colorPicker     = $('colorPicker');
const toast           = $('toast');
const themeToggle     = $('themeToggle');

// ════════════════════════════════════════════════════════════════
//   THEME
// ════════════════════════════════════════════════════════════════
function initTheme() {
  const saved = localStorage.getItem('vnTheme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next    = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('vnTheme', next);
  updateThemeIcon(next);
  showToast(next === 'dark' ? '🌙 Dark mode on' : '☀️ Light mode on', 'info');
}

function updateThemeIcon(theme) {
  themeToggle.querySelector('.theme-icon').textContent = theme === 'dark' ? '☀️' : '🌙';
  themeToggle.title = theme === 'dark' ? 'Switch to Light mode' : 'Switch to Dark mode';
}

// ════════════════════════════════════════════════════════════════
//   API HELPERS
// ════════════════════════════════════════════════════════════════
async function fetchNotes() {
  try {
    const res = await fetch(API);
    notes = await res.json();
    renderNotesList();
  } catch (e) {
    console.error('Failed to fetch notes:', e);
    showToast('⚠️ Could not load notes', 'error');
  }
}

async function createNote(data = {}) {
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const note = await res.json();
    notes.unshift(note);
    renderNotesList();
    openNote(note.id);
    showToast('✅ Note created', 'success');
    return note;
  } catch (e) {
    showToast('❌ Failed to create note', 'error');
  }
}

async function updateNote(id, data) {
  try {
    setSaveStatus('saving');
    const res = await fetch(`${API}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const updated = await res.json();
    const idx = notes.findIndex(n => n.id === id);
    if (idx !== -1) notes[idx] = updated;
    renderNotesList();
    setSaveStatus('saved');
    return updated;
  } catch (e) {
    setSaveStatus('error');
    showToast('❌ Failed to save note', 'error');
  }
}

async function deleteNote(id) {
  try {
    await fetch(`${API}/${id}`, { method: 'DELETE' });
    notes = notes.filter(n => n.id !== id);
    if (activeNoteId === id) closeEditor();
    renderNotesList();
    showToast('🗑️ Note deleted', 'info');
  } catch (e) {
    showToast('❌ Failed to delete note', 'error');
  }
}

// ════════════════════════════════════════════════════════════════
//   RENDER
// ════════════════════════════════════════════════════════════════
function getFilteredNotes() {
  let filtered = [...notes];

  // filter tabs
  if      (currentFilter === 'pinned')  filtered = filtered.filter(n => n.pinned);
  else if (currentFilter === 'journal') filtered = filtered.filter(n => n.isJournal);

  // search
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(n =>
      n.title.toLowerCase().includes(q) ||
      (n.content || '').toLowerCase().includes(q)
    );
  }

  // pinned first
  filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  return filtered;
}

function renderNotesList() {
  const filtered = getFilteredNotes();

  // Remove cards (keep emptyState)
  [...notesList.querySelectorAll('.note-card')].forEach(c => c.remove());

  if (filtered.length === 0) {
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';

  filtered.forEach(note => {
    const card = createNoteCard(note);
    notesList.appendChild(card);
  });
}

function createNoteCard(note) {
  const div = document.createElement('div');
  div.className = 'note-card';
  div.dataset.id = note.id;
  div.dataset.color = note.color || 'default';
  if (note.id === activeNoteId) div.classList.add('active');

  const preview = stripHtml(note.content || '').slice(0, 80) || 'No content';
  const date    = formatDate(note.updatedAt);

  div.innerHTML = `
    <div class="note-card-header">
      <span class="note-card-title">${escHtml(note.title || 'Untitled')}</span>
      <div class="note-card-badges">
        ${note.pinned    ? '<span class="badge badge-pin">📌</span>' : ''}
        ${note.isJournal ? '<span class="badge badge-journal">📔</span>' : ''}
      </div>
    </div>
    <div class="note-card-preview">${escHtml(preview)}</div>
    <div class="note-card-footer">
      <span class="note-card-date">${date}</span>
      <button class="note-card-delete" data-id="${note.id}" title="Delete note" aria-label="Delete note">🗑️</button>
    </div>
  `;

  div.addEventListener('click', e => {
    if (e.target.closest('.note-card-delete')) return;
    openNote(note.id);
  });

  div.querySelector('.note-card-delete').addEventListener('click', e => {
    e.stopPropagation();
    showDeleteModal(note.id);
  });

  return div;
}

// ════════════════════════════════════════════════════════════════
//   EDITOR
// ════════════════════════════════════════════════════════════════
function openNote(id) {
  activeNoteId = id;
  const note = notes.find(n => n.id === id);
  if (!note) return;

  // Update UI state
  welcomeScreen.style.display = 'none';
  editorArea.style.display    = 'flex';
  editorArea.style.flexDirection = 'column';

  noteTitle.value        = note.title || '';
  noteContent.innerHTML  = note.content || '';
  noteTitleDisplay.textContent = note.title || 'Untitled Note';
  noteDate.textContent   = 'Last saved: ' + formatDate(note.updatedAt);

  // Show action buttons
  [pinBtn, colorBtn, deleteBtn].forEach(b => b.style.display = 'flex');
  pinBtn.textContent = note.pinned ? '📍' : '📌';
  pinBtn.title       = note.pinned ? 'Unpin note' : 'Pin note';

  // Sync color picker
  $$('.color-swatch').forEach(s => {
    s.classList.toggle('active', s.dataset.color === (note.color || 'default'));
  });

  // Highlight card in sidebar
  $$('.note-card').forEach(c => c.classList.toggle('active', c.dataset.id === id));

  updateWordCount();
  setSaveStatus('saved');
  noteContent.focus();

  // On mobile: close sidebar
  if (window.innerWidth < 768) sidebar.classList.remove('open');
}

function closeEditor() {
  activeNoteId = null;
  welcomeScreen.style.display = 'flex';
  editorArea.style.display    = 'none';
  noteTitleDisplay.textContent = 'Select or create a note';
  [pinBtn, colorBtn, deleteBtn].forEach(b => b.style.display = 'none');
  colorPicker.style.display = 'none';
  $$('.note-card').forEach(c => c.classList.remove('active'));
}

function scheduleAutoSave() {
  clearTimeout(saveTimer);
  setSaveStatus('saving');
  saveTimer = setTimeout(() => {
    if (!activeNoteId) return;
    const title   = noteTitle.value.trim() || 'Untitled Note';
    const content = noteContent.innerHTML;
    updateNote(activeNoteId, { title, content }).then(() => {
      noteTitleDisplay.textContent = title;
      // update card title inline
      const card = notesList.querySelector(`[data-id="${activeNoteId}"] .note-card-title`);
      if (card) card.textContent = title;
    });
  }, 1000); // 1 second debounce
}

// ════════════════════════════════════════════════════════════════
//   VOICE RECOGNITION
// ════════════════════════════════════════════════════════════════
function initVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    micBtn.disabled = true;
    micBtn.title    = 'Voice recognition not supported in this browser. Use Chrome or Edge.';
    voiceStatusText.textContent = '⚠️ Voice not supported — try Chrome or Edge';
    micBtn.style.opacity = '0.5';
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous      = true;
  recognition.interimResults  = true;
  recognition.lang            = 'en-US';
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isRecording = true;
    micBtn.classList.add('recording');
    micBtn.querySelector('.mic-label').textContent = 'Stop';
    voiceStatus.style.display    = 'none';
    voiceWaves.style.display     = 'flex';
    voiceTranscript.style.display= 'flex';
    liveTranscript.textContent   = 'Listening…';
  };

  recognition.onresult = e => {
    let interim = '';
    let final   = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const transcript = e.results[i][0].transcript;
      if (e.results[i].isFinal) final += transcript + ' ';
      else interim += transcript;
    }

    liveTranscript.textContent = interim || final.trim() || 'Listening…';

    if (final) {
      // Append final text to note content
      if (!activeNoteId) {
        // If no note open, create one first
        createNote({ title: 'Voice Note', content: '' }).then(() => {
          appendVoiceText(final);
        });
      } else {
        appendVoiceText(final);
      }
    }
  };

  recognition.onerror = e => {
    console.error('Speech recognition error:', e.error);
    if (e.error === 'not-allowed') {
      showToast('🎙️ Microphone permission denied', 'error');
    } else if (e.error !== 'aborted') {
      showToast(`Voice error: ${e.error}`, 'error');
    }
    stopRecording();
  };

  recognition.onend = () => {
    if (isRecording) recognition.start(); // keep going until user stops
  };
}

function appendVoiceText(text) {
  // Move cursor to end and insert text
  noteContent.focus();
  const trimmed = text.trim();
  if (!trimmed) return;

  // Insert as text node
  const sel = window.getSelection();
  const range = document.createRange();
  range.selectNodeContents(noteContent);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);
  document.execCommand('insertText', false, trimmed + ' ');

  scheduleAutoSave();
}

function startRecording() {
  if (!recognition) return;
  if (!activeNoteId) {
    showToast('📝 Create or select a note first', 'info');
    return;
  }
  try {
    recognition.start();
    showToast('🎙️ Voice recording started', 'info');
  } catch (e) { /* already started */ }
}

function stopRecording() {
  isRecording = false;
  if (recognition) try { recognition.stop(); } catch(e){}
  micBtn.classList.remove('recording');
  micBtn.querySelector('.mic-label').textContent = 'Voice';
  voiceWaves.style.display      = 'none';
  voiceTranscript.style.display = 'none';
  voiceStatus.style.display     = 'flex';
  voiceStatusText.textContent   = 'Click mic to start voice recording';
  liveTranscript.textContent    = '';
}

function toggleRecording() {
  if (isRecording) stopRecording();
  else             startRecording();
}

// ════════════════════════════════════════════════════════════════
//   JOURNAL
// ════════════════════════════════════════════════════════════════
async function createJournalEntry() {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  // Check if today's journal already exists
  const existing = notes.find(n =>
    n.isJournal && n.title === `📔 ${today}`
  );

  if (existing) {
    openNote(existing.id);
    showToast('📔 Today\'s journal already exists!', 'info');
    return;
  }

  const now = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  const content = `<h2>📔 Daily Journal — ${today}</h2><p><strong>${now}</strong> — </p>`;

  await createNote({
    title: `📔 ${today}`,
    content,
    isJournal: true,
    color: 'violet',
  });
}

// ════════════════════════════════════════════════════════════════
//   DELETE MODAL
// ════════════════════════════════════════════════════════════════
let pendingDeleteId = null;

function showDeleteModal(id) {
  pendingDeleteId = id;
  deleteModal.style.display = 'flex';
}

function hideDeleteModal() {
  pendingDeleteId = null;
  deleteModal.style.display = 'none';
}

// ════════════════════════════════════════════════════════════════
//   SEARCH
// ════════════════════════════════════════════════════════════════
function onSearch(q) {
  searchQuery = q;
  searchClear.classList.toggle('visible', q.length > 0);
  renderNotesList();
}

// ════════════════════════════════════════════════════════════════
//   UTILITIES
// ════════════════════════════════════════════════════════════════
function setSaveStatus(state) {
  saveStatus.className = 'save-status ' + state;
  const labels = { saving: '💾 Saving…', saved: '✅ Saved', error: '❌ Save failed' };
  saveStatus.textContent = labels[state] || '';
}

function updateWordCount() {
  const text  = noteContent.innerText || '';
  const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
  wordCount.textContent = `${words} word${words !== 1 ? 's' : ''}`;
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60)    return 'Just now';
  if (diff < 3600)  return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function stripHtml(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || '';
}

function escHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let toastTimer = null;
function showToast(msg, type = '') {
  toast.textContent = msg;
  toast.className   = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = 'toast'; }, 3000);
}

// ════════════════════════════════════════════════════════════════
//   TOOLBAR (rich text)
// ════════════════════════════════════════════════════════════════
function initToolbar() {
  $$('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.cmd;
      const val = btn.dataset.value || null;
      document.execCommand(cmd, false, val);
      noteContent.focus();
    });
  });
}

// ════════════════════════════════════════════════════════════════
//   EVENT LISTENERS
// ════════════════════════════════════════════════════════════════
function initEvents() {
  // Theme toggle
  themeToggle.addEventListener('click', toggleTheme);

  // Sidebar toggle (mobile)
  $('menuToggle').addEventListener('click', () => sidebar.classList.toggle('open'));
  $('sidebarClose').addEventListener('click', () => sidebar.classList.remove('open'));

  // New note
  $('newNoteBtn').addEventListener('click', () => createNote({ title: 'New Note' }));
  $('newJournalBtn').addEventListener('click', createJournalEntry);
  $('welcomeNewNote').addEventListener('click', () => createNote({ title: 'New Note' }));

  // Search
  searchInput.addEventListener('input', e => onSearch(e.target.value));
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    onSearch('');
  });

  // Filter tabs
  $$('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.filter;
      renderNotesList();
    });
  });

  // Voice
  micBtn.addEventListener('click', toggleRecording);

  // Pin
  pinBtn.addEventListener('click', () => {
    if (!activeNoteId) return;
    const note = notes.find(n => n.id === activeNoteId);
    if (!note) return;
    const pinned = !note.pinned;
    updateNote(activeNoteId, { pinned }).then(() => {
      pinBtn.textContent = pinned ? '📍' : '📌';
      pinBtn.title       = pinned ? 'Unpin note' : 'Pin note';
      showToast(pinned ? '📌 Note pinned' : '📌 Note unpinned', 'success');
    });
  });

  // Color picker toggle
  colorBtn.addEventListener('click', () => {
    colorPicker.style.display = colorPicker.style.display === 'none' ? 'flex' : 'none';
  });

  // Color swatches
  $$('.color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      if (!activeNoteId) return;
      const color = swatch.dataset.color;
      $$('.color-swatch').forEach(s => s.classList.toggle('active', s.dataset.color === color));
      updateNote(activeNoteId, { color });
      // Update sidebar card border color
      const card = notesList.querySelector(`[data-id="${activeNoteId}"]`);
      if (card) card.dataset.color = color;
    });
  });

  // Delete via top bar
  deleteBtn.addEventListener('click', () => showDeleteModal(activeNoteId));

  // Delete modal
  $('confirmDelete').addEventListener('click', async () => {
    await deleteNote(pendingDeleteId);
    hideDeleteModal();
  });
  $('cancelDelete').addEventListener('click', hideDeleteModal);
  deleteModal.addEventListener('click', e => { if (e.target === deleteModal) hideDeleteModal(); });

  // Note title input
  noteTitle.addEventListener('input', scheduleAutoSave);

  // Note content
  noteContent.addEventListener('input', () => {
    updateWordCount();
    scheduleAutoSave();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      createNote({ title: 'New Note' });
    }
    if (e.key === 'Escape') {
      hideDeleteModal();
      sidebar.classList.remove('open');
      colorPicker.style.display = 'none';
    }
  });
}

// ════════════════════════════════════════════════════════════════
//   INIT
// ════════════════════════════════════════════════════════════════
async function init() {
  initTheme();
  initVoice();
  initToolbar();
  initEvents();
  await fetchNotes();

  // Show welcome if no notes, else open first note
  if (notes.length === 0) {
    welcomeScreen.style.display = 'flex';
    editorArea.style.display    = 'none';
  } else {
    openNote(notes[0].id);
  }
}

document.addEventListener('DOMContentLoaded', init);

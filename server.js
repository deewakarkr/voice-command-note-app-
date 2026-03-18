const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const NOTES_FILE = path.join(__dirname, 'notes.json');

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// ─── Helpers ───────────────────────────────────────────────────────────────────
function readNotes() {
  try {
    if (!fs.existsSync(NOTES_FILE)) {
      fs.writeFileSync(NOTES_FILE, '[]', 'utf8');
    }
    const data = fs.readFileSync(NOTES_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading notes:', err);
    return [];
  }
}

function writeNotes(notes) {
  try {
    fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf8');
  } catch (err) {
    console.error('Error writing notes:', err);
  }
}

// ─── API Routes ────────────────────────────────────────────────────────────────

// GET all notes
app.get('/api/notes', (req, res) => {
  const notes = readNotes();
  res.json(notes);
});

// GET single note
app.get('/api/notes/:id', (req, res) => {
  const notes = readNotes();
  const note = notes.find(n => n.id === req.params.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });
  res.json(note);
});

// POST create note
app.post('/api/notes', (req, res) => {
  const { title, content, color, pinned, isJournal, tags } = req.body;
  const newNote = {
    id: uuidv4(),
    title: title || 'Untitled Note',
    content: content || '',
    color: color || 'default',
    pinned: pinned || false,
    isJournal: isJournal || false,
    tags: tags || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const notes = readNotes();
  notes.unshift(newNote);
  writeNotes(notes);
  res.status(201).json(newNote);
});

// PUT update note
app.put('/api/notes/:id', (req, res) => {
  const notes = readNotes();
  const idx = notes.findIndex(n => n.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Note not found' });

  notes[idx] = {
    ...notes[idx],
    ...req.body,
    id: notes[idx].id,          // preserve id
    createdAt: notes[idx].createdAt, // preserve creation date
    updatedAt: new Date().toISOString(),
  };
  writeNotes(notes);
  res.json(notes[idx]);
});

// DELETE note
app.delete('/api/notes/:id', (req, res) => {
  const notes = readNotes();
  const idx = notes.findIndex(n => n.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Note not found' });

  const deleted = notes.splice(idx, 1);
  writeNotes(notes);
  res.json({ message: 'Note deleted', note: deleted[0] });
});

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 VoiceNote App running at: http://localhost:${PORT}`);
  console.log(`📝 Notes stored in: ${NOTES_FILE}`);
  console.log(`\nPress Ctrl+C to stop.\n`);
});

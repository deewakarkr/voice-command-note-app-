# 🎙️ VoiceNote — Smart Note-Taking App

A **premium, full-stack note-taking app** with voice-to-text, daily journal, dark/light mode, rich text editing, and a Node.js + Express backend.

![VoiceNote App](https://img.shields.io/badge/VoiceNote-v1.0.0-8b5cf6?style=for-the-badge&logo=node.js)
![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🎙️ **Voice-to-Text** | Speak and watch your words appear in the note in real time |
| 📔 **Daily Journal** | One-click daily journal entry, auto-dated with today's date |
| 🌙☀️ **Dark / Light Mode** | Smooth theme toggle with persistence via localStorage |
| ✍️ **Rich Text Editor** | Bold, italic, underline, headings, lists, format clear |
| 🔍 **Search & Filter** | Search across all notes, filter by Pinned or Journal |
| 📌 **Pin Notes** | Pin important notes to the top of your list |
| 🎨 **Note Colors** | Personalize notes with 6 accent colors |
| 💾 **Auto-Save** | Automatically saves changes 1 second after you stop typing |
| 📱 **Responsive** | Works perfectly on desktop, tablet, and mobile |
| ⌨️ **Keyboard Shortcuts** | `Ctrl+N` new note, `Esc` close dialogs |

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js
- **Frontend**: HTML5, CSS3 (Vanilla), JavaScript (ES2022)
- **Voice API**: Web Speech API (built into Chrome/Edge)
- **Data Storage**: JSON file (`notes.json`) — no database needed
- **Fonts**: Google Fonts (Inter, Outfit)
- **Styling**: CSS Custom Properties (variables) for theming, Glassmorphism

---

## 📁 Project Structure

```
NoteApp/
├── server.js           # Express server + REST API
├── package.json        # Dependencies
├── notes.json          # Auto-created note storage
├── README.md           # This file
└── public/
    ├── index.html      # Main app HTML
    ├── css/
    │   └── styles.css  # Full styling (dark/light themes)
    └── js/
        └── app.js      # Client-side logic
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org) v16 or higher
- A modern browser (Chrome or Edge for voice features)

### Installation

**1. Navigate to the app folder:**
```bash
cd NoteApp
```

**2. Install dependencies:**
```bash
npm install
```

**3. Start the server:**
```bash
npm start
```

**4. Open your browser:**
```
http://localhost:3000
```

### Development Mode (with auto-restart)
```bash
npm run dev
```
> This uses `nodemon` to automatically restart the server when files change.

---

## 🔌 REST API Reference

Base URL: `http://localhost:3000/api`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/notes` | Get all notes |
| `GET` | `/notes/:id` | Get a single note |
| `POST` | `/notes` | Create a new note |
| `PUT` | `/notes/:id` | Update a note |
| `DELETE` | `/notes/:id` | Delete a note |

### Note Object Schema

```json
{
  "id": "uuid-v4",
  "title": "My Note",
  "content": "<p>Rich text HTML content</p>",
  "color": "default | rose | amber | emerald | sky | violet | pink",
  "pinned": false,
  "isJournal": false,
  "tags": [],
  "createdAt": "2026-03-17T00:00:00.000Z",
  "updatedAt": "2026-03-17T00:00:00.000Z"
}
```

### Example API Calls

```bash
# Create a note
curl -X POST http://localhost:3000/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title":"My First Note","content":"<p>Hello World!</p>"}'

# Get all notes
curl http://localhost:3000/api/notes

# Update a note
curl -X PUT http://localhost:3000/api/notes/<id> \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated Title","pinned":true}'

# Delete a note
curl -X DELETE http://localhost:3000/api/notes/<id>
```

---

## 🎙️ Voice Feature Guide

1. Open or create a note
2. Click the **🎙️ Voice** button in the voice bar
3. **Allow microphone access** when your browser asks
4. Speak naturally — text appears in your note as you speak
5. Click **Stop** to end recording
6. Text is automatically saved

> **Important**: Voice recognition requires **Google Chrome** or **Microsoft Edge**. It uses the browser's built-in Web Speech API — no API key or account needed.

---

## 🎨 Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + N` | Create new note |
| `Ctrl + B` | Bold text |
| `Ctrl + I` | Italic text |
| `Ctrl + U` | Underline text |
| `Esc` | Close dialogs / sidebar |

---

## 🌙 Dark / Light Mode

Click the **☀️ / 🌙** button in the top-left corner of the sidebar to toggle between dark and light themes. Your preference is saved and persists across browser sessions.

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

## 👨‍💻 Author

Created by **Deewakar** · March 2026

# 🎬 Plexy

A custom frontend for Plex Media Server built with React + TypeScript.

---

## ✨ Features

- 🔐 **Plex OAuth Login** — Sign in with your Plex account
- 🖥️ **Server Discovery** — Automatically finds your Plex servers
- 📚 **Library Browsing** — Browse movies, TV shows, and more
- 🎞️ **Media Details** — View metadata, ratings, summaries, and artwork
- 📺 **TV Show Support** — Season and episode navigation
- ▶️ **Video Playback** — Direct play with HLS transcode fallback

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Open `http://localhost:3000` and sign in with your Plex account.

---

## 🛠️ Tech Stack

| Tool | Purpose |
|------|---------|
| ⚛️ React | UI framework |
| 🟦 TypeScript | Type safety |
| ⚡ Vite | Build tool & dev server |
| 🎥 hls.js | HLS video playback |
| 🧭 React Router | Client-side routing |

---

## 📁 Project Structure

```
src/
├── api/          # Plex API client
├── auth/         # Plex OAuth authentication
├── pages/        # App pages (Login, Library, Detail, Player)
├── styles/       # Global styles
├── App.tsx       # Root component & routing
└── main.tsx      # Entry point
```

---

## 📝 License

MIT

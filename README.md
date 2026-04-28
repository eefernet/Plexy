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
- 🎉 **Watch Party** — Synced playback for multiple viewers, with multi-episode queues that auto-advance

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start dev server (in one terminal)
npm run dev

# Start watch party WebSocket server (in another terminal)
npm run dev:server
```

Open `http://localhost:3000` and sign in with your Plex account.

### Watch Party

On a movie or TV show detail page, click **Start Watch Party**. For TV shows, pick the episodes you want to queue — the party auto-advances through them when each episode ends. Share the 6-character code with friends; they can join via the **Join Party** button in the navbar. All viewers must have access to the same Plex server.

The watch party server only relays sync state (play / pause / seek / next-episode), not video. Each viewer streams from their own Plex token. To run it on your own infrastructure, point `VITE_WATCH_PARTY_URL` at it (see `.env.example`).

### Deploying the watch party server (free, on Render)

The server is tiny — a single Node process relaying small JSON messages over WebSockets — so it fits comfortably on Render's free tier.

1. Push this repo to GitHub.
2. In the [Render dashboard](https://dashboard.render.com/), pick **New → Blueprint**, point it at your repo. Render will detect `render.yaml` and create the service.
3. Wait for the first deploy (~2 min). Render gives you a URL like `https://plexy-watchparty.onrender.com`.
4. In your Plexy frontend, set `VITE_WATCH_PARTY_URL=wss://plexy-watchparty.onrender.com` in `.env` before `npm run build`.

**Cold-start gotcha.** Free-tier services sleep after 15 min of no traffic. The first WebSocket connect after idle waits ~30–60 s for the service to spin back up. To eliminate this, set up a free uptime pinger:

1. Sign up at [UptimeRobot](https://uptimerobot.com/) (free).
2. Add a new HTTPS monitor pointing at `https://your-app.onrender.com/healthz` with a 5-minute interval.
3. The monitor traffic keeps Render from sleeping → first connect is sub-second.

If you'd rather pay a few dollars a month for an always-on service with no cold-start dance, [Fly.io](https://fly.io) hobby machines are a clean alternative — same code, swap the deploy config.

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

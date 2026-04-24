# Fruit Slice Arena

A production-ready, full-stack web game inspired by arcade fruit slicing mechanics.

## Tech Stack

- Frontend: React + Vite + Tailwind CSS + Canvas + MediaPipe Hands + Socket.io client
- Backend: Node.js + Express + Socket.io + JWT + MongoDB (Mongoose)
- Deployment targets:
  - Frontend: Vercel
  - Backend: Render or Railway
  - Database: MongoDB Atlas

## Project Structure

```text
client/   # React frontend (game, hand tracking, dashboard)
server/   # Express + Socket.io backend (auth, user data, multiplayer)
```

## Features

- Single-player fruit slicing with physics-like arcs
- Webcam hand tracking with index-finger blade trail
- Slicing collisions for fruits and bombs
- Bomb hit ends game
- Particle effects and combo scoring
- Sound effects and loading/game-over overlays
- Real-time multiplayer rooms (1v1-ready shared rooms)
- JWT auth (signup/login)
- User profile persistence:
  - selected background
  - score history
  - match history
- Dashboard with high score, match history, leaderboard
- Custom background upload (stored as data URL per user profile)

## Local Setup

1. Install dependencies:

```bash
cd server && npm install
cd ../client && npm install
```

2. Create environment files:

- Copy root `.env.example` values into:
  - `server/.env`
  - `client/.env` (only `VITE_*` variables)

3. Run backend:

```bash
cd server
npm run dev
```

4. Run frontend:

```bash
cd client
npm run dev
```

5. Open the URL from Vite (typically `http://localhost:5173`).

## Environment Variables

See `.env.example` at root for all required values.

## Deployment

### Backend (Render/Railway)

- Set root directory to `server`
- Build command: `npm install`
- Start command: `npm start`
- Configure env vars:
  - `PORT`
  - `MONGODB_URI`
  - `JWT_SECRET`
  - `CLIENT_URL`

### Frontend (Vercel)

- Set root directory to `client`
- Build command: `npm run build`
- Output directory: `dist`
- Configure env var:
  - `VITE_API_URL` (backend base URL)

## No Copyrighted Assets

- This project uses generated UI elements and browser audio cues only.
- No third-party copyrighted game assets are included.

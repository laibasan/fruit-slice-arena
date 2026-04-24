import { useEffect, useRef, useState, useCallback } from "react";
import { Hands } from "@mediapipe/hands";
import { socket } from "../lib/socket";
import { api } from "../lib/api";

const FRUIT_TYPES = ["apple", "melon", "orange", "strawberry"];
const FRUIT_EMOJI  = { apple: "🍎", melon: "🍈", orange: "🍊", strawberry: "🍓", bomb: "💣" };
const FRUIT_COLOR  = { apple: "#ef4444", melon: "#4ade80", orange: "#f97316", strawberry: "#f43f5e", bomb: "#6b7280" };
const FRUIT_SHINE  = { apple: "#fca5a5", melon: "#86efac", orange: "#fdba74", strawberry: "#fda4af", bomb: "#9ca3af" };

function movingAverage(points, next, size = 5) {
  const updated = [...points, next].slice(-size);
  const avg = updated.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { trail: updated, point: { x: avg.x / updated.length, y: avg.y / updated.length } };
}

function drawFruit(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.rotation || 0);

  // Shadow
  ctx.shadowColor = FRUIT_COLOR[f.type] + "88";
  ctx.shadowBlur = 18;

  // Body
  ctx.beginPath();
  ctx.arc(0, 0, f.r, 0, Math.PI * 2);
  const grad = ctx.createRadialGradient(-f.r * 0.3, -f.r * 0.3, 2, 0, 0, f.r);
  grad.addColorStop(0, FRUIT_SHINE[f.type]);
  grad.addColorStop(1, FRUIT_COLOR[f.type]);
  ctx.fillStyle = grad;
  ctx.fill();

  // Shine spot
  ctx.beginPath();
  ctx.arc(-f.r * 0.3, -f.r * 0.3, f.r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.restore();

  // Emoji label
  ctx.save();
  ctx.font = `${f.r * 1.1}px serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(FRUIT_EMOJI[f.type], f.x, f.y);
  ctx.restore();
}

function drawTrail(ctx, trail) {
  if (trail.length < 2) return;
  for (let i = 1; i < trail.length; i++) {
    const t = i / trail.length;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.strokeStyle = `rgba(56, 189, 248, ${t * 0.8})`;
    ctx.lineWidth = t * 6;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = p.life / 35;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color ? p.color + Math.floor(alpha * 255).toString(16).padStart(2, "0") : `rgba(250,204,21,${alpha})`;
    ctx.fill();
  }
}

const makeGame = () => ({ fruits: [], particles: [], score: 0, over: false, combo: 0, lives: 3, trail: [], bg: null, pops: [] });

export default function GamePage() {
  const canvasRef  = useRef(null);
  const videoRef   = useRef(null);
  const gameRef    = useRef(makeGame());
  const bgImgRef   = useRef(null);

  const [score,    setScore]    = useState(0);
  const [lives,    setLives]    = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [combo,    setCombo]    = useState(0);
  const [roomId,   setRoomId]   = useState("public-room");
  const [mpScores, setMpScores] = useState({});
  const [loading,  setLoading]  = useState(true);
  const [camErr,   setCamErr]   = useState(false);

  /* ── Load user background ─────────────────────────────────── */
  useEffect(() => {
    api("/api/users/me")
      .then(({ user }) => {
        if (user?.selectedBackground) {
          gameRef.current.bg = user.selectedBackground;
          const img = new Image();
          img.src = user.selectedBackground;
          img.onload = () => { bgImgRef.current = img; };
        }
      })
      .catch(() => {});
  }, []);

  /* ── Socket (multiplayer) ──────────────────────────────────── */
  useEffect(() => {
    socket.connect();
    socket.emit("room:join", { roomId });
    socket.on("room:scores", setMpScores);
    socket.on("game:spawn", (fruit) => { gameRef.current.fruits.push(fruit); });
    return () => {
      socket.off("room:scores");
      socket.off("game:spawn");
      socket.disconnect();
    };
  }, [roomId]);

  /* ── Restart ───────────────────────────────────────────────── */
  const restart = useCallback(() => {
    const g = gameRef.current;
    g.fruits = []; g.particles = []; g.pops = [];
    g.score = 0; g.over = false; g.combo = 0; g.lives = 3; g.trail = [];
    setScore(0); setLives(3); setGameOver(false); setCombo(0);
  }, []);

  /* ── Save score on unmount ─────────────────────────────────── */
  useEffect(() => {
    return () => {
      const s = gameRef.current.score;
      if (s > 0) api("/api/users/score", { method: "POST", body: JSON.stringify({ score: s, mode: "webcam" }) }).catch(() => {});
    };
  }, []);

  /* ── Canvas game loop ──────────────────────────────────────── */
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx    = canvas.getContext("2d");
    let raf, lastSpawn = 0;

    const resize = () => {
      canvas.width  = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const tick = (t) => {
      const g = gameRef.current;
      const W = canvas.width, H = canvas.height;

      /* Spawn */
      const interval = Math.max(450, 950 - g.score * 0.4);
      if (t - lastSpawn > interval && !g.over) {
        const isBomb = Math.random() < 0.15;
        const fruit  = {
          id: crypto.randomUUID(),
          type: isBomb ? "bomb" : FRUIT_TYPES[(Math.random() * FRUIT_TYPES.length) | 0],
          x: 90 + Math.random() * (W - 180),
          y: H + 28,
          vx: (Math.random() - 0.5) * 3,
          vy: -(13 + Math.random() * 4.5),
          r: 28 + Math.random() * 6,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.07,
          sliced: false,
        };
        g.fruits.push(fruit);
        socket.emit("game:spawn", { roomId, fruit });
        lastSpawn = t;
      }

      /* Background */
      ctx.clearRect(0, 0, W, H);
      if (bgImgRef.current?.complete && bgImgRef.current.naturalWidth > 0) {
        ctx.drawImage(bgImgRef.current, 0, 0, W, H);
        ctx.fillStyle = "rgba(2,6,23,0.45)";
        ctx.fillRect(0, 0, W, H);
      } else {
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, "#020617");
        bgGrad.addColorStop(1, "#0a1628");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      }

      /* Filter out expired / off-screen fruits */
      const missed = g.fruits.filter((f) => !f.sliced && f.y > H + 70);
      if (missed.length && !g.over) {
        g.lives = Math.max(0, g.lives - missed.length);
        setLives(g.lives);
        if (g.lives <= 0) { g.over = true; setGameOver(true); }
      }
      g.fruits = g.fruits.filter((f) => f.y < H + 70 && !f.sliced);

      /* Draw & update fruits */
      for (const f of g.fruits) {
        f.vy += 0.26;
        f.x  += f.vx * 2;
        f.y  += f.vy * 2;
        f.rotation += f.rotSpeed;
        drawFruit(ctx, f);
      }

      /* Trail */
      drawTrail(ctx, g.trail);

      /* Particles */
      g.particles = g.particles.filter((p) => p.life > 0);
      for (const p of g.particles) { p.life--; p.x += p.vx; p.y += p.vy; p.vy += 0.05; }
      drawParticles(ctx, g.particles);

      /* Text pops (combo / score) */
      g.pops = g.pops.filter((p) => p.life > 0);
      for (const p of g.pops) {
        p.life--;
        p.y -= 1.2;
        ctx.save();
        ctx.globalAlpha = p.life / 40;
        ctx.font = `bold ${p.size}px Outfit, sans-serif`;
        ctx.textAlign = "center";
        ctx.fillStyle = p.color || "#facc15";
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      /* HUD: lives */
      const hearts = "❤️".repeat(g.lives) + "🖤".repeat(Math.max(0, 3 - g.lives));
      ctx.font = "22px serif";
      ctx.textAlign = "left";
      ctx.fillText(hearts, 14, 36);

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    setLoading(false);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [roomId]);

  /* ── Hand tracking ─────────────────────────────────────────── */
  useEffect(() => {
    let stream, alive = true;

    const setup = async () => {
      try {
        const video = videoRef.current;
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 360 } });
        video.srcObject = stream;
        await video.play();

        const hands = new Hands({
          locateFile: (f) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`,
        });
        hands.setOptions({ maxNumHands: 1, modelComplexity: 0, minDetectionConfidence: 0.6, minTrackingConfidence: 0.6 });

        let smoothHist = [];
        hands.onResults((result) => {
          if (!alive) return;
          const lm = result.multiHandLandmarks?.[0]?.[8];
          if (!lm) return;
          const canvas = canvasRef.current;
          const g      = gameRef.current;
          const raw    = { x: lm.x * canvas.width, y: lm.y * canvas.height };
          const sm     = movingAverage(smoothHist, raw, 6);
          smoothHist   = sm.trail;
          g.trail      = [...g.trail, sm.point].slice(-12);

          if (g.trail.length < 2 || g.over) return;
          const a = g.trail[g.trail.length - 2];
          const b = g.trail[g.trail.length - 1];
          const speed = Math.hypot(b.x - a.x, b.y - a.y);
          if (speed < 10) { g.combo = 0; setCombo(0); return; }

          for (const fruit of g.fruits) {
            if (fruit.sliced) continue;
            const dist = Math.hypot(fruit.x - b.x, fruit.y - b.y);
            if (dist < fruit.r + 6) {
              fruit.sliced = true;
              if (fruit.type === "bomb") {
                g.over = true;
                setGameOver(true);
                /* Explosion particles */
                for (let i = 0; i < 30; i++) {
                  const angle = Math.random() * Math.PI * 2;
                  const spd   = 2 + Math.random() * 5;
                  g.particles.push({ x: fruit.x, y: fruit.y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd, life: 40, size: 4, color: "#ef4444" });
                }
              } else {
                g.combo++;
                const add = 10 + (g.combo > 1 ? g.combo * 5 : 0);
                g.score += add;
                setScore(g.score);
                setCombo(g.combo);
                socket.emit("room:score", { roomId, score: g.score });

                /* Slice particles */
                for (let i = 0; i < 20; i++) {
                  const angle = Math.random() * Math.PI * 2;
                  const spd   = 1.5 + Math.random() * 4;
                  g.particles.push({ x: fruit.x, y: fruit.y, vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd - 1, life: 35, size: 3 + Math.random() * 3, color: FRUIT_COLOR[fruit.type] });
                }

                /* Score pop */
                g.pops.push({ x: fruit.x, y: fruit.y - 20, text: g.combo > 1 ? `×${g.combo} COMBO! +${add}` : `+${add}`, color: g.combo > 2 ? "#f97316" : "#facc15", size: g.combo > 1 ? 22 : 18, life: 40 });

                /* Tiny audio click */
                try {
                  const ctx2 = new AudioContext();
                  const osc  = ctx2.createOscillator();
                  const gain = ctx2.createGain();
                  osc.connect(gain); gain.connect(ctx2.destination);
                  osc.frequency.value = 520 + g.combo * 40;
                  gain.gain.setValueAtTime(0.15, ctx2.currentTime);
                  gain.gain.exponentialRampToValueAtTime(0.001, ctx2.currentTime + 0.12);
                  osc.start(); osc.stop(ctx2.currentTime + 0.12);
                } catch { /* ignore */ }
              }
            }
          }
        });

        const loop = async () => { if (!alive) return; await hands.send({ image: video }); requestAnimationFrame(loop); };
        loop();
      } catch {
        setCamErr(true);
        setLoading(false);
      }
    };

    setup();
    return () => { alive = false; if (stream) stream.getTracks().forEach((t) => t.stop()); };
  }, [roomId]);

  /* ── Render ────────────────────────────────────────────────── */
  return (
    <div className="mx-auto max-w-6xl px-4 pb-6">
      {/* HUD bar */}
      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        <div className="flex items-center gap-2 rounded-xl bg-slate-800/80 px-4 py-2 border border-slate-700/50">
          <span className="text-slate-400">Score</span>
          <span className="font-bold text-emerald-400 text-lg">{score}</span>
        </div>
        {combo > 1 && (
          <div className="animate-pulse-glow rounded-xl bg-orange-500/20 border border-orange-500/40 px-4 py-2">
            <span className="font-bold text-orange-400">×{combo} Combo! 🔥</span>
          </div>
        )}
        <label className="rounded-xl bg-slate-800/80 px-3 py-2 border border-slate-700/50 text-slate-300">
          Room:
          <input
            className="ml-2 rounded-lg bg-slate-700 px-2 py-0.5 text-white text-sm outline-none"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          />
        </label>
        <div className="rounded-xl bg-slate-800/80 px-4 py-2 border border-slate-700/50 text-slate-300">
          🌐 {Object.entries(mpScores).map(([u, s]) => `${u}: ${s}`).join(" | ") || "No others online"}
        </div>
      </div>

      {/* Game canvas */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-700/60" style={{ height: "70vh" }}>
        {loading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 gap-4">
            <div className="text-5xl animate-float">🍉</div>
            <p className="text-slate-300 font-semibold">Loading hand tracking…</p>
            <div className="h-1 w-40 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full w-1/2 rounded-full animate-pulse" style={{ background: "linear-gradient(90deg, #4ade80, #22d3ee)" }} />
            </div>
          </div>
        )}
        {camErr && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 gap-3 text-center px-8">
            <div className="text-5xl">📷</div>
            <h2 className="text-xl font-bold text-red-400">Camera not available</h2>
            <p className="text-slate-400 text-sm">Please allow camera access and reload the page to use hand tracking.</p>
          </div>
        )}
        {gameOver && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 backdrop-blur-sm">
            <div className="card text-center animate-slide-up px-10 py-8">
              <div className="text-6xl mb-3">💀</div>
              <h2 className="text-3xl font-extrabold text-red-400 mb-1">Game Over</h2>
              <p className="text-slate-300 mb-2">Final score: <span className="font-bold text-white text-xl">{score}</span></p>
              <p className="text-slate-500 text-sm mb-6">Best combo: ×{combo}</p>
              <button id="restart-btn" onClick={restart} className="btn-primary w-full">
                🔄 Play Again
              </button>
            </div>
          </div>
        )}
        <canvas ref={canvasRef} className="h-full w-full" style={{ display: "block" }} />
      </div>

      {/* Webcam preview */}
      <div className="mt-3 flex items-center gap-3">
        <video ref={videoRef} className="h-20 rounded-xl border border-slate-700/60" muted playsInline />
        <p className="text-xs text-slate-500 leading-relaxed">
          🖐 Point your index finger at the camera and swipe quickly to slice fruits.<br />
          Avoid the <strong className="text-slate-400">💣 bombs</strong> — you have 3 ❤️ lives per round.
        </p>
      </div>
    </div>
  );
}

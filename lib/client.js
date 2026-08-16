window.__ModuleLoader__.load({
  id: 'dsh-nailong-fly',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    // =========================================================================
    // dsh-nailong-fly client bundle
    // -------------------------------------------------------------------------
    // 奶龙快飞 — Flappy-Bird 风格小游戏（小鸟换成奶龙），并带一条与「目标」栏
    // 同排的进度条（带播放键）：agent 回复期间出现；点击展开游戏；得分从「梁子」
    // 冲向「梁圣」；游戏收回后进度条依然保留。
    //
    // The bundle is a single CJS factory over the client module table; it only
    // depends on `react` (a seed module). UI registers into the
    // `conversation.input.dock` slot — the same full-width strip row where the
    // GoalBar (「目标」栏) lives — via the standard slots service.
    // =========================================================================
    const React = require('react');
    const { useState, useEffect, useRef, useCallback, useMemo } = React;
    const h = React.createElement;

    // ---- identity -----------------------------------------------------------
    const PLUGIN_ID = 'dsh-nailong-fly';
    const STORAGE_KEY = 'dsh-nailong-fly:best';
    const MAX_SCORE = 20; // 梁圣 threshold — progress bar 100% at 20 pipes.

    // ---- rank ladder: 得分从「梁子」冲向「梁圣」 ------------------------------
    const RANKS = [
      { name: '梁子', min: 0 },
      { name: '梁者', min: 3 },
      { name: '梁士', min: 6 },
      { name: '梁师', min: 10 },
      { name: '梁王', min: 15 },
      { name: '梁圣', min: MAX_SCORE },
    ];

    /** Highest rank whose threshold the score reaches. */
    function rankFor(score) {
      let rank = RANKS[0];
      for (const r of RANKS) if (score >= r.min) rank = r;
      return rank;
    }

    /** 0..100 progress from 梁子 to 梁圣 for the strip bar. */
    function progressFor(best) {
      return Math.max(0, Math.min(100, Math.round((best / MAX_SCORE) * 100)));
    }

    /** Best-score helpers with safe storage (no throw on private mode). */
    function readBest() {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const n = raw === null ? 0 : Number(raw);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      } catch { return 0; }
    }
    function writeBest(score) {
      try { window.localStorage.setItem(STORAGE_KEY, String(score)); } catch { /* ignore */ }
    }

    // ---- styles (injected like official client bundles) ---------------------
    const CSS_ID = 'dsh-nailong-fly/styles';
    const CSS = `
.nlf-dock{box-sizing:border-box;width:calc(100% - var(--dsh-composer-side-clearance, 0px) - var(--dsh-composer-side-clearance, 0px) - var(--dsh-composer-dock-inset, 0px) - var(--dsh-composer-dock-inset, 0px) - var(--dsh-composer-dock-inset, 0px) - var(--dsh-composer-dock-inset, 0px));margin:0 auto}
.nlf-bar{box-sizing:border-box;width:100%;max-width:calc(var(--dsh-composer-card-max-width, 760px) - 4 * var(--dsh-composer-dock-inset, 0px));border:1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.35));background:var(--dsw-specific-tip, rgba(128,128,128,.12));border-radius:12px;height:36px;margin:0 auto;padding:4px 6px 4px 10px;display:flex;align-items:center;gap:10px}
.nlf-playBtn{width:28px;height:28px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:999px;background:var(--dsw-alias-state-business-primary, #4f7cff);color:#fff;cursor:pointer;font-size:13px;line-height:1;padding:0;transition:filter .15s ease}
.nlf-playBtn:hover{filter:brightness(1.12)}
.nlf-playBtn:active{filter:brightness(.95)}
.nlf-track{flex:1;min-width:0;height:8px;border-radius:999px;background:var(--dsw-alias-bg-fill, rgba(128,128,128,.22));position:relative;overflow:hidden}
.nlf-fill{position:absolute;inset:0 auto 0 0;width:0%;border-radius:999px;background:linear-gradient(90deg,#5bd06f,#8edc4a 55%,#ffd33d);transition:width .45s cubic-bezier(.2,.8,.2,1)}
.nlf-fill.running{background:linear-gradient(90deg,#5bd06f,#8edc4a,#ffd33d,#8edc4a,#5bd06f);background-size:220% 100%;animation:nlf-shimmer 1.15s linear infinite}
@keyframes nlf-shimmer{0%{background-position:0% 0}100%{background-position:-220% 0}}
.nlf-labels{flex:none;display:flex;align-items:center;gap:6px;font-size:12px;line-height:1;color:var(--dsw-alias-label-secondary, #9aa1ad);white-space:nowrap}
.nlf-rankBadge{flex:none;display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;line-height:1;color:var(--dsw-alias-label-primary, #e8eaf0);white-space:nowrap}
.nlf-rankBadge em{font-style:normal;color:#ffb340}
.nlf-rankBadge.running em{color:var(--dsw-alias-state-business-primary, #6f9bff)}
.nlf-hint{flex:none;font-size:11px;line-height:1;color:var(--dsw-alias-label-caption, #7b8291);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px}
.nlf-game{box-sizing:border-box;width:100%;max-width:calc(var(--dsh-composer-card-max-width, 760px) - 4 * var(--dsh-composer-dock-inset, 0px));margin:8px auto 0;border:1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.35));background:var(--dsw-alias-bg-base, rgba(20,22,28,.96));border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:8px}
.nlf-gameHead{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 2px}
.nlf-gameTitle{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:700;color:var(--dsw-alias-label-primary, #e8eaf0)}
.nlf-logo{border-radius:50%;background:radial-gradient(circle at 35% 30%, #ffffff, #eaf1c6 70%);box-shadow:0 1px 3px rgba(0,0,0,.22);flex:none}
.nlf-gameClose{width:26px;height:26px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:none;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary, #7b8291);cursor:pointer;font-size:13px;padding:0}
.nlf-gameClose:hover{background:var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.14));color:var(--dsw-alias-label-primary, #e8eaf0)}
.nlf-canvasWrap{width:100%;display:flex;justify-content:center}
.nlf-canvas{display:block;width:100%;max-width:380px;height:auto;border-radius:10px;background:#7ec8f4;touch-action:none;cursor:pointer;user-select:none;-webkit-user-select:none}
.nlf-gameOver{width:100%;display:flex;flex-direction:column;align-items:center;gap:8px;padding:4px 0 2px}
.nlf-goRow{display:flex;align-items:center;gap:14px}
.nlf-goScore{font-size:26px;font-weight:800;line-height:1;color:var(--dsw-alias-label-primary, #e8eaf0)}
.nlf-goRank{font-size:14px;font-weight:700;color:#ffb340;line-height:1}
.nlf-goBest{font-size:12px;color:var(--dsw-alias-label-secondary, #9aa1ad);line-height:1}
.nlf-restart{height:30px;padding:0 16px;border:none;border-radius:999px;background:var(--dsw-alias-state-business-primary, #4f7cff);color:#fff;font-size:13px;font-weight:600;cursor:pointer}
.nlf-restart:hover{filter:brightness(1.1)}
.nlf-restart:active{filter:brightness(.95)}
.nlf-tip{font-size:11px;color:var(--dsw-alias-label-caption, #7b8291);line-height:1}
@media (max-width:560px){.nlf-hint{display:none}}
`;
    if (typeof document !== 'undefined' && !document.querySelector('style[data-plugin-css="' + CSS_ID + '"]')) {
      const tag = document.createElement('style');
      tag.dataset.plugin = PLUGIN_ID;
      tag.dataset.pluginCss = CSS_ID;
      tag.textContent = CSS;
      document.head.appendChild(tag);
    }

    // =========================================================================
    // 奶龙 drawing — a chubby yellow-green dragon drawn with canvas primitives
    // (body, belly, horns, flapping wings, big eyes, rosy cheeks).
    // =========================================================================
    // =========================================================================
    // 奶龙 sprite — the user-supplied transparent PNG, embedded as a data URI
    // (white background already keyed out). Falls back to the canvas drawing
    // until the image decodes (or if it ever fails to load).
    // =========================================================================
    const NAILONG_DATA = 'data:image/png;base64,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';
    let nailongSprite = null;
    const nailongReadyCbs = new Set();
    function onNailongReady(cb) { nailongReadyCbs.add(cb); return () => nailongReadyCbs.delete(cb); }
    (function loadNailong() {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        nailongSprite = c;
        for (const cb of nailongReadyCbs) cb();
        nailongReadyCbs.clear();
      };
      img.src = NAILONG_DATA;
    })();

    function drawBird(ctx, x, y, r, t, tilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      if (nailongSprite) {
        const d = r * 2.9; // sprite drawn a touch larger than the hit circle
        ctx.drawImage(nailongSprite, -d / 2, -d / 2, d, d);
      } else {
        drawNaiLong(ctx, 0, 0, r, t, tilt);
      }
      ctx.restore();
    }

    function drawNaiLong(ctx, x, y, r, t, tilt) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      const wing = Math.sin(t * 0.02) * 0.6;

      // tail (behind, left)
      ctx.save();
      ctx.rotate(-0.85);
      ctx.fillStyle = '#bcd648';
      ctx.beginPath();
      ctx.ellipse(-r * 0.95, r * 0.28, r * 0.55, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // back wing
      ctx.save();
      ctx.translate(-r * 0.35, -r * 0.25);
      ctx.rotate(-0.7 + wing * 0.5);
      ctx.fillStyle = '#b7d94e';
      ctx.beginPath();
      ctx.ellipse(-r * 0.5, 0, r * 0.42, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // feet (two little nubs)
      ctx.fillStyle = '#f2b84b';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * r * 0.34, r * 0.86, r * 0.2, r * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // body — chubby round blob (head + body fused, 奶龙 signature look)
      const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.35, r * 0.1, 0, 0, r * 1.05);
      grad.addColorStop(0, '#eef36f');
      grad.addColorStop(0.6, '#d7e55a');
      grad.addColorStop(1, '#bcd24a');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#8fae2f';
      ctx.lineWidth = Math.max(2, r * 0.08);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95, r * 0.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // cream belly
      ctx.fillStyle = '#fbf4d4';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.34, r * 0.6, r * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();

      // horns (two little nubs)
      ctx.fillStyle = '#ffb347';
      ctx.strokeStyle = '#d9881f';
      ctx.lineWidth = Math.max(1.5, r * 0.05);
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * r * 0.45, -r * 0.68);
        ctx.rotate(s * 0.35);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.12, r * 0.14, r * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // front wing / arm (flapping)
      ctx.save();
      ctx.translate(r * 0.55, -r * 0.05);
      ctx.rotate(0.5 + wing);
      ctx.fillStyle = '#c6dd4e';
      ctx.strokeStyle = '#8fae2f';
      ctx.lineWidth = Math.max(1.5, r * 0.05);
      ctx.beginPath();
      ctx.ellipse(r * 0.45, 0, r * 0.4, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // eyes — big and expressive (the anti-"green ball" feature)
      for (const s of [-1, 1]) {
        const ex = s * r * 0.38;
        const ey = -r * 0.24;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#6b7f22';
        ctx.lineWidth = Math.max(1, r * 0.04);
        ctx.beginPath();
        ctx.ellipse(ex, ey, r * 0.28, r * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#2a2a2a';
        ctx.beginPath();
        ctx.arc(ex + s * r * 0.04, ey + r * 0.02, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + s * r * 0.09, ey - r * 0.08, r * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }

      // rosy cheeks
      ctx.fillStyle = 'rgba(255,150,150,.7)';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * r * 0.68, r * 0.06, r * 0.14, r * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // smile
      ctx.strokeStyle = '#5a6b2a';
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(r * 0.04, r * 0.12, r * 0.24, 0.25, Math.PI - 0.25);
      ctx.stroke();

      ctx.restore();
    }

    // A static 奶龙 head rendered into a small canvas — used as the game logo.
    function NaiLongLogo(props) {
      const { size = 32 } = props;
      const ref = useRef(null);
      useEffect(() => {
        let cancelled = false;
        const c = ref.current;
        const render = () => {
          if (!c) return;
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          c.width = size * dpr;
          c.height = size * dpr;
          const cx = c.getContext('2d');
          cx.scale(dpr, dpr);
          cx.clearRect(0, 0, size, size);
          if (nailongSprite) {
            cx.drawImage(nailongSprite, size * 0.06, size * 0.06, size * 0.88, size * 0.88);
          } else {
            drawNaiLong(cx, size / 2, size / 2 + size * 0.02, size * 0.44, 0, 0);
          }
        };
        render();
        const off = onNailongReady(() => { if (!cancelled) render(); });
        return () => { cancelled = true; off(); };
      }, [size]);
      return h('canvas', { ref, className: 'nlf-logo', style: { width: size + 'px', height: size + 'px' } });
    }

    // =========================================================================
    // 奶龙快飞 game — a faithful Flappy Bird clone on a canvas.
    // =========================================================================
    const GAME_W = 360;
    const GAME_H = 500;
    const GROUND_H = 64;
    const BIRD_R = 18;
    const BIRD_X = 82;
    const GRAVITY = 0.18;
    const FLAP = -5.2;
    const PIPE_W = 62;
    const PIPE_GAP = 210;
    const PIPE_SPACING = 250;
    const PIPE_SPEED = 1.5;
    const MAX_FALL = 4.5;

    function NaiLongGame(props) {
      const { onBest } = props;
      const canvasRef = useRef(null);
      const [phase, setPhase] = useState('ready'); // ready | playing | over
      const [score, setScore] = useState(0);
      const [final, setFinal] = useState(0);
      const stateRef = useRef(null);
      const scoreRef = useRef(0);

      // Frame loop: everything game-side lives in stateRef (no re-render churn).
      useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = GAME_W * dpr;
        canvas.height = GAME_H * dpr;
        ctx.scale(dpr, dpr);

        const s = stateRef.current = {
          phase: 'ready',
          birdY: GAME_H * 0.45,
          vy: 0,
          tilt: 0,
          pipes: [],
          frame: 0,
          t: 0,
          nextPipeFrame: 120,
          raf: 0,
        };

        function flap() {
          if (s.phase !== 'playing') return;
          s.vy = FLAP;
        }

        function start() {
          s.phase = 'playing';
          s.birdY = GAME_H * 0.45;
          s.vy = 0;
          s.pipes = [];
          s.nextPipeFrame = 120;
          scoreRef.current = 0;
          setScore(0);
          setPhase('playing');
        }

        function gameOver() {
          s.phase = 'over';
          const finalScore = scoreRef.current;
          setFinal(finalScore);
          setPhase('over');
          // Compare against the authoritative stored best (the prop may be
          // stale inside this mount-time closure).
          if (finalScore > readBest()) {
            writeBest(finalScore);
            onBest(finalScore);
          }
        }

        function tick() {
          s.frame += 1;
          s.t += 1;
          if (s.phase === 'playing') {
            s.vy += GRAVITY;
            s.vy = Math.min(s.vy, MAX_FALL);
            s.birdY += s.vy;
            s.tilt = Math.max(-0.5, Math.min(1.1, s.vy * 0.09));
            // spawn pipes
            s.nextPipeFrame -= 1;
            if (s.nextPipeFrame <= 0) {
              s.nextPipeFrame = PIPE_SPACING;
              const gapY = 100 + Math.random() * (GAME_H - GROUND_H - PIPE_GAP - 200);
              s.pipes.push({ x: GAME_W, gapY, scored: false });
            }
            // move pipes + scoring
            for (const p of s.pipes) {
              p.x -= PIPE_SPEED;
              if (!p.scored && p.x + PIPE_W < BIRD_X - BIRD_R) {
                p.scored = true;
                scoreRef.current += 1;
                setScore(scoreRef.current);
              }
            }
            s.pipes = s.pipes.filter((p) => p.x + PIPE_W > -10);
            // collisions — ceiling just clamps (no "sky death"); the ground and
            // the two pipe rectangles end the run. The hit circle is slightly
            // smaller than the sprite so it feels fair.
            if (s.birdY < BIRD_R) { s.birdY = BIRD_R; s.vy = Math.max(0, s.vy); }
            if (s.birdY + BIRD_R >= GAME_H - GROUND_H) {
              gameOver();
            } else {
              const hitR = BIRD_R * 0.78;
              for (const p of s.pipes) {
                const left = p.x;
                const right = p.x + PIPE_W;
                const cx = Math.max(left, Math.min(BIRD_X, right));
                // top pipe spans y in [0, gapY]
                const topCy = Math.min(s.birdY, p.gapY);
                const dTop = (BIRD_X - cx) * (BIRD_X - cx) + (s.birdY - topCy) * (s.birdY - topCy);
                // bottom pipe spans y in [gapY + PIPE_GAP, ground]
                const botCy = Math.max(s.birdY, p.gapY + PIPE_GAP);
                const dBot = (BIRD_X - cx) * (BIRD_X - cx) + (s.birdY - botCy) * (s.birdY - botCy);
                if (dTop < hitR * hitR || dBot < hitR * hitR) { gameOver(); break; }
              }
            }
          } else if (s.phase === 'ready') {
            // gentle bobbing while waiting
            s.birdY = GAME_H * 0.45 + Math.sin(s.t * 0.03) * 8;
            s.tilt = 0;
          }
          draw();
          s.raf = requestAnimationFrame(tick);
        }

        function draw() {
          // sky
          const sky = ctx.createLinearGradient(0, 0, 0, GAME_H);
          sky.addColorStop(0, '#6ec6f2');
          sky.addColorStop(1, '#cdeffb');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, GAME_W, GAME_H);
          // sun + clouds
          ctx.fillStyle = 'rgba(255,244,170,.9)';
          ctx.beginPath();
          ctx.arc(300, 64, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.85)';
          for (const [cx, cy, r] of [[70, 84, 20], [96, 78, 15], [52, 78, 14], [250, 140, 17], [272, 133, 12]]) {
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
          }
          // pipes
          for (const p of s.pipes) {
            ctx.fillStyle = '#3f9e2e';
            ctx.strokeStyle = '#2c721f';
            ctx.lineWidth = 3;
            ctx.fillRect(p.x, 0, PIPE_W, p.gapY);
            ctx.strokeRect(p.x, 0, PIPE_W, p.gapY);
            ctx.fillRect(p.x, p.gapY + PIPE_GAP, PIPE_W, GAME_H - GROUND_H - (p.gapY + PIPE_GAP));
            ctx.strokeRect(p.x, p.gapY + PIPE_GAP, PIPE_W, GAME_H - GROUND_H - (p.gapY + PIPE_GAP));
            // caps
            ctx.fillStyle = '#58bd42';
            ctx.fillRect(p.x - 4, p.gapY - 18, PIPE_W + 8, 18);
            ctx.fillRect(p.x - 4, p.gapY + PIPE_GAP, PIPE_W + 8, 18);
          }
          // ground
          const groundY = GAME_H - GROUND_H;
          ctx.fillStyle = '#d9b35f';
          ctx.fillRect(0, groundY, GAME_W, GROUND_H);
          ctx.fillStyle = '#7ec34a';
          ctx.fillRect(0, groundY, GAME_W, 8);
          ctx.strokeStyle = '#4e8f2c';
          ctx.lineWidth = 2;
          for (let gx = 0; gx < GAME_W; gx += 34) {
            const off = (s.frame * PIPE_SPEED) % 34;
            ctx.beginPath();
            ctx.moveTo(gx - off, groundY + 18);
            ctx.lineTo(gx - off + 14, groundY + 18);
            ctx.stroke();
          }
          // bird
          drawBird(ctx, BIRD_X, s.birdY, BIRD_R, s.t, s.tilt);
          // score during play
          if (s.phase === 'playing' || s.phase === 'over') {
            ctx.fillStyle = 'rgba(255,255,255,.92)';
            ctx.strokeStyle = 'rgba(20,30,40,.6)';
            ctx.lineWidth = 4;
            ctx.font = 'bold 34px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText(String(scoreRef.current), GAME_W / 2, 52);
            ctx.fillText(String(scoreRef.current), GAME_W / 2, 52);
          }
          // ready hint
          if (s.phase === 'ready') {
            ctx.fillStyle = 'rgba(255,255,255,.95)';
            ctx.strokeStyle = 'rgba(20,30,40,.5)';
            ctx.lineWidth = 3;
            ctx.font = 'bold 16px ui-sans-serif, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.strokeText('点击 / 空格 起飞', GAME_W / 2, GAME_H * 0.3);
            ctx.fillText('点击 / 空格 起飞', GAME_W / 2, GAME_H * 0.3);
          }
        }

        function onPointer(e) {
          if (e.cancelable) e.preventDefault();
          if (s.phase === 'ready') start();
          else if (s.phase === 'playing') flap();
        }

        function onKey(e) {
          const tag = (e.target && e.target.tagName) || '';
          if (tag === 'TEXTAREA' || tag === 'INPUT' || e.target && e.target.isContentEditable) return;
          if (e.code === 'Space' || e.code === 'ArrowUp') {
            e.preventDefault();
            onPointer(e);
          }
        }

        canvas.addEventListener('pointerdown', onPointer);
        window.addEventListener('keydown', onKey);
        s.raf = requestAnimationFrame(tick);

        // expose restart to the DOM button
        canvas.dataset.restart = '1';
        const restartHandler = () => { if (s.phase === 'over') start(); };
        canvas.parentElement && canvas.parentElement.addEventListener('click', (e) => {
          if (e.target === canvas) restartHandler();
        });

        return () => {
          cancelAnimationFrame(s.raf);
          canvas.removeEventListener('pointerdown', onPointer);
          window.removeEventListener('keydown', onKey);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, []);

      const currentRank = useMemo(() => rankFor(final), [final]);

      return h('div', { className: 'nlf-canvasWrap' },
        h('canvas', { ref: canvasRef, className: 'nlf-canvas', width: GAME_W, height: GAME_H }),
        phase === 'over' && h('div', { className: 'nlf-gameOver' },
          h('div', { className: 'nlf-goRow' },
            h('span', { className: 'nlf-goScore' }, String(final)),
            h('span', { className: 'nlf-goRank' }, '段位 ' + currentRank.name),
            h('span', { className: 'nlf-goBest' }, '最佳 ' + Math.max(readBest(), final)),
          ),
          h('button', {
            type: 'button',
            className: 'nlf-restart',
            onClick: () => {
              const s = stateRef.current;
              if (s && s.phase === 'over') {
                s.phase = 'playing';
                s.birdY = GAME_H * 0.45;
                s.vy = 0;
                s.pipes = [];
                s.nextPipeFrame = 120;
                scoreRef.current = 0;
                setScore(0);
                setPhase('playing');
              }
            },
          }, '再来一局'),
          h('div', { className: 'nlf-tip' }, '得分从「梁子」冲向「梁圣」'),
        ),
      );
    }

    // =========================================================================
    // Dock strip — the row beside/under the 「目标」bar. Visible while the agent
    // is replying OR after the game has been played (so it survives collapse).
    // =========================================================================
    function NaiLongFlyDock(props) {
      const session = props.session || {};
      const running = session.running === true;
      const [best, setBest] = useState(0);
      const [expanded, setExpanded] = useState(false);
      useEffect(() => { setBest(readBest()); }, []);

      // Appears during agent replies; stays once the game has been played.
      const visible = running || expanded || best > 0;
      if (!visible) return null;

      const progress = progressFor(best);
      const rank = rankFor(best);
      const rankIndex = RANKS.findIndex((r) => r.name === rank.name);
      const nextRank = RANKS[rankIndex + 1];

      return h('div', { className: 'nlf-dock', 'data-plugin': PLUGIN_ID },
        h('div', { className: 'nlf-bar' },
          h('button', {
            type: 'button',
            className: 'nlf-playBtn',
            title: expanded ? '收回游戏' : '展开游戏',
            onClick: () => setExpanded((v) => !v),
          }, expanded ? '⏸' : '▶'),
          h('div', { className: 'nlf-track' },
            h('div', {
              className: 'nlf-fill' + (running ? ' running' : ''),
              style: running ? undefined : { width: progress + '%' },
            }),
          ),
          h('div', { className: 'nlf-labels' },
            h('span', null, '梁子'),
            h('span', null, '→'),
            h('span', null, '梁圣'),
          ),
          h('div', {
            className: 'nlf-rankBadge' + (running ? ' running' : ''),
            title: running ? 'agent 回复中…' : (nextRank ? '下一段位：' + nextRank.name + '（' + nextRank.min + ' 分）' : '已达巅峰'),
          },
            h('em', null, running ? '回复中' : rank.name),
            h('span', null, best > 0 ? best + ' 分' : ''),
          ),
          !running && best > 0 && h('div', { className: 'nlf-hint' }, nextRank
            ? '距 ' + nextRank.name + ' 还差 ' + Math.max(1, nextRank.min - best) + ' 分'
            : '已达「梁圣」，奶龙无敌！'),
        ),
        expanded && h('div', { className: 'nlf-game' },
          h('div', { className: 'nlf-gameHead' },
            h('div', { className: 'nlf-gameTitle' },
              h(NaiLongLogo, { size: 28 }),
              h('span', null, '奶龙快飞'),
            ),
            h('button', {
              type: 'button',
              className: 'nlf-gameClose',
              title: '收回',
              onClick: () => setExpanded(false),
            }, '✕'),
          ),
          h(NaiLongGame, { best, onBest: setBest }),
        ),
      );
    }

    // =========================================================================
    // Plugin entry: services + registration into the input dock strip row.
    // =========================================================================
    const inject = ['slots', 'sessions'];

    function apply(ctx) {
      // The dock slot is declared by @deepseek-ai/dsh-client-ui-conversation;
      // slots.inject waits for the declaration before registering (same pattern
      // as dsh-client-ui-goal's GoalDock).
      ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
        name: 'conversation.input.dock',
        id: 'nailong-fly',
        order: 20,
        registrant: PLUGIN_ID,
      }, NaiLongFlyDock));
    }

    exports.NaiLongFlyDock = NaiLongFlyDock;
    exports.apply = apply;
    exports.inject = inject;
    return module.exports;
  }
});

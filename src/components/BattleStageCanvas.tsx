import { useEffect, useRef } from 'react';
import { ActiveEffect, MonsterForm, RivalEffect } from '../types/monster';

interface BattleStageCanvasProps {
  form: MonsterForm;
  playerName: string;
  rivalName: string;
  playerHp: number;
  playerMaxHp: number;
  rivalHp: number;
  rivalMaxHp: number;
  isShielded: boolean;
  isRivalShielded: boolean;
  frozenTurns: number;
  battleResult: 'ongoing' | 'player_won' | 'rival_won';
  isBusy: boolean;
  playerImageSrc: string;
  rivalImageSrc: string;
  activeEffect: ActiveEffect;
  rivalEffect: RivalEffect;
  onPlayAgain: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function buildLightningBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number
): BoltSegment[] {
  if (displace < 8) {
    return [{ x1, y1, x2, y2 }];
  }
  const midX = (x1 + x2) / 2 + (Math.random() - 0.5) * displace;
  const midY = (y1 + y2) / 2 + (Math.random() - 0.5) * displace * 0.45;
  return [
    ...buildLightningBolt(x1, y1, midX, midY, displace * 0.55),
    ...buildLightningBolt(midX, midY, x2, y2, displace * 0.55),
  ];
}

export function BattleStageCanvas({
  form,
  playerName,
  rivalName,
  playerHp,
  playerMaxHp,
  rivalHp,
  rivalMaxHp,
  isShielded,
  isRivalShielded,
  frozenTurns,
  battleResult,
  isBusy,
  playerImageSrc,
  rivalImageSrc,
  activeEffect,
  rivalEffect,
  onPlayAgain,
}: BattleStageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerImgRef = useRef<HTMLImageElement | null>(null);
  const rivalImgRef = useRef<HTMLImageElement | null>(null);

  const stateRef = useRef({
    form,
    playerHp,
    playerMaxHp,
    rivalHp,
    rivalMaxHp,
    isShielded,
    isRivalShielded,
    frozenTurns,
  });

  useEffect(() => {
    stateRef.current = {
      form,
      playerHp,
      playerMaxHp,
      rivalHp,
      rivalMaxHp,
      isShielded,
      isRivalShielded,
      frozenTurns,
    };
  }, [form, playerHp, playerMaxHp, rivalHp, rivalMaxHp, isShielded, isRivalShielded, frozenTurns]);

  const animRef = useRef<{
    playerAction: {
      type: NonNullable<ActiveEffect>['type'];
      start: number;
      duration: number;
      value?: number;
      isCrit?: boolean;
      blocked?: boolean;
      key: number;
    } | null;
    rivalAction: {
      type: NonNullable<RivalEffect>['type'];
      start: number;
      duration: number;
      damage?: number;
      heal?: number;
      isCrit?: boolean;
      key: number;
    } | null;
    particles: Particle[];
    floatingTexts: FloatingText[];
    bolts: { segments: BoltSegment[]; color: string; alpha: number }[];
    shakeMag: number;
    flashAlpha: number;
    flashColor: string;
    lastPlayerKey: number;
    lastRivalKey: number;
  }>({
    playerAction: null,
    rivalAction: null,
    particles: [],
    floatingTexts: [],
    bolts: [],
    shakeMag: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
    lastPlayerKey: 0,
    lastRivalKey: 0,
  });

  // Load character images
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = playerImageSrc;
    img.onload = () => {
      playerImgRef.current = img;
    };
  }, [playerImageSrc]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = rivalImageSrc;
    img.onload = () => {
      rivalImgRef.current = img;
    };
  }, [rivalImageSrc]);

  // Trigger player action sequences on canvas
  useEffect(() => {
    if (!activeEffect || activeEffect.key === animRef.current.lastPlayerKey) return;
    animRef.current.lastPlayerKey = activeEffect.key;
    const now = performance.now();
    const duration =
      activeEffect.type === 'lightning'
        ? 820
        : activeEffect.type === 'arrow'
          ? 740
          : activeEffect.type === 'shield'
            ? 760
            : 660;

    animRef.current.playerAction = {
      type: activeEffect.type,
      start: now,
      duration,
      value: activeEffect.value,
      isCrit: activeEffect.isCrit,
      blocked: activeEffect.blocked,
      key: activeEffect.key,
    };

    if (activeEffect.overusePenalty && activeEffect.overusePenalty > 0) {
      animRef.current.floatingTexts.push({
        x: 250,
        y: 62,
        vy: -0.95,
        text: `-${activeEffect.overusePenalty.toLocaleString()} MP OVERUSE!`,
        color: '#fda4af',
        life: 0,
        maxLife: 62,
        scale: 1.02,
      });
    }

    const spawnBurst = (cx: number, cy: number, colors: string[], count: number, speed = 5.5) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = speed * (0.45 + Math.random() * 0.9);
        animRef.current.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 1.2,
          size: 2.5 + Math.random() * 4,
          color: colors[i % colors.length],
          alpha: 1,
          life: 0,
          maxLife: 28 + Math.random() * 20,
        });
      }
    };

    if (activeEffect.type === 'shield') {
      spawnBurst(250, 165, ['#34d399', '#a3e635', '#f472b6', '#ffffff'], 26, 4.8);
      animRef.current.floatingTexts.push({
        x: 250,
        y: 95,
        vy: -1.1,
        text: 'SHIELD GUARD!',
        color: '#6ee7b7',
        life: 0,
        maxLife: 48,
        scale: 1,
      });
    } else if (activeEffect.type === 'arrow') {
      spawnBurst(300, 165, ['#f472b6', '#fb7185', '#a3e635'], 18, 5);
    } else if (activeEffect.type === 'lightning') {
      animRef.current.bolts = [
        { segments: buildLightningBolt(260, 100, 740, 160, 42), color: '#fde047', alpha: 1 },
        { segments: buildLightningBolt(740, 14, 740, 165, 36), color: '#e879f9', alpha: 1 },
      ];
      animRef.current.shakeMag = 10;
      animRef.current.flashAlpha = 0.28;
      animRef.current.flashColor = '#fde047';
      spawnBurst(740, 160, ['#fde047', '#c084fc', '#f472b6', '#ffffff'], 34, 7.2);
    } else if (activeEffect.type === 'roar') {
      spawnBurst(250, 160, ['#f472b6', '#f9a8d4', '#fde047'], 24, 5.2);
      animRef.current.shakeMag = 5;
      animRef.current.floatingTexts.push({
        x: 250,
        y: 88,
        vy: -1.2,
        text: 'ROAR!!',
        color: '#f9a8d4',
        life: 0,
        maxLife: 45,
        scale: 1.2,
      });
    } else if (activeEffect.type === 'stop_time') {
      spawnBurst(500, 150, ['#22d3ee', '#a5f3fc', '#a3e635'], 28, 4.5);
      animRef.current.floatingTexts.push({
        x: 500,
        y: 90,
        vy: -0.9,
        text: 'STOP TIME!',
        color: '#67e8f9',
        life: 0,
        maxLife: 54,
        scale: 1.15,
      });
    } else if (activeEffect.type === 'rewind') {
      spawnBurst(250, 160, ['#a3e635', '#34d399', '#fde047'], 28, 5);
      animRef.current.floatingTexts.push({
        x: 250,
        y: 90,
        vy: -1.1,
        text: `+${(activeEffect.value ?? 9000).toLocaleString()} HP!`,
        color: '#bef264',
        life: 0,
        maxLife: 54,
        scale: 1.1,
      });
    } else if (activeEffect.type === 'enemy_hit') {
      animRef.current.shakeMag = activeEffect.blocked ? 4 : 9;
      animRef.current.flashAlpha = activeEffect.blocked ? 0.14 : 0.22;
      animRef.current.flashColor = activeEffect.blocked ? '#34d399' : '#fb7185';
      spawnBurst(
        250,
        165,
        activeEffect.blocked ? ['#34d399', '#a3e635', '#ffffff'] : ['#22d3ee', '#fb7185', '#fde047'],
        26,
        6
      );
      if (typeof activeEffect.value === 'number') {
        animRef.current.floatingTexts.push({
          x: 250,
          y: 95,
          vy: -1.2,
          text: activeEffect.blocked
            ? `BLOCKED! (${activeEffect.value.toLocaleString()})`
            : `-${activeEffect.value.toLocaleString()} HP`,
          color: activeEffect.blocked ? '#6ee7b7' : '#fda4af',
          life: 0,
          maxLife: 54,
          scale: 1.05,
        });
      }
    }
  }, [activeEffect]);

  // Trigger rival action sequences on canvas
  useEffect(() => {
    if (!rivalEffect || rivalEffect.key === animRef.current.lastRivalKey) return;
    animRef.current.lastRivalKey = rivalEffect.key;
    const now = performance.now();

    animRef.current.rivalAction = {
      type: rivalEffect.type,
      start: now,
      duration: rivalEffect.type === 'attacking' ? 680 : 620,
      damage: rivalEffect.damage,
      heal: rivalEffect.heal,
      isCrit: rivalEffect.isCrit,
      key: rivalEffect.key,
    };

    if (rivalEffect.type === 'damaged' && typeof rivalEffect.damage === 'number') {
      animRef.current.shakeMag = rivalEffect.isCrit ? 11 : 7;
      animRef.current.flashAlpha = rivalEffect.isCrit ? 0.24 : 0.14;
      animRef.current.flashColor = '#f472b6';
      for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 2.5 + Math.random() * 5.5;
        animRef.current.particles.push({
          x: 740,
          y: 165,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 1.2,
          size: 2.5 + Math.random() * 4,
          color: i % 2 === 0 ? '#f472b6' : '#fde047',
          alpha: 1,
          life: 0,
          maxLife: 26 + Math.random() * 18,
        });
      }
      animRef.current.floatingTexts.push({
        x: 740,
        y: 95,
        vy: -1.25,
        text: `${rivalEffect.isCrit ? 'CRIT! ' : ''}-${rivalEffect.damage.toLocaleString()}`,
        color: rivalEffect.isCrit ? '#fde047' : '#f9a8d4',
        life: 0,
        maxLife: 54,
        scale: rivalEffect.isCrit ? 1.2 : 1.05,
      });
    } else if (rivalEffect.type === 'attacking' && rivalEffect.heal && rivalEffect.heal > 0) {
      animRef.current.floatingTexts.push({
        x: 740,
        y: 95,
        vy: -1.0,
        text: `+${rivalEffect.heal.toLocaleString()} DRAIN`,
        color: '#67e8f9',
        life: 0,
        maxLife: 52,
        scale: 1,
      });
    }
  }, [rivalEffect]);

  // Main 60fps animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const stars = Array.from({ length: 46 }, (_, i) => ({
      x: ((i * 197) % 1000),
      y: ((i * 89) % 240),
      r: 0.8 + (i % 3) * 0.6,
      speed: 0.15 + (i % 4) * 0.12,
      phase: i * 0.7,
    }));

    let rafId = 0;
    const W = 1000;
    const H = 290;

    const drawMonsterSprite = (
      img: HTMLImageElement | null,
      cx: number,
      cy: number,
      radius: number,
      scaleX: number,
      scaleY: number,
      rotation: number,
      alpha: number,
      ringColor: string,
      glowColor: string,
      flipX = false
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      ctx.scale(scaleX * (flipX ? -1 : 1), scaleY);

      // Ambient glow behind character
      const grad = ctx.createRadialGradient(0, 0, radius * 0.3, 0, 0, radius * 1.45);
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Clipped circular character portrait
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();

      if (img && img.complete && img.naturalWidth > 0) {
        const aspect = img.naturalWidth / img.naturalHeight;
        const drawH = radius * 2.08;
        const drawW = drawH * aspect;
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        ctx.fillStyle = '#24123b';
        ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
      }
      ctx.restore();

      // Luminous rim
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = ringColor;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    };

    const render = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const t = prefersReducedMotion ? 0 : now / 1000;
      const anim = animRef.current;
      const st = stateRef.current;

      // Camera shake offset
      let shakeX = 0;
      let shakeY = 0;
      if (!prefersReducedMotion && anim.shakeMag > 0.2) {
        shakeX = (Math.random() - 0.5) * anim.shakeMag * 2;
        shakeY = (Math.random() - 0.5) * anim.shakeMag * 2;
        anim.shakeMag *= 0.86;
      } else {
        anim.shakeMag = 0;
      }

      ctx.translate(shakeX, shakeY);

      // 1. Cosmic Arena Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, W, H);
      bgGrad.addColorStop(0, '#140926');
      bgGrad.addColorStop(0.5, '#0c0718');
      bgGrad.addColorStop(1, '#0b1326');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(-20, -20, W + 40, H + 40);

      // Drifting stars
      stars.forEach((s) => {
        const sx = (s.x + t * s.speed * 22) % W;
        const twinkle = 0.35 + 0.55 * Math.abs(Math.sin(t * 2 + s.phase));
        ctx.fillStyle = `rgba(255,255,255,${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Perspective Arena Floor Ellipse
      const floorGrad = ctx.createRadialGradient(W / 2, 244, 40, W / 2, 244, 470);
      floorGrad.addColorStop(0, 'rgba(236, 72, 153, 0.22)');
      floorGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
      floorGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = floorGrad;
      ctx.beginPath();
      ctx.ellipse(W / 2, 246, 460, 42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(W / 2, 246, 420, 32, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Spinning Celestial Clock Ring behind Player
      ctx.save();
      ctx.translate(250, 162);
      ctx.rotate(t * 0.35);
      ctx.strokeStyle = st.form === 'mega' ? 'rgba(192,132,252,0.35)' : 'rgba(244,114,182,0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2. Compute Player & Rival Dynamic Positions
      let px = 250;
      let py = 160 + Math.sin(t * 2.8) * 7;
      let pScaleX = 1 + Math.sin(t * 2.8) * 0.025;
      let pScaleY = 1 - Math.sin(t * 2.8) * 0.025;
      let pRot = Math.sin(t * 1.9) * 0.04;
      const pAfterimages: { x: number; y: number; alpha: number; scale: number }[] = [];

      let rx = 740;
      let ry = 160 + Math.sin(t * 3.2 + 1.3) * 7;
      let rScaleX = 1 + Math.sin(t * 3.2 + 1.3) * 0.025;
      let rScaleY = 1 - Math.sin(t * 3.2 + 1.3) * 0.025;
      let rRot = -Math.sin(t * 2.1) * 0.04;
      const rAfterimages: { x: number; y: number; alpha: number; scale: number }[] = [];

      // Player Active Action Choreography
      const pa = anim.playerAction;
      let pProgress = 0;
      if (pa) {
        pProgress = (now - pa.start) / pa.duration;
        if (pProgress >= 1) {
          anim.playerAction = null;
        } else if (!prefersReducedMotion) {
          if (pa.type === 'arrow') {
            if (pProgress < 0.22) {
              // Windup crouch
              const k = pProgress / 0.22;
              px -= 36 * k;
              py += 10 * k;
              pScaleX = 1.12;
              pScaleY = 0.88;
              pRot = -0.14 * k;
            } else if (pProgress < 0.65) {
              // High-speed dash forward with afterimage ghosts
              const k = (pProgress - 0.22) / 0.43;
              const ease = Math.sin(k * Math.PI);
              px = 214 + ease * 270;
              py = 160 - ease * 24;
              pScaleX = 1.16;
              pScaleY = 0.92;
              pRot = 0.14 * ease;
              for (let g = 1; g <= 4; g++) {
                pAfterimages.push({
                  x: px - g * 34 * ease,
                  y: py + g * 4,
                  alpha: 0.36 - g * 0.075,
                  scale: 1 - g * 0.04,
                });
              }
            } else {
              const k = (pProgress - 0.65) / 0.35;
              px = 250 + (1 - k) * 28;
            }
          } else if (pa.type === 'lightning') {
            // Soar high into sky & slam
            const arc = Math.sin(pProgress * Math.PI);
            px = 250 + arc * 135;
            py = 160 - arc * 78;
            pScaleX = 1 + arc * 0.18;
            pScaleY = 1 + arc * 0.18;
            pRot = Math.sin(pProgress * Math.PI * 3) * 0.12;
            pAfterimages.push({
              x: px - 22,
              y: py + 18,
              alpha: 0.28 * arc,
              scale: 0.95,
            });
          } else if (pa.type === 'shield') {
            // Guard hop + spin
            const hop = Math.sin(pProgress * Math.PI);
            px = 250 + hop * 45;
            py = 160 - hop * 28;
            pScaleX = 1 + hop * 0.14;
            pScaleY = 1 + hop * 0.14;
            pRot = Math.sin(pProgress * Math.PI * 2) * 0.18;
          } else if (pa.type === 'roar') {
            const pulse = Math.sin(pProgress * Math.PI);
            py = 160 - pulse * 20;
            pScaleX = 1 + pulse * 0.22;
            pScaleY = 1 + pulse * 0.22;
          } else if (pa.type === 'enemy_hit' && !pa.blocked) {
            const recoil = Math.sin(pProgress * Math.PI);
            px = 250 - recoil * 44;
            pRot = -recoil * 0.22;
            pScaleX = 0.92;
            pScaleY = 1.06;
          }
        }
      }

      // Rival Active Action Choreography
      const ra = anim.rivalAction;
      let rProgress = 0;
      if (ra) {
        rProgress = (now - ra.start) / ra.duration;
        if (rProgress >= 1) {
          anim.rivalAction = null;
        } else if (!prefersReducedMotion) {
          if (ra.type === 'damaged') {
            const recoil = Math.sin(rProgress * Math.PI);
            rx = 740 + recoil * 52;
            py -= 0;
            ry = 160 - recoil * 12;
            rRot = recoil * 0.24;
            rScaleX = 0.92;
            rScaleY = 1.08;
          } else if (ra.type === 'attacking') {
            if (rProgress < 0.2) {
              const k = rProgress / 0.2;
              rx += 30 * k;
              ry += 10 * k;
              rScaleX = 1.1;
              rScaleY = 0.9;
            } else {
              const k = (rProgress - 0.2) / 0.8;
              const dash = Math.sin(k * Math.PI);
              rx = 740 - dash * 380;
              ry = 160 - dash * 26;
              rRot = -dash * 0.16;
              rScaleX = 1.14;
              for (let g = 1; g <= 3; g++) {
                rAfterimages.push({
                  x: rx + g * 38 * dash,
                  y: ry + g * 4,
                  alpha: 0.34 - g * 0.08,
                  scale: 1 - g * 0.04,
                });
              }
            }
          }
        }
      }

      // 3. Draw Floor Shadows (respond to character height)
      const pShadowScale = Math.max(0.45, 1 - (160 - py) / 140);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(px, 245, 58 * pShadowScale, 12 * pShadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const rShadowScale = Math.max(0.45, 1 - (160 - ry) / 140);
      ctx.beginPath();
      ctx.ellipse(rx, 245, 58 * rShadowScale, 12 * rShadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4. Draw Afterimages
      pAfterimages.forEach((g) => {
        drawMonsterSprite(
          playerImgRef.current,
          g.x,
          g.y,
          64 * g.scale,
          1,
          1,
          0,
          g.alpha,
          'rgba(244,114,182,0.5)',
          'rgba(236,72,153,0.25)'
        );
      });

      rAfterimages.forEach((g) => {
        drawMonsterSprite(
          rivalImgRef.current,
          g.x,
          g.y,
          64 * g.scale,
          1,
          1,
          0,
          g.alpha,
          'rgba(34,211,238,0.5)',
          'rgba(34,211,238,0.25)',
          true
        );
      });

      // 5. Draw Competing Monsters
      drawMonsterSprite(
        playerImgRef.current,
        px,
        py,
        66,
        pScaleX,
        pScaleY,
        pRot,
        st.playerHp <= 0 ? 0.45 : 1,
        st.form === 'mega' ? '#c084fc' : '#f472b6',
        st.form === 'mega' ? 'rgba(192,132,252,0.5)' : 'rgba(236,72,153,0.48)'
      );

      drawMonsterSprite(
        rivalImgRef.current,
        rx,
        ry,
        66,
        rScaleX,
        rScaleY,
        rRot,
        st.rivalHp <= 0 ? 0.45 : 1,
        st.frozenTurns > 0 ? '#a5f3fc' : '#22d3ee',
        'rgba(34,211,238,0.42)',
        true
      );

      // 6. Active Shield Dome & Attack Projectiles
      if (st.isShielded || (pa && pa.type === 'shield')) {
        const domeRadius = pa?.type === 'shield' ? 78 + Math.sin(pProgress * Math.PI) * 18 : 78;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 1.4);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, domeRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
        ctx.fill();
        ctx.restore();
      }

      if (st.isRivalShielded) {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(-t * 1.4);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([14, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, 78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.12)';
        ctx.fill();
        ctx.restore();
      }

      // Arrow Projectiles Flying Across Stage
      if (pa && pa.type === 'arrow' && pProgress > 0.24 && pProgress < 0.88) {
        const k = (pProgress - 0.24) / 0.64;
        for (let a = 0; a < 4; a++) {
          const offset = a * 0.08;
          const ak = Math.max(0, Math.min(1, (k - offset) / 0.72));
          if (ak <= 0 || ak >= 1) continue;
          const ax = px + 40 + ak * (rx - px - 55);
          const ay = py + (a - 1.5) * 18 - Math.sin(ak * Math.PI) * 16;

          ctx.save();
          const trailGrad = ctx.createLinearGradient(ax - 70, ay, ax, ay);
          trailGrad.addColorStop(0, 'rgba(244,114,182,0)');
          trailGrad.addColorStop(0.6, '#f472b6');
          trailGrad.addColorStop(1, '#bef264');
          ctx.strokeStyle = trailGrad;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ax - 70, ay);
          ctx.lineTo(ax, ay);
          ctx.stroke();

          // Arrowhead
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.moveTo(ax + 10, ay);
          ctx.lineTo(ax - 4, ay - 6);
          ctx.lineTo(ax - 4, ay + 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Roar Sonic Rings
      if (pa && pa.type === 'roar') {
        for (let r = 0; r < 3; r++) {
          const rk = Math.max(0, Math.min(1, pProgress * 1.4 - r * 0.2));
          if (rk <= 0 || rk >= 1) continue;
          ctx.strokeStyle = `rgba(244, 114, 182, ${(1 - rk) * 0.85})`;
          ctx.lineWidth = 4 * (1 - rk) + 1;
          ctx.beginPath();
          ctx.arc(px + rk * 220, py, 35 + rk * 75, -0.7, 0.7);
          ctx.stroke();
        }
      }

      // Jagged Lightning Bolts
      anim.bolts.forEach((b) => {
        ctx.save();
        ctx.strokeStyle = b.color;
        ctx.globalAlpha = b.alpha;
        ctx.lineWidth = 3.5;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        b.segments.forEach((seg) => {
          ctx.moveTo(seg.x1, seg.y1);
          ctx.lineTo(seg.x2, seg.y2);
        });
        ctx.stroke();
        ctx.restore();
        b.alpha *= 0.88;
      });
      anim.bolts = anim.bolts.filter((b) => b.alpha > 0.06);

      // 7. Particles
      anim.particles.forEach((pt) => {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.14;
        pt.life += 1;
        pt.alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      anim.particles = anim.particles.filter((pt) => pt.life < pt.maxLife);

      // 8. Floating Damage / Action Text
      anim.floatingTexts.forEach((ft) => {
        ft.y += ft.vy;
        ft.life += 1;
        const alpha = ft.life < 10 ? ft.life / 10 : Math.max(0, 1 - (ft.life - 18) / (ft.maxLife - 18));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `800 ${Math.round(20 * ft.scale)}px Outfit, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#090512';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });
      anim.floatingTexts = anim.floatingTexts.filter((ft) => ft.life < ft.maxLife);

      // 9. Screen Impact Flash
      if (anim.flashAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = anim.flashAlpha;
        ctx.fillStyle = anim.flashColor;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        anim.flashAlpha *= 0.84;
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const playerPct = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  const rivalPct = Math.max(0, Math.min(100, (rivalHp / rivalMaxHp) * 100));

  return (
    <section
      aria-label="Live Animated Duel Stage"
      className="relative rounded-3xl border border-white/15 bg-[#110820] overflow-hidden shadow-[0_22px_55px_rgba(0,0,0,0.55)]"
    >
      {/* Top Fighting-Style Dual Health Bar HUD */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-11 gap-3 items-center px-4 sm:px-6 pt-3.5 pb-2 bg-[#0c0617]/90 border-b border-white/10">
        {/* Player HP HUD */}
        <div className="sm:col-span-5">
          <div className="flex items-center justify-between gap-2 text-xs mb-1">
            <span className="font-display font-extrabold tracking-wide text-pink-300 truncate">
              {playerName}
              {isShielded ? ' · 🛡️' : ''}
            </span>
            <span className="font-mono tabular-nums font-bold text-white whitespace-nowrap shrink-0">
              {playerHp.toLocaleString()} / {playerMaxHp.toLocaleString()} HP
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-black/60 border border-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-lime-400 via-emerald-400 to-pink-400 transition-[width] duration-300 ease-out"
              style={{ width: `${playerPct}%` }}
            />
          </div>
        </div>

        {/* Center VS & Turn Status */}
        <div className="hidden sm:flex sm:col-span-1 flex-col items-center justify-center">
          <span className="font-display text-sm font-extrabold tracking-widest bg-gradient-to-r from-pink-400 via-amber-300 to-cyan-300 bg-clip-text text-transparent">
            VS
          </span>
          <span className="text-[10px] font-bold tracking-wider text-slate-300 uppercase whitespace-nowrap">
            {battleResult !== 'ongoing'
              ? 'Finished'
              : isBusy
                ? 'Enemy'
                : 'Your Turn'}
          </span>
        </div>

        {/* Rival HP HUD */}
        <div className="sm:col-span-5">
          <div className="flex items-center justify-between gap-2 text-xs mb-1">
            <span className="font-mono tabular-nums font-bold text-white whitespace-nowrap shrink-0">
              {rivalHp.toLocaleString()} / {rivalMaxHp.toLocaleString()} HP
            </span>
            <span className="font-display font-extrabold tracking-wide text-cyan-300 truncate text-right">
              {frozenTurns > 0 ? '⏱️ ' : ''}
              {rivalName}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-black/60 border border-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-l from-cyan-400 via-sky-400 to-rose-500 transition-[width] duration-300 ease-out ml-auto"
              style={{ width: `${rivalPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 60fps Animated Battle Canvas */}
      <div className="relative w-full aspect-[1000/290] min-h-[190px]">
        <canvas
          ref={canvasRef}
          className="w-full h-full block"
          aria-label="Animated battle between Dragon Fruit and Dark Dragon Fruit"
        />

        {/* End of Battle Overlay: YOU WIN! 🏆 or Game Over 💀 */}
        {battleResult !== 'ongoing' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#07030e]/75 backdrop-blur-[3px] px-4 text-center">
            <h3
              className={`font-display text-3xl sm:text-5xl font-extrabold tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.8)] ${
                battleResult === 'player_won' ? 'text-lime-300' : 'text-rose-400'
              }`}
            >
              {battleResult === 'player_won' ? 'YOU WIN! 🏆' : 'Game Over 💀'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 mt-1.5 max-w-md">
              {battleResult === 'player_won'
                ? `${playerName} defeated ${rivalName} in the Monster Clash!`
                : `${rivalName} knocked out ${playerName}! Try again for a comeback.`}
            </p>
            <button
              type="button"
              onClick={onPlayAgain}
              className="mt-4 px-7 py-2.5 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-violet-500 text-white font-display text-sm sm:text-base font-extrabold shadow-[0_0_28px_rgba(236,72,153,0.55)] hover:brightness-110 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Play Again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

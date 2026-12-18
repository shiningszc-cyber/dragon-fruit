import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ActiveEffect, MonsterProfile } from '../types/monster';

interface MonsterCardProps {
  profile: MonsterProfile;
  currentHp: number;
  isShielded: boolean;
  frozenTurns: number;
  activeEffect: ActiveEffect;
  onRoar: () => void;
}

export function MonsterCard({
  profile,
  currentHp,
  isShielded,
  frozenTurns,
  activeEffect,
  onRoar,
}: MonsterCardProps) {
  const [imgError, setImgError] = useState(false);

  const hpPercent = Math.max(0, Math.min(100, (currentHp / profile.maxHp) * 100));
  const isMega = profile.form === 'mega';

  let hpStatusLabel = 'READY';
  if (currentHp <= 0) {
    hpStatusLabel = 'KNOCKED OUT';
  } else if (activeEffect?.type === 'shield') {
    hpStatusLabel = 'SHIELD GUARD!';
  } else if (activeEffect?.type === 'arrow') {
    hpStatusLabel = 'DASHING STRIKE!';
  } else if (activeEffect?.type === 'lightning') {
    hpStatusLabel = 'SKY SURGE!';
  } else if (isShielded) {
    hpStatusLabel = 'SHIELDED';
  } else if (frozenTurns > 0) {
    hpStatusLabel = 'TIME FROZEN';
  } else if (hpPercent <= 25) {
    hpStatusLabel = 'LOW HP';
  } else if (isMega) {
    hpStatusLabel = 'MEGA FORM';
  }

  const hpBarColor =
    hpPercent > 55
      ? 'from-lime-400 via-emerald-400 to-teal-400'
      : hpPercent > 25
        ? 'from-amber-400 via-orange-400 to-pink-500'
        : 'from-rose-500 via-red-500 to-pink-600';

  // Bold, unmistakable physical card dash/leap/brace motion when Dragon Fruit acts
  const cardMotion =
    activeEffect?.type === 'arrow'
      ? {
          x: [0, -22, 54, -8, 0],
          y: [0, 6, -12, 2, 0],
          rotate: [0, -4.5, 4.5, -1, 0],
          scale: [1, 0.96, 1.07, 1],
        }
      : activeEffect?.type === 'lightning'
        ? {
            x: [0, 8, 42, 0],
            y: [0, -34, 8, 0],
            scale: [1, 1.1, 0.97, 1],
            rotate: [0, -2.5, 3, 0],
          }
        : activeEffect?.type === 'shield'
          ? {
              y: [0, -18, 4, 0],
              x: [0, -6, 16, 0],
              scale: [1, 1.07, 0.97, 1.03, 1],
              rotate: [0, -3, 2, 0],
            }
          : activeEffect?.type === 'roar'
            ? {
                scale: [1, 1.09, 0.97, 1],
                y: [0, -14, 0],
              }
            : activeEffect?.type === 'enemy_hit'
              ? activeEffect.blocked
                ? { x: [0, -10, 4, 0], scale: [1, 1.03, 1] }
                : { x: [0, -26, 14, -10, 0], rotate: [0, -3.5, 2, -1, 0] }
              : { x: 0, y: 0, rotate: 0, scale: 1 };

  // Dramatic character artwork movement inside the card frame
  const artMotion =
    activeEffect?.type === 'arrow'
      ? { x: [0, -18, 36, 0], y: [0, 4, -10, 0], scale: [1, 1.05, 1.2, 1], rotate: [0, -6, 6, 0] }
      : activeEffect?.type === 'lightning'
        ? { y: [0, -24, 6, 0], x: [0, 14, 0], scale: [1, 1.22, 0.96, 1], rotate: [0, 4, -3, 0] }
        : activeEffect?.type === 'shield'
          ? { scale: [1, 1.15, 0.94, 1.08, 1], rotate: [0, -6, 5, 0] }
          : activeEffect?.type === 'roar'
            ? { scale: [1, 1.18, 1], y: [0, -8, 0] }
            : activeEffect?.type === 'enemy_hit' && !activeEffect.blocked
              ? { x: [0, -18, 10, 0], scale: [1, 0.9, 1], rotate: [0, -5, 0] }
              : { x: 0, y: 0, scale: 1, rotate: 0 };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Glowing Card Outer Shell with Action Motion */}
      <motion.div
        key={activeEffect ? `card-${activeEffect.key}` : 'card-idle'}
        animate={cardMotion}
        transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-20 w-full rounded-[26px] p-[2.5px] transition-shadow duration-300 ${
          isMega
            ? 'bg-gradient-to-b from-fuchsia-500 via-violet-500 to-lime-400 shadow-[0_0_46px_-10px_rgba(163,230,53,0.38)]'
            : 'bg-gradient-to-b from-pink-500 via-fuchsia-500 to-purple-600 shadow-[0_0_46px_-10px_rgba(236,72,153,0.42)]'
        } ${currentHp <= 0 ? 'opacity-75 grayscale-[30%]' : ''}`}
      >
        <div className="relative rounded-[24px] bg-[#130b22] px-4 sm:px-5 pt-4 pb-4 overflow-hidden">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-44 w-72 rounded-full blur-3xl opacity-25 ${
              isMega ? 'bg-violet-500' : 'bg-pink-500'
            }`}
          />

          {/* Top Header */}
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.12em] text-lime-400 uppercase">
                {profile.kicker}
              </p>
              <h2 className="font-display text-2xl sm:text-[26px] leading-[1.05] font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(236,72,153,0.45)] mt-0.5">
                {profile.name}
              </h2>
            </div>

            <div className="text-right shrink-0">
              <span className="block text-[10px] font-bold tracking-widest text-pink-300 uppercase">
                HP
              </span>
              <span className="font-display font-mono tabular-nums text-xl sm:text-2xl font-extrabold text-white drop-shadow-[0_2px_10px_rgba(244,114,182,0.5)]">
                {currentHp.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Monster Health Bar */}
          <div className="relative z-10 mt-2.5 rounded-xl bg-[#1c1130] border border-white/10 px-3 py-2">
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              <span className="font-mono tabular-nums font-bold text-slate-100">
                HP: {currentHp.toLocaleString()} / {profile.maxHp.toLocaleString()}
              </span>
              <span className="text-[11px] font-bold tracking-wider text-pink-200 whitespace-nowrap shrink-0">
                {hpStatusLabel}
                {isShielded ? ' · 🛡️' : ''}
                {frozenTurns > 0 ? ` · ⏱️ ${frozenTurns}T` : ''}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Monster Health"
              aria-valuenow={currentHp}
              aria-valuemin={0}
              aria-valuemax={profile.maxHp}
              className="h-3 w-full rounded-full bg-black/50 overflow-hidden border border-white/10"
            >
              <div
                className={`h-full rounded-full bg-gradient-to-r ${hpBarColor} transition-[width] duration-300 ease-out`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>

          {/* Artwork Frame + Attack Animation Stage */}
          <div
            className={`relative z-10 mt-3 rounded-2xl overflow-hidden border ${
              isMega ? 'border-violet-400/40' : 'border-pink-400/30'
            } bg-[#180d29] aspect-[4/3] flex items-center justify-center`}
          >
            {!imgError ? (
              <motion.img
                src={profile.imageSrc}
                alt={profile.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                animate={artMotion}
                transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full h-full object-cover ${
                  !activeEffect && currentHp > 0 ? 'animate-float-idle' : ''
                } ${
                  activeEffect?.type === 'enemy_hit' && !activeEffect.blocked
                    ? 'brightness-150 contrast-125'
                    : ''
                }`}
              />
            ) : (
              <div className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-pink-950/70 to-violet-950/70 text-center p-4">
                <span className="text-4xl mb-2" aria-hidden="true">
                  🐉
                </span>
                <span className="font-display font-bold text-white">{profile.name}</span>
              </div>
            )}

            {/* Persistent Shield Aura when Shielded */}
            {isShielded && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-inset ring-emerald-400/80 bg-emerald-400/10"
              />
            )}

            {/* Attack Visual FX Overlays */}
            <AnimatePresence>
              {activeEffect && (
                <motion.div
                  key={activeEffect.key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                >
                  {activeEffect.type === 'shield' && (
                    <div className="animate-shield-pulse w-52 h-52 rounded-full border-4 border-emerald-300/90 bg-gradient-to-tr from-emerald-400/30 via-lime-300/20 to-pink-400/25 shadow-[0_0_40px_rgba(52,211,153,0.75)] flex items-center justify-center">
                      <span className="text-5xl drop-shadow-lg">🛡️</span>
                    </div>
                  )}

                  {activeEffect.type === 'arrow' && (
                    <>
                      <div className="animate-arrow-streak absolute top-1/2 left-1/4 -translate-y-1/2 flex items-center gap-1">
                        <div className="h-1.5 w-36 rounded-full bg-gradient-to-r from-transparent via-pink-400 to-lime-300 shadow-[0_0_16px_#f472b6]" />
                        <span className="text-4xl drop-shadow-[0_0_12px_rgba(244,114,182,0.9)]">
                          🏹
                        </span>
                      </div>
                      <div
                        className="animate-arrow-streak absolute top-1/3 left-1/3 flex items-center gap-1"
                        style={{ animationDelay: '60ms' }}
                      >
                        <div className="h-1 w-28 rounded-full bg-gradient-to-r from-transparent via-rose-400 to-amber-300 shadow-[0_0_12px_#fb7185]" />
                        <span className="text-2xl">✨</span>
                      </div>
                    </>
                  )}

                  {activeEffect.type === 'lightning' && (
                    <div className="animate-lightning-flash absolute inset-0 bg-gradient-to-b from-amber-300/30 via-violet-500/35 to-transparent flex items-center justify-center">
                      <svg
                        viewBox="0 0 200 200"
                        className="w-44 h-44 drop-shadow-[0_0_24px_rgba(250,204,21,0.95)]"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M115 10L62 96H104L78 188L148 86H106L115 10Z"
                          fill="#FDE047"
                          stroke="#C084FC"
                          strokeWidth="4"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  )}

                  {activeEffect.type === 'roar' && (
                    <div className="animate-shield-pulse w-52 h-52 rounded-full border-4 border-pink-400/90 bg-pink-500/15 flex items-center justify-center">
                      <span className="font-display text-3xl font-extrabold tracking-wide text-white drop-shadow-[0_2px_16px_rgba(236,72,153,0.95)]">
                        ROAR!
                      </span>
                    </div>
                  )}

                  {activeEffect.type === 'stop_time' && (
                    <div className="animate-shield-pulse w-48 h-48 rounded-full border-4 border-cyan-300/90 bg-cyan-400/15 flex items-center justify-center">
                      <span className="text-5xl">⏱️</span>
                    </div>
                  )}

                  {activeEffect.type === 'rewind' && (
                    <div className="animate-shield-pulse w-48 h-48 rounded-full border-4 border-lime-300/90 bg-lime-400/20 flex items-center justify-center">
                      <span className="text-5xl">🕰️</span>
                    </div>
                  )}

                  {activeEffect.type === 'enemy_hit' && (
                    <div
                      className={`animate-lightning-flash absolute inset-0 ${
                        activeEffect.blocked ? 'bg-emerald-400/25' : 'bg-rose-500/30'
                      }`}
                    />
                  )}

                  {typeof activeEffect.value === 'number' && activeEffect.value > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 14, scale: 0.75 }}
                      animate={{ opacity: 1, y: -16, scale: 1.06 }}
                      exit={{ opacity: 0, y: -32 }}
                      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                      className={`relative z-20 px-3.5 py-1.5 rounded-xl font-display font-mono tabular-nums text-base font-extrabold shadow-lg border ${
                        activeEffect.type === 'enemy_hit'
                          ? activeEffect.blocked
                            ? 'bg-emerald-950/90 text-emerald-300 border-emerald-400/60'
                            : 'bg-rose-950/90 text-rose-200 border-rose-400/60'
                          : activeEffect.type === 'rewind'
                            ? 'bg-lime-950/90 text-lime-200 border-lime-400/60'
                            : activeEffect.isCrit
                              ? 'bg-amber-950/95 text-amber-300 border-amber-300'
                              : 'bg-[#190c2b]/95 text-white border-pink-400/70'
                      }`}
                    >
                      {activeEffect.type === 'enemy_hit'
                        ? activeEffect.blocked
                          ? `BLOCKED! (-${activeEffect.value.toLocaleString()})`
                          : `-${activeEffect.value.toLocaleString()} HP`
                        : activeEffect.type === 'rewind'
                          ? `+${activeEffect.value.toLocaleString()} HP`
                          : `${activeEffect.isCrit ? 'CRIT! ' : ''}${activeEffect.value.toLocaleString()} DMG`}
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Flavor Text */}
          <p className="relative z-10 mt-3 text-center text-[12.5px] leading-relaxed text-slate-200">
            {profile.flavorLead}{' '}
            <strong className="font-bold text-white">{profile.flavorBold}</strong>
          </p>

          {/* Signature Gradient Divider Bar */}
          <div
            aria-hidden="true"
            className={`relative z-10 mt-2.5 h-2 w-full rounded-full bg-gradient-to-r ${
              isMega
                ? 'from-pink-500 via-fuchsia-400 to-lime-400'
                : 'from-lime-400 via-amber-300 to-pink-500'
            }`}
          />

          {/* Special / Mega Power Panel */}
          <div className="relative z-10 mt-3 rounded-2xl border border-purple-400/25 bg-[#1b102f]/90 px-3.5 py-2.5">
            <p className="text-[10px] font-bold tracking-[0.14em] text-lime-300 uppercase">
              {profile.powerLabel}
            </p>
            <h3 className="font-display text-base font-extrabold text-white tracking-tight mt-0.5">
              {profile.powerName}
            </h3>
            <p className="text-xs leading-relaxed text-slate-200 mt-0.5">{profile.powerDesc}</p>
            {profile.evolvesFrom && (
              <p className="text-[10px] font-bold tracking-wider text-lime-300 uppercase mt-1.5">
                Evolves from <span className="text-white">{profile.evolvesFrom}</span>
              </p>
            )}
          </div>

          {/* Bottom 3 Stats Row */}
          <div className="relative z-10 mt-2.5 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#1a112b] border border-white/10 py-2 px-2 text-center">
              <div className="font-display font-mono tabular-nums text-sm font-extrabold text-pink-400">
                {profile.attackStat}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase mt-0.5">
                Attack
              </div>
            </div>
            <div className="rounded-xl bg-[#1a112b] border border-white/10 py-2 px-2 text-center">
              <div className="font-display text-sm font-extrabold text-pink-400">
                {profile.speedStat}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase mt-0.5">
                Speed
              </div>
            </div>
            <div className="rounded-xl bg-[#1a112b] border border-white/10 py-2 px-2 text-center">
              <div className="font-display font-mono tabular-nums text-sm font-extrabold text-pink-400">
                {profile.cutenessStat}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase mt-0.5">
                Cuteness
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Iconic ROAR! Button Below the Card */}
      <button
        type="button"
        onClick={onRoar}
        className={`mt-3.5 px-9 py-2.5 rounded-2xl font-display text-base font-extrabold tracking-wide text-white whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 active:translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 ${
          isMega
            ? 'bg-gradient-to-b from-violet-400 to-purple-600 shadow-[0_5px_0_#4c1d95,0_10px_24px_rgba(139,92,246,0.4)] hover:brightness-110'
            : 'bg-gradient-to-b from-pink-400 to-rose-600 shadow-[0_5px_0_#9d174d,0_10px_24px_rgba(236,72,153,0.4)] hover:brightness-110'
        }`}
      >
        ROAR!
      </button>
    </div>
  );
}

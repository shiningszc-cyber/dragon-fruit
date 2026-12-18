import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RivalEffect, RivalProfile } from '../types/monster';

interface RivalMonsterCardProps {
  profile: RivalProfile;
  currentHp: number;
  isRivalShielded: boolean;
  frozenTurns: number;
  rivalEffect: RivalEffect;
}

export function RivalMonsterCard({
  profile,
  currentHp,
  isRivalShielded,
  frozenTurns,
  rivalEffect,
}: RivalMonsterCardProps) {
  const [imgError, setImgError] = useState(false);
  const hpPercent = Math.max(0, Math.min(100, (currentHp / profile.maxHp) * 100));

  let statusLabel = 'RIVAL READY';
  if (currentHp <= 0) {
    statusLabel = 'DEFEATED';
  } else if (frozenTurns > 0) {
    statusLabel = 'TIME FROZEN';
  } else if (rivalEffect?.type === 'attacking') {
    statusLabel = 'POUNCING!';
  } else if (isRivalShielded) {
    statusLabel = 'SHADOW SHIELD';
  } else if (hpPercent <= 25) {
    statusLabel = 'LOW HP';
  }

  const hpBarColor =
    hpPercent > 55
      ? 'from-cyan-400 via-sky-400 to-indigo-400'
      : hpPercent > 25
        ? 'from-amber-400 via-orange-500 to-rose-500'
        : 'from-rose-600 via-red-500 to-orange-500';

  // Bold rival action: recoil right on damage, dash left toward your card on counterattack
  const cardAnimation =
    rivalEffect?.type === 'damaged'
      ? {
          x: [0, 26, -12, 8, 0],
          rotate: [0, 3.5, -2, 1, 0],
          scale: [1, 0.95, 1.02, 1],
        }
      : rivalEffect?.type === 'attacking'
        ? {
            x: [0, 20, -52, 8, 0],
            y: [0, 6, -14, 2, 0],
            rotate: [0, 4, -4.5, 0],
            scale: [1, 0.97, 1.08, 1],
          }
        : { x: 0, y: 0, rotate: 0, scale: 1 };

  const artAnimation =
    rivalEffect?.type === 'attacking'
      ? { x: [0, 16, -34, 0], y: [0, 4, -10, 0], scale: [1, 1.05, 1.18, 1], rotate: [0, 5, -5, 0] }
      : rivalEffect?.type === 'damaged'
        ? { x: [0, 18, -10, 0], scale: [1, 0.9, 1], rotate: [0, 5, 0] }
        : { x: 0, y: 0, scale: 1, rotate: 0 };

  return (
    <div className="flex flex-col items-center w-full">
      <motion.div
        key={rivalEffect ? `rival-${rivalEffect.key}` : 'rival-idle'}
        animate={cardAnimation}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-10 w-full rounded-[26px] p-[2.5px] bg-gradient-to-b from-cyan-400 via-sky-500 to-rose-600 shadow-[0_0_46px_-10px_rgba(34,211,238,0.36)] ${
          currentHp <= 0 ? 'opacity-70 grayscale-[35%]' : ''
        }`}
      >
        <div className="relative rounded-[24px] bg-[#0d1222] px-4 sm:px-5 pt-4 pb-4 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-44 w-72 rounded-full bg-cyan-500 blur-3xl opacity-20"
          />

          {/* Top Header */}
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold tracking-[0.12em] text-cyan-300 uppercase">
                {profile.kicker}
              </p>
              <h2 className="font-display text-2xl sm:text-[26px] leading-[1.05] font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(34,211,238,0.4)] mt-0.5">
                {profile.name}
              </h2>
            </div>

            <div className="text-right shrink-0">
              <span className="block text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
                HP
              </span>
              <span className="font-display font-mono tabular-nums text-xl sm:text-2xl font-extrabold text-white">
                {currentHp.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Rival Health Bar */}
          <div className="relative z-10 mt-2.5 rounded-xl bg-[#11192e] border border-cyan-400/20 px-3 py-2">
            <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
              <span className="font-mono tabular-nums font-bold text-slate-100">
                HP: {currentHp.toLocaleString()} / {profile.maxHp.toLocaleString()}
              </span>
              <span className="text-[11px] font-bold tracking-wider text-cyan-200 whitespace-nowrap shrink-0">
                {statusLabel}
                {isRivalShielded ? ' · 🛡️' : ''}
                {frozenTurns > 0 ? ` · ⏱️ ${frozenTurns}T` : ''}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Rival Dragon Fruit Health"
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

          {/* Rival Artwork + Hit/Attack Action FX */}
          <div className="relative z-10 mt-3 rounded-2xl overflow-hidden border border-cyan-400/35 bg-[#090d18] aspect-[4/3] flex items-center justify-center">
            {!imgError ? (
              <motion.img
                src={profile.imageSrc}
                alt={profile.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                animate={artAnimation}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className={`w-full h-full object-cover -scale-x-100 ${
                  !rivalEffect && currentHp > 0 ? 'animate-float-idle' : ''
                } ${rivalEffect?.type === 'damaged' ? 'brightness-150 contrast-125' : ''}`}
              />
            ) : (
              <div className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-cyan-950/70 to-rose-950/70 text-center p-4">
                <span className="text-4xl mb-2" aria-hidden="true">
                  🐱
                </span>
                <span className="font-display font-bold text-white">{profile.name}</span>
              </div>
            )}

            {isRivalShielded && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-inset ring-cyan-400/80 bg-cyan-400/10"
              />
            )}

            {frozenTurns > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-cyan-300/15 ring-2 ring-inset ring-cyan-300/60"
              />
            )}

            <AnimatePresence>
              {rivalEffect && (
                <motion.div
                  key={rivalEffect.key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {rivalEffect.type === 'damaged' && (
                    <>
                      <div className="animate-lightning-flash absolute inset-0 bg-gradient-to-tr from-rose-500/45 via-white/35 to-amber-300/30" />
                      {typeof rivalEffect.damage === 'number' && (
                        <motion.div
                          initial={{ opacity: 0, y: 14, scale: 0.7 }}
                          animate={{ opacity: 1, y: -16, scale: 1.1 }}
                          exit={{ opacity: 0, y: -32 }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className={`relative z-20 px-3.5 py-1.5 rounded-xl font-display font-mono tabular-nums text-lg font-extrabold shadow-lg border ${
                            rivalEffect.isCrit
                              ? 'bg-amber-950/95 text-amber-300 border-amber-300'
                              : 'bg-[#1a0b26]/95 text-pink-200 border-pink-400/70'
                          }`}
                        >
                          {rivalEffect.isCrit ? 'CRIT! ' : ''}-
                          {rivalEffect.damage.toLocaleString()} HP
                        </motion.div>
                      )}
                    </>
                  )}

                  {rivalEffect.type === 'attacking' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1.08 }}
                      exit={{ opacity: 0 }}
                      className="px-3.5 py-1.5 rounded-xl bg-cyan-950/90 border border-cyan-300/70 text-cyan-200 font-display text-sm font-extrabold shadow-lg"
                    >
                      ⚡ {rivalEffect.attackName ?? 'Shadow Claw!'}
                      {typeof rivalEffect.heal === 'number' && rivalEffect.heal > 0
                        ? ` (+${rivalEffect.heal.toLocaleString()} HP)`
                        : ''}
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

          {/* Signature Divider */}
          <div
            aria-hidden="true"
            className="relative z-10 mt-2.5 h-2 w-full rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-rose-500"
          />

          {/* Rival Power Box */}
          <div className="relative z-10 mt-3 rounded-2xl border border-cyan-400/25 bg-[#121a30]/90 px-3.5 py-2.5">
            <p className="text-[10px] font-bold tracking-[0.14em] text-cyan-300 uppercase">
              {profile.powerLabel}
            </p>
            <h3 className="font-display text-base font-extrabold text-white tracking-tight mt-0.5">
              {profile.powerName}
            </h3>
            <p className="text-xs leading-relaxed text-slate-300 mt-0.5">{profile.powerDesc}</p>
          </div>

          {/* Bottom 3 Stats Row */}
          <div className="relative z-10 mt-2.5 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#11192e] border border-white/10 py-2 px-2 text-center">
              <div className="font-display font-mono tabular-nums text-sm font-extrabold text-cyan-300">
                {profile.attackStat}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase mt-0.5">
                Attack
              </div>
            </div>
            <div className="rounded-xl bg-[#11192e] border border-white/10 py-2 px-2 text-center">
              <div className="font-display text-sm font-extrabold text-cyan-300">
                {profile.speedStat}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase mt-0.5">
                Speed
              </div>
            </div>
            <div className="rounded-xl bg-[#11192e] border border-white/10 py-2 px-2 text-center">
              <div className="font-display font-mono tabular-nums text-sm font-extrabold text-rose-400">
                {profile.ferocityStat}
              </div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-300 uppercase mt-0.5">
                Ferocity
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

import { motion, AnimatePresence } from 'motion/react';
import { AttackDefinition, AttackId, BattleResult, MonsterForm } from '../types/monster';

export interface LastAttackHit {
  attackId: AttackId;
  damage: number;
  isCrit: boolean;
  overusePenalty?: number;
  key: number;
}

interface AttackConsoleProps {
  attacks: AttackDefinition[];
  form: MonsterForm;
  damageMultiplier: number;
  battleResult: BattleResult;
  isBusy: boolean;
  isShielded: boolean;
  shieldCooldown: number;
  powerUsedCount: number;
  frozenTurns: number;
  maxFreeUses: number;
  attackUses: Record<AttackId, number>;
  lastHit: LastAttackHit | null;
  lastHitPerAttack: Partial<Record<AttackId, { damage: number; isCrit: boolean }>>;
  onAttack: (attackId: AttackId) => void;
  onToggleForm: () => void;
  onUseCardPower: () => void;
  onResetBattle: () => void;
}

export function AttackConsole({
  attacks,
  form,
  damageMultiplier,
  battleResult,
  isBusy,
  isShielded,
  shieldCooldown,
  powerUsedCount,
  frozenTurns,
  maxFreeUses,
  attackUses,
  lastHit,
  lastHitPerAttack,
  onAttack,
  onToggleForm,
  onUseCardPower,
  onResetBattle,
}: AttackConsoleProps) {
  const baseDisabled = battleResult !== 'ongoing' || isBusy;
  const powerExhausted = powerUsedCount >= 1;

  return (
    <section
      aria-label="Attack Controls"
      className="rounded-3xl border border-white/10 bg-[#150d24]/90 p-5 shadow-[0_18px_45px_rgba(0,0,0,0.45)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
            Choose Dragon Fruit&apos;s Attack
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Each power has {maxFreeUses} free uses. Using one more than {maxFreeUses} times costs 1,000 MP!
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          {battleResult === 'ongoing' && (
            <span
              className={`font-bold whitespace-nowrap ${
                isBusy ? 'text-cyan-300' : 'text-lime-300'
              }`}
            >
              {isBusy ? 'Enemy Turn...' : 'Your Turn'}
            </span>
          )}
          {isShielded && (
            <>
              {battleResult === 'ongoing' && <span aria-hidden="true">·</span>}
              <span className="font-semibold text-emerald-300 whitespace-nowrap">
                🛡️ Shield Active
              </span>
            </>
          )}
          {frozenTurns > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-cyan-300 whitespace-nowrap">
                ⏱️ Rival Frozen ({frozenTurns}t)
              </span>
            </>
          )}
        </div>
      </div>

      {/* Victory / Defeat Banner */}
      {battleResult !== 'ongoing' && (
        <div
          className={`mb-4 rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
            battleResult === 'player_won'
              ? 'border-lime-400/60 bg-lime-950/45 text-lime-100 shadow-[0_0_24px_rgba(163,230,53,0.2)]'
              : 'border-rose-400/60 bg-rose-950/45 text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.2)]'
          }`}
        >
          <div>
            <div className="font-display text-lg font-extrabold">
              {battleResult === 'player_won' ? 'YOU WIN! 🏆' : 'Game Over 💀'}
            </div>
            <div className="text-xs opacity-90">
              {battleResult === 'player_won'
                ? 'You knocked out Dark Dragon Fruit!'
                : 'Dark Dragon Fruit knocked out your monster!'}
            </div>
          </div>
          <button
            type="button"
            onClick={onResetBattle}
            className="px-4 py-2 rounded-xl bg-white text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer hover:bg-slate-100 transition-colors"
          >
            Play Again
          </button>
        </div>
      )}

      {/* 3 Colorful Attack Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
        {attacks.map((attack) => {
          const minDmg = Math.round(attack.minDamage * damageMultiplier);
          const maxDmg = Math.round(attack.maxDamage * damageMultiplier);
          const recentHit = lastHitPerAttack[attack.id];
          const isJustClicked = lastHit?.attackId === attack.id;
          const usedCount = attackUses[attack.id] ?? 0;
          const remaining = Math.max(0, maxFreeUses - usedCount);
          const isOverLimit = usedCount >= maxFreeUses;
          const onCooldown = attack.id === 'shield' && shieldCooldown > 0;
          const isDisabled = baseDisabled || onCooldown;

          return (
            <motion.button
              key={attack.id}
              type="button"
              disabled={isDisabled}
              onClick={() => onAttack(attack.id)}
              whileHover={isDisabled ? undefined : { y: -2, scale: 1.01 }}
              whileTap={isDisabled ? undefined : { scale: 0.98 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className={`group relative rounded-2xl px-4 py-3 text-left text-white cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-shadow focus-visible:outline-none focus-visible:ring-2 ${attack.ringClass} ${attack.gradientClass}`}
            >
              {/* Popping Damage Number on Click */}
              <AnimatePresence>
                {isJustClicked && lastHit && (
                  <motion.span
                    key={lastHit.key}
                    initial={{ opacity: 0, y: 8, scale: 0.7 }}
                    animate={{ opacity: 1, y: -14, scale: 1.05 }}
                    exit={{ opacity: 0, y: -26, scale: 0.9 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute -top-2 right-3 z-20 rounded-lg bg-[#0b0614] px-2.5 py-1 font-mono tabular-nums text-xs font-extrabold text-amber-300 border border-amber-300/70 shadow-lg whitespace-nowrap"
                  >
                    {lastHit.isCrit ? 'CRIT ' : ''}
                    {lastHit.damage.toLocaleString()} DMG!
                    {lastHit.overusePenalty ? ' (-1,000 MP)' : ''}
                  </motion.span>
                )}
              </AnimatePresence>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-2xl leading-none drop-shadow-sm shrink-0" aria-hidden="true">
                    {attack.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-sm sm:text-base font-extrabold leading-snug tracking-tight drop-shadow-sm truncate">
                      {attack.name}
                    </div>
                    <div className="text-[11px] font-medium text-white/90 truncate">
                      {isOverLimit
                        ? `Over limit! Using costs -1,000 MP`
                        : attack.effectSummary}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-mono tabular-nums text-[11px] font-bold text-white/95 whitespace-nowrap">
                    {minDmg.toLocaleString()}–{maxDmg.toLocaleString()} DMG
                  </div>
                  <div
                    className={`font-mono tabular-nums text-[10px] font-bold whitespace-nowrap mt-0.5 ${
                      isOverLimit ? 'text-rose-200' : 'text-amber-200'
                    }`}
                  >
                    {onCooldown
                      ? `Cooldown (${shieldCooldown}t)`
                      : isOverLimit
                        ? `0/${maxFreeUses} left · -1,000 MP`
                        : `${remaining}/${maxFreeUses} left${
                            recentHit ? ` · Hit ${recentHit.damage.toLocaleString()}` : ''
                          }`}
                  </div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Special Card Actions Row */}
      <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={baseDisabled || powerExhausted}
            onClick={onUseCardPower}
            className="px-4 py-2 rounded-xl border border-lime-400/50 bg-lime-400/10 hover:bg-lime-400/20 disabled:opacity-40 disabled:cursor-not-allowed text-lime-200 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300"
          >
            {form === 'base'
              ? `⏱️ Stop Time (${powerExhausted ? 'Used' : '1t Freeze'})`
              : `🕰️ Rewind Time (${powerExhausted ? 'Used' : '+4,500 HP'})`}
          </button>

          <button
            type="button"
            disabled={baseDisabled}
            onClick={onToggleForm}
            className="px-4 py-2 rounded-xl border border-pink-400/50 bg-pink-500/15 hover:bg-pink-500/25 disabled:opacity-40 disabled:cursor-not-allowed text-pink-100 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300"
          >
            {form === 'base' ? '✨ Evolve to Mega' : '🌸 Switch to Base Card'}
          </button>
        </div>

        <button
          type="button"
          onClick={onResetBattle}
          className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Play Again
        </button>
      </div>
    </section>
  );
}

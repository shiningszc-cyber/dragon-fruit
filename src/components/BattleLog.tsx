import { motion, AnimatePresence } from 'motion/react';
import { BattleLogEntry } from '../types/monster';

interface BattleLogProps {
  entries: BattleLogEntry[];
  totalDamageDealt: number;
  attacksUsed: number;
  onClearLog: () => void;
}

export function BattleLog({
  entries,
  totalDamageDealt,
  attacksUsed,
  onClearLog,
}: BattleLogProps) {
  return (
    <section
      aria-label="Battle Log"
      className="rounded-3xl border border-white/10 bg-[#150d24]/90 p-5 shadow-[0_18px_45px_rgba(0,0,0,0.45)] flex flex-col flex-1 min-h-[290px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight text-white">
            Battle Log
          </h2>
          <p className="text-xs text-slate-300 mt-0.5 font-mono tabular-nums">
            {attacksUsed} {attacksUsed === 1 ? 'attack' : 'attacks'} ·{' '}
            {totalDamageDealt.toLocaleString()} damage dealt
          </p>
        </div>

        <button
          type="button"
          onClick={onClearLog}
          disabled={entries.length === 0}
          className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          Clear Log
        </button>
      </div>

      <div
        role="log"
        aria-live="polite"
        className="mt-3 flex-1 overflow-y-auto max-h-[270px] space-y-2 pr-1"
      >
        {entries.length === 0 ? (
          <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-4 py-6 rounded-2xl border border-dashed border-white/10 bg-black/20">
            <span className="text-3xl mb-2" aria-hidden="true">
              ⚔️
            </span>
            <p className="text-sm font-semibold text-slate-200">No moves logged yet</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Click one of the 3 attacks to watch Dragon Fruit strike Abyssal Pitaya.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {entries.map((entry) => {
              const rowSurface =
                entry.kind === 'shield'
                  ? 'border-emerald-400/30 bg-emerald-950/35'
                  : entry.kind === 'arrow'
                    ? 'border-pink-400/30 bg-pink-950/35'
                    : entry.kind === 'lightning'
                      ? 'border-amber-300/30 bg-violet-950/45'
                      : entry.kind === 'counter'
                        ? 'border-cyan-400/30 bg-cyan-950/30'
                        : 'border-white/10 bg-white/5';

              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-2xl border px-3.5 py-2.5 ${rowSurface}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-lg leading-snug shrink-0" aria-hidden="true">
                        {entry.emoji}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-mono tabular-nums font-bold text-slate-400">
                            #{entry.turn}
                          </span>
                          <span className="text-sm font-bold text-white">{entry.title}</span>
                          {entry.isCrit && (
                            <span className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wide">
                              Critical Hit
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                          {entry.detail}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono tabular-nums">
                      {typeof entry.damage === 'number' && entry.damage > 0 && (
                        <div
                          className={`text-sm font-extrabold ${
                            entry.kind === 'counter' ? 'text-cyan-300' : 'text-amber-300'
                          }`}
                        >
                          {entry.kind === 'counter'
                            ? `-${entry.damage.toLocaleString()} HP`
                            : `${entry.damage.toLocaleString()} DMG`}
                        </div>
                      )}
                      {typeof entry.heal === 'number' && entry.heal > 0 && (
                        <div className="text-xs font-bold text-emerald-300">
                          +{entry.heal.toLocaleString()} HP
                        </div>
                      )}
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        You {entry.hpAfter.toLocaleString()}
                        {typeof entry.rivalHpAfter === 'number'
                          ? ` · Rival ${entry.rivalHpAfter.toLocaleString()}`
                          : ''}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </section>
  );
}

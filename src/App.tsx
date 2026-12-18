import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { BattleStageCanvas } from './components/BattleStageCanvas';
import { MonsterCard } from './components/MonsterCard';
import { RivalMonsterCard } from './components/RivalMonsterCard';
import { AttackConsole, LastAttackHit } from './components/AttackConsole';
import { BattleLog } from './components/BattleLog';
import {
  ActiveEffect,
  AttackDefinition,
  AttackId,
  BattleLogEntry,
  BattleResult,
  MonsterForm,
  MonsterProfile,
  RivalEffect,
  RivalProfile,
} from './types/monster';
import { playAttackSound } from './utils/soundFx';
import rivalLynxImg from './assets/images/rival_dragon_fruit_lynx_1797215141939.jpg';

const MAX_BATTLE_HP = 45000;
const MAX_FREE_POWER_USES = 10;
const OVERUSE_MP_PENALTY = 1000;

const MONSTER_PROFILES: Record<MonsterForm, MonsterProfile> = {
  base: {
    form: 'base',
    kicker: '★ Your Monster · Time Beast',
    name: 'DRAGON FRUIT',
    maxHp: MAX_BATTLE_HP,
    imageSrc: `${import.meta.env.BASE_URL}assets/dragon_fruit_art.png`,
    imageAlt:
      'Dragon Fruit monster character — small pink spotted bobcat with leafy green ears and pink bow',
    flavorLead: 'A bobcat so small she fits in a fruit bowl.',
    flavorBold: "Don't let the fluff fool you.",
    powerLabel: 'Special Power',
    powerName: 'STOP TIME',
    powerDesc:
      'Freezes every clock and your rival for 1 turn. Only Dragon Fruit can still move... and pounce.',
    attackStat: 99,
    speedStat: '∞',
    cutenessStat: 100,
    damageMultiplier: 1,
  },
  mega: {
    form: 'mega',
    kicker: '★★ Mega Evolution · Time Queen',
    name: 'MEGA DRAGON FRUIT',
    maxHp: MAX_BATTLE_HP,
    imageSrc: `${import.meta.env.BASE_URL}assets/mega_dragon_fruit_art.png`,
    imageAlt: 'Mega Dragon Fruit monster character leaping inside a glowing celestial clock frame',
    flavorLead: 'When the clock strikes twelve, Dragon Fruit evolves.',
    flavorBold: 'Same bow. Sharper claws.',
    powerLabel: 'Mega Power',
    powerName: 'REWIND TIME',
    powerDesc:
      'Spins every clock backwards to restore +4,500 HP once per duel and boosts attack power by 1.1×.',
    evolvesFrom: 'DRAGON FRUIT',
    attackStat: 199,
    speedStat: '∞∞',
    cutenessStat: 200,
    damageMultiplier: 1.1,
  },
};

const RIVAL_PROFILE: RivalProfile = {
  kicker: '★ Enemy · Midnight Pitaya Lynx',
  name: 'DARK DRAGON FRUIT',
  maxHp: MAX_BATTLE_HP,
  imageSrc: rivalLynxImg,
  imageAlt:
    'Dark Dragon Fruit enemy bobcat with deep berry spotted fur, leafy teal ears, electric cyan clock eyes, and lightning bandana',
  flavorLead: 'Your shadow twin from the midnight fruit bowl.',
  flavorBold: 'Same spots, even match.',
  powerLabel: 'Enemy Fury',
  powerName: 'MIDNIGHT DRAIN & SHIELD',
  powerDesc:
    'Strikes hard with cyan storms, drains +3,000 HP when low, and blocks half your next attack with Shadow Shield.',
  attackStat: 158,
  speedStat: '∞',
  ferocityStat: 200,
};

const ATTACK_DEFINITIONS: AttackDefinition[] = [
  {
    id: 'shield',
    name: 'Dragon Fruit Shield',
    emoji: '🛡️',
    minDamage: 1400,
    maxDamage: 2000,
    critChance: 0.15,
    effectSummary: 'Blocks 65% next hit & heals +1,100 HP (2t cd)',
    gradientClass:
      'bg-gradient-to-br from-emerald-600 via-teal-600 to-lime-600 border border-emerald-300/60 shadow-[0_6px_0_#065f46,0_12px_26px_rgba(16,185,129,0.3)]',
    ringClass: 'focus-visible:ring-emerald-300',
    shortcut: '1',
  },
  {
    id: 'arrow',
    name: 'Dragon Fruit Arrow',
    emoji: '🏹',
    minDamage: 3400,
    maxDamage: 4800,
    critChance: 0.25,
    effectSummary: 'Dash volley across arena (25% Crit)',
    gradientClass:
      'bg-gradient-to-br from-pink-600 via-rose-600 to-fuchsia-600 border border-pink-300/60 shadow-[0_6px_0_#9d174d,0_12px_26px_rgba(236,72,153,0.35)]',
    ringClass: 'focus-visible:ring-pink-300',
    shortcut: '2',
  },
  {
    id: 'lightning',
    name: 'Dragon Fruit Lightning',
    emoji: '⚡',
    minDamage: 3900,
    maxDamage: 6100,
    critChance: 0.2,
    effectSummary: 'High-voltage sky leap burst damage',
    gradientClass:
      'bg-gradient-to-br from-violet-600 via-purple-600 to-amber-500 border border-amber-300/60 shadow-[0_6px_0_#4c1d95,0_12px_26px_rgba(168,85,247,0.35)]',
    ringClass: 'focus-visible:ring-amber-300',
    shortcut: '3',
  },
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export default function App() {
  const [form, setForm] = useState<MonsterForm>('base');
  const [currentHp, setCurrentHp] = useState<number>(MAX_BATTLE_HP);
  const [rivalHp, setRivalHp] = useState<number>(MAX_BATTLE_HP);
  const [isShielded, setIsShielded] = useState<boolean>(false);
  const [isRivalShielded, setIsRivalShielded] = useState<boolean>(false);
  const [shieldCooldown, setShieldCooldown] = useState<number>(0);
  const [powerUsedCount, setPowerUsedCount] = useState<number>(0);
  const [frozenTurns, setFrozenTurns] = useState<number>(0);
  const [attackUses, setAttackUses] = useState<Record<AttackId, number>>({
    shield: 0,
    arrow: 0,
    lightning: 0,
  });
  const [muted, setMuted] = useState<boolean>(false);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [battleResult, setBattleResult] = useState<BattleResult>('ongoing');
  const [record, setRecord] = useState<{ wins: number; losses: number }>({
    wins: 0,
    losses: 0,
  });

  const [turnCount, setTurnCount] = useState<number>(0);
  const [totalDamageDealt, setTotalDamageDealt] = useState<number>(0);
  const [attacksUsed, setAttacksUsed] = useState<number>(0);
  const [activeEffect, setActiveEffect] = useState<ActiveEffect>(null);
  const [rivalEffect, setRivalEffect] = useState<RivalEffect>(null);
  const [lastHit, setLastHit] = useState<LastAttackHit | null>(null);
  const [lastHitPerAttack, setLastHitPerAttack] = useState<
    Partial<Record<AttackId, { damage: number; isCrit: boolean }>>
  >({});

  const [battleLog, setBattleLog] = useState<BattleLogEntry[]>([
    {
      id: 'init-1',
      turn: 0,
      emoji: '⚔️',
      title: 'Monster Clash Ready! (50/50 Odds)',
      detail:
        'Your Dragon Fruit (45,000 HP) vs Dark Dragon Fruit (45,000 HP). Take turns attacking until one hits 0 HP!',
      kind: 'system',
      hpAfter: MAX_BATTLE_HP,
      maxHp: MAX_BATTLE_HP,
      rivalHpAfter: MAX_BATTLE_HP,
    },
  ]);

  const timersRef = useRef<number[]>([]);
  const keyRef = useRef<number>(1);

  const profile = MONSTER_PROFILES[form];

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearScheduledTimers();
  }, [clearScheduledTimers]);

  const triggerPlayerEffect = useCallback(
    (effect: Omit<NonNullable<ActiveEffect>, 'key'>, durationMs = 820) => {
      keyRef.current += 1;
      const key = keyRef.current;
      setActiveEffect({ ...effect, key });
      const timer = window.setTimeout(() => {
        setActiveEffect((prev) => (prev?.key === key ? null : prev));
      }, durationMs);
      timersRef.current.push(timer);
    },
    []
  );

  const triggerRivalEffect = useCallback(
    (effect: Omit<NonNullable<RivalEffect>, 'key'>, durationMs = 700) => {
      keyRef.current += 1;
      const key = keyRef.current;
      setRivalEffect({ ...effect, key });
      const timer = window.setTimeout(() => {
        setRivalEffect((prev) => (prev?.key === key ? null : prev));
      }, durationMs);
      timersRef.current.push(timer);
    },
    []
  );

  const appendLog = useCallback((entry: Omit<BattleLogEntry, 'id'>) => {
    keyRef.current += 1;
    const id = `log-${Date.now()}-${keyRef.current}`;
    setBattleLog((prev) => [{ ...entry, id }, ...prev].slice(0, 40));
  }, []);

  const handleAttack = useCallback(
    (attackId: AttackId) => {
      if (battleResult !== 'ongoing' || isBusy) return;
      if (attackId === 'shield' && shieldCooldown > 0) return;

      const def = ATTACK_DEFINITIONS.find((a) => a.id === attackId);
      if (!def) return;

      const priorUses = attackUses[attackId] ?? 0;
      const nextUses = priorUses + 1;
      const overusePenalty = priorUses >= MAX_FREE_POWER_USES ? OVERUSE_MP_PENALTY : 0;

      const isCrit = Math.random() < def.critChance;
      const baseRoll = randomInt(def.minDamage, def.maxDamage) * profile.damageMultiplier;
      const rawDamage = Math.round(isCrit ? baseRoll * 1.45 : baseRoll);
      const damage = isRivalShielded ? Math.round(rawDamage * 0.5) : rawDamage;
      const rivalWasShielded = isRivalShielded;
      const nextTurn = turnCount + 1;

      setIsBusy(true);
      setTurnCount(nextTurn);
      setAttacksUsed((n) => n + 1);
      setTotalDamageDealt((d) => d + damage);
      setAttackUses((prev) => ({ ...prev, [attackId]: nextUses }));

      if (rivalWasShielded) {
        setIsRivalShielded(false);
      }

      if (attackId === 'shield') {
        setShieldCooldown(2);
      } else {
        setShieldCooldown((cd) => Math.max(0, cd - 1));
      }

      keyRef.current += 1;
      const hitKey = keyRef.current;
      setLastHit({ attackId, damage, isCrit, overusePenalty, key: hitKey });
      setLastHitPerAttack((prev) => ({
        ...prev,
        [attackId]: { damage, isCrit },
      }));

      // Beat 1: Apply overuse MP penalty (if >10 uses) + Dragon Fruit launches animated attack
      playAttackSound(attackId, muted);
      triggerPlayerEffect({ type: attackId, value: damage, isCrit, overusePenalty }, 820);

      let hpAfterAttack = Math.max(0, currentHp - overusePenalty);
      let healAmount = 0;
      let shieldNow = isShielded;

      if (attackId === 'shield' && hpAfterAttack > 0) {
        healAmount = Math.min(1100, MAX_BATTLE_HP - hpAfterAttack);
        hpAfterAttack = Math.min(MAX_BATTLE_HP, hpAfterAttack + healAmount);
        shieldNow = true;
        setIsShielded(true);
      }
      setCurrentHp(hpAfterAttack);

      if (overusePenalty > 0) {
        appendLog({
          turn: nextTurn,
          emoji: '⚠️',
          title: `Overuse Penalty (${def.name})`,
          damage: overusePenalty,
          detail: `Used ${def.name} ${nextUses} times (limit ${MAX_FREE_POWER_USES}) — took 1,000 MP off!`,
          kind: 'counter',
          hpAfter: hpAfterAttack,
          maxHp: MAX_BATTLE_HP,
          rivalHpAfter: rivalHp,
        });
      }

      // Check with if/else if player's HP reached 0 from overuse
      if (hpAfterAttack <= 0) {
        setBattleResult('rival_won');
        setRecord((r) => ({ ...r, losses: r.losses + 1 }));
        setIsBusy(false);
        playAttackSound('hit', muted);
        appendLog({
          turn: nextTurn,
          emoji: '💀',
          title: 'Game Over 💀',
          detail: 'Overusing powers past 10 uses drained the last 1,000 MP!',
          kind: 'system',
          hpAfter: 0,
          maxHp: MAX_BATTLE_HP,
          rivalHpAfter: rivalHp,
        });
        return;
      }

      // Beat 2: Strike lands on Dark Dragon Fruit
      const nextRivalHp = Math.max(0, rivalHp - damage);
      const impactDelay = attackId === 'arrow' ? 420 : attackId === 'lightning' ? 380 : 320;
      const impactTimer = window.setTimeout(() => {
        setRivalHp(nextRivalHp);
        triggerRivalEffect(
          { type: 'damaged', damage, isCrit, blockedByRival: rivalWasShielded },
          680
        );

        const shieldNote = rivalWasShielded
          ? ` (Dark Dragon Fruit's Shadow Shield cut damage in half!)`
          : '';

        const effectDetail =
          attackId === 'shield'
            ? `Dragon Fruit spun into Shield Guard (blocks 65% next strike)${
                healAmount > 0 ? ` and recovered +${healAmount.toLocaleString()} HP!` : '!'
              }${shieldNote}`
            : attackId === 'arrow'
              ? `${
                  isCrit
                    ? 'Dragon Fruit dashed across the arena and landed a critical seed volley!'
                    : 'Dragon Fruit leaped forward and launched glowing seed arrows!'
                }${shieldNote}`
              : `${
                  isCrit
                    ? 'Dragon Fruit soared skyward and unleashed a supercharged lightning strike!'
                    : 'Dragon Fruit bounded into the air and struck Dark Dragon Fruit with lightning!'
                }${shieldNote}`;

        appendLog({
          turn: nextTurn,
          emoji: def.emoji,
          title: `${def.name} (${nextUses}/${MAX_FREE_POWER_USES})`,
          damage,
          heal: healAmount > 0 ? healAmount : undefined,
          isCrit,
          detail: effectDetail,
          kind: attackId,
          hpAfter: hpAfterAttack,
          maxHp: MAX_BATTLE_HP,
          rivalHpAfter: nextRivalHp,
        });

        // If / else check when enemy health reaches 0
        if (nextRivalHp <= 0) {
          setBattleResult('player_won');
          setRecord((r) => ({ ...r, wins: r.wins + 1 }));
          setIsBusy(false);
          playAttackSound('time', muted);
          appendLog({
            turn: nextTurn,
            emoji: '🏆',
            title: 'YOU WIN! 🏆',
            detail: `${profile.name} defeated Dark Dragon Fruit in the 45,000 HP Monster Clash!`,
            kind: 'system',
            hpAfter: hpAfterAttack,
            maxHp: MAX_BATTLE_HP,
            rivalHpAfter: 0,
          });
        } else if (frozenTurns > 0) {
          const remaining = frozenTurns - 1;
          setFrozenTurns(remaining);
          setIsBusy(false);
          appendLog({
            turn: nextTurn,
            emoji: '⏱️',
            title: 'Dark Dragon Fruit Frozen!',
            detail: 'Stop Time prevented Dark Dragon Fruit from counterattacking this turn.',
            kind: 'special',
            hpAfter: hpAfterAttack,
            maxHp: MAX_BATTLE_HP,
            rivalHpAfter: nextRivalHp,
          });
        } else {
          // Beat 3: Enemy attacks back (balanced 50/50)
          const rivalTurnTimer = window.setTimeout(() => {
            const canDrain = nextRivalHp < MAX_BATTLE_HP * 0.72 && Math.random() < 0.24;
            const canShield = !canDrain && nextRivalHp < MAX_BATTLE_HP * 0.62 && Math.random() < 0.2;

            let moveName = 'Pitaya Claw Slash';
            let rawDamage = randomInt(4100, 5700);
            let rivalCrit = Math.random() < 0.25;
            let rivalHeal = 0;
            let activatesRivalShield = false;

            if (canDrain) {
              moveName = 'Midnight Drain';
              rawDamage = randomInt(3200, 4300);
              rivalCrit = false;
              rivalHeal = Math.min(3000, MAX_BATTLE_HP - nextRivalHp);
            } else if (canShield) {
              moveName = 'Shadow Shield Strike';
              rawDamage = randomInt(3400, 4600);
              rivalCrit = false;
              activatesRivalShield = true;
            } else {
              const roll = Math.random();
              if (roll < 0.36) {
                moveName = 'Dark Seed Barrage';
                rawDamage = randomInt(4400, 6100);
              } else if (roll < 0.72) {
                moveName = 'Cyan Storm Fang';
                rawDamage = randomInt(4900, 6900);
              }
            }

            if (rivalCrit) {
              rawDamage = Math.round(rawDamage * 1.42);
            }

            const finalRivalHp = Math.min(MAX_BATTLE_HP, nextRivalHp + rivalHeal);
            if (rivalHeal > 0) {
              setRivalHp(finalRivalHp);
            }
            if (activatesRivalShield) {
              setIsRivalShielded(true);
            }

            const finalIncoming = shieldNow ? Math.round(rawDamage * 0.35) : rawDamage;
            const blockedAmount = rawDamage - finalIncoming;

            triggerRivalEffect({ type: 'attacking', attackName: moveName, heal: rivalHeal }, 680);

            const hitPlayerTimer = window.setTimeout(() => {
              triggerPlayerEffect(
                {
                  type: 'enemy_hit',
                  value: shieldNow ? blockedAmount : finalIncoming,
                  blocked: shieldNow,
                },
                640
              );

              const nextPlayerHp = Math.max(0, hpAfterAttack - finalIncoming);
              setCurrentHp(nextPlayerHp);

              if (shieldNow) {
                setIsShielded(false);
                playAttackSound('shield', muted);
              } else {
                playAttackSound('hit', muted);
              }

              // If / else check when player's health reaches 0
              if (nextPlayerHp <= 0) {
                setBattleResult('rival_won');
                setRecord((r) => ({ ...r, losses: r.losses + 1 }));
                appendLog({
                  turn: nextTurn,
                  emoji: '💀',
                  title: 'Game Over 💀',
                  damage: finalIncoming,
                  detail: `Dark Dragon Fruit's ${moveName} dealt ${finalIncoming.toLocaleString()} HP and knocked out ${profile.name}!`,
                  kind: 'counter',
                  hpAfter: 0,
                  maxHp: MAX_BATTLE_HP,
                  rivalHpAfter: finalRivalHp,
                });
              } else {
                appendLog({
                  turn: nextTurn,
                  emoji: '🐱',
                  title: `Dark Dragon Fruit used ${moveName}`,
                  damage: finalIncoming,
                  isCrit: rivalCrit && !shieldNow,
                  detail: shieldNow
                    ? `Your Shield absorbed 65% (${blockedAmount.toLocaleString()} blocked) — you took ${finalIncoming.toLocaleString()} HP.${
                        activatesRivalShield ? ' Enemy also raised Shadow Shield!' : ''
                      }`
                    : `${rivalCrit ? 'Critical hit! ' : ''}Dealt ${finalIncoming.toLocaleString()} HP${
                        rivalHeal > 0
                          ? ` and drained +${rivalHeal.toLocaleString()} HP!`
                          : activatesRivalShield
                            ? ' and raised Shadow Shield (halves your next hit)!'
                            : '.'
                      }`,
                  kind: 'counter',
                  hpAfter: nextPlayerHp,
                  maxHp: MAX_BATTLE_HP,
                  rivalHpAfter: finalRivalHp,
                });
              }

              setIsBusy(false);
            }, 260);
            timersRef.current.push(hitPlayerTimer);
          }, 560);
          timersRef.current.push(rivalTurnTimer);
        }
      }, impactDelay);

      timersRef.current.push(impactTimer);
    },
    [
      appendLog,
      attackUses,
      battleResult,
      currentHp,
      frozenTurns,
      isBusy,
      isRivalShielded,
      isShielded,
      muted,
      profile.damageMultiplier,
      profile.name,
      rivalHp,
      shieldCooldown,
      triggerPlayerEffect,
      triggerRivalEffect,
      turnCount,
    ]
  );

  const handleRoar = useCallback(() => {
    playAttackSound('roar', muted);
    triggerPlayerEffect({ type: 'roar' }, 650);
    const nextTurn = turnCount + 1;
    setTurnCount(nextTurn);
    appendLog({
      turn: nextTurn,
      emoji: '📣',
      title: `${profile.name} Roared!`,
      detail: 'Let out a brave cosmic roar across the fruit bowl!',
      kind: 'special',
      hpAfter: currentHp,
      maxHp: MAX_BATTLE_HP,
      rivalHpAfter: rivalHp,
    });
  }, [appendLog, currentHp, muted, profile.name, rivalHp, triggerPlayerEffect, turnCount]);

  const handleUseCardPower = useCallback(() => {
    if (battleResult !== 'ongoing' || isBusy || powerUsedCount >= 1) return;
    const nextTurn = turnCount + 1;
    setTurnCount(nextTurn);
    setPowerUsedCount((c) => c + 1);
    playAttackSound('time', muted);

    if (form === 'base') {
      setFrozenTurns(1);
      triggerPlayerEffect({ type: 'stop_time' }, 720);
      appendLog({
        turn: nextTurn,
        emoji: '⏱️',
        title: 'STOP TIME Activated',
        detail: 'Froze Dark Dragon Fruit for your next attack!',
        kind: 'special',
        hpAfter: currentHp,
        maxHp: MAX_BATTLE_HP,
        rivalHpAfter: rivalHp,
      });
    } else {
      const healed = Math.min(4500, MAX_BATTLE_HP - currentHp);
      const nextHp = Math.min(MAX_BATTLE_HP, currentHp + healed);
      setCurrentHp(nextHp);
      triggerPlayerEffect({ type: 'rewind', value: healed }, 720);
      appendLog({
        turn: nextTurn,
        emoji: '🕰️',
        title: 'REWIND TIME Activated',
        heal: healed > 0 ? healed : undefined,
        detail: `Spun every clock backwards to restore +${healed.toLocaleString()} HP!`,
        kind: 'special',
        hpAfter: nextHp,
        maxHp: MAX_BATTLE_HP,
        rivalHpAfter: rivalHp,
      });
    }
  }, [
    appendLog,
    battleResult,
    currentHp,
    form,
    isBusy,
    muted,
    powerUsedCount,
    rivalHp,
    triggerPlayerEffect,
    turnCount,
  ]);

  const handleToggleForm = useCallback(() => {
    if (battleResult !== 'ongoing' || isBusy) return;
    const nextForm: MonsterForm = form === 'base' ? 'mega' : 'base';
    setForm(nextForm);
    playAttackSound('time', muted);
    triggerPlayerEffect({ type: nextForm === 'mega' ? 'rewind' : 'stop_time' }, 650);

    const nextTurn = turnCount + 1;
    setTurnCount(nextTurn);
    appendLog({
      turn: nextTurn,
      emoji: nextForm === 'mega' ? '🌟' : '🌸',
      title:
        nextForm === 'mega'
          ? 'Evolved into MEGA DRAGON FRUIT!'
          : 'Switched to DRAGON FRUIT',
      detail:
        nextForm === 'mega'
          ? 'Both monsters stay at 45,000 HP, and your attacks gain a 1.1× Mega surge!'
          : 'Switched back to base Dragon Fruit form.',
      kind: 'special',
      hpAfter: currentHp,
      maxHp: MAX_BATTLE_HP,
      rivalHpAfter: rivalHp,
    });
  }, [
    appendLog,
    battleResult,
    currentHp,
    form,
    isBusy,
    muted,
    rivalHp,
    triggerPlayerEffect,
    turnCount,
  ]);

  const handleResetBattle = useCallback(() => {
    clearScheduledTimers();
    setIsBusy(false);
    setBattleResult('ongoing');
    setCurrentHp(MAX_BATTLE_HP);
    setRivalHp(MAX_BATTLE_HP);
    setIsShielded(false);
    setIsRivalShielded(false);
    setShieldCooldown(0);
    setPowerUsedCount(0);
    setFrozenTurns(0);
    setAttackUses({ shield: 0, arrow: 0, lightning: 0 });
    setTurnCount(0);
    setTotalDamageDealt(0);
    setAttacksUsed(0);
    setLastHit(null);
    setLastHitPerAttack({});
    setActiveEffect(null);
    setRivalEffect(null);
    setBattleLog([
      {
        id: `reset-${Date.now()}`,
        turn: 0,
        emoji: '⚔️',
        title: 'New Monster Clash Ready!',
        detail: `${profile.name} (45,000 HP) vs ${RIVAL_PROFILE.name} (45,000 HP). 50/50 match!`,
        kind: 'system',
        hpAfter: MAX_BATTLE_HP,
        maxHp: MAX_BATTLE_HP,
        rivalHpAfter: MAX_BATTLE_HP,
      },
    ]);
  }, [clearScheduledTimers, profile.name]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') handleAttack('shield');
      if (e.key === '2') handleAttack('arrow');
      if (e.key === '3') handleAttack('lightning');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleAttack]);

  return (
    <div className="min-h-screen bg-[#080410] text-slate-100 relative overflow-x-hidden">
      {/* Epic Dark Battle Arena Ambient Glows */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 h-[420px] w-[420px] rounded-full bg-pink-600/20 blur-3xl" />
        <div className="absolute top-1/4 -right-24 h-[420px] w-[420px] rounded-full bg-cyan-500/18 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 border-b border-white/10 bg-[#080410]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
            Monster Clash Arena
          </span>

          <div className="hidden sm:flex items-center gap-3 text-xs font-medium text-slate-300">
            <span>Dragon Fruit vs Dark Dragon Fruit</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-white">
              Record {record.wins}W · {record.losses}L
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-100 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? 'Sound Off' : 'Sound On'}</span>
          </button>
        </div>
      </header>

      {/* Main Arena */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Live 60fps Animated Battle Stage */}
        <BattleStageCanvas
          form={form}
          playerName={profile.name}
          rivalName={RIVAL_PROFILE.name}
          playerHp={currentHp}
          playerMaxHp={MAX_BATTLE_HP}
          rivalHp={rivalHp}
          rivalMaxHp={MAX_BATTLE_HP}
          isShielded={isShielded}
          isRivalShielded={isRivalShielded}
          frozenTurns={frozenTurns}
          battleResult={battleResult}
          isBusy={isBusy}
          playerImageSrc={profile.imageSrc}
          rivalImageSrc={RIVAL_PROFILE.imageSrc}
          activeEffect={activeEffect}
          rivalEffect={rivalEffect}
          onPlayAgain={handleResetBattle}
        />

        {/* 3-Column Deck Below Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4">
            <MonsterCard
              profile={profile}
              currentHp={currentHp}
              isShielded={isShielded}
              frozenTurns={frozenTurns}
              activeEffect={activeEffect}
              onRoar={handleRoar}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col gap-5">
            <AttackConsole
              attacks={ATTACK_DEFINITIONS}
              form={form}
              damageMultiplier={profile.damageMultiplier}
              battleResult={battleResult}
              isBusy={isBusy}
              isShielded={isShielded}
              shieldCooldown={shieldCooldown}
              powerUsedCount={powerUsedCount}
              frozenTurns={frozenTurns}
              maxFreeUses={MAX_FREE_POWER_USES}
              attackUses={attackUses}
              lastHit={lastHit}
              lastHitPerAttack={lastHitPerAttack}
              onAttack={handleAttack}
              onToggleForm={handleToggleForm}
              onUseCardPower={handleUseCardPower}
              onResetBattle={handleResetBattle}
            />

            <BattleLog
              entries={battleLog}
              totalDamageDealt={totalDamageDealt}
              attacksUsed={attacksUsed}
              onClearLog={() => setBattleLog([])}
            />
          </div>

          <div className="lg:col-span-4">
            <RivalMonsterCard
              profile={RIVAL_PROFILE}
              currentHp={rivalHp}
              isRivalShielded={isRivalShielded}
              frozenTurns={frozenTurns}
              rivalEffect={rivalEffect}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

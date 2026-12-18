export type MonsterForm = 'base' | 'mega';

export type AttackId = 'shield' | 'arrow' | 'lightning';

export type BattleResult = 'ongoing' | 'player_won' | 'rival_won';

export type ActiveEffect =
  | null
  | {
      type: AttackId | 'roar' | 'stop_time' | 'rewind' | 'enemy_hit';
      value?: number;
      isCrit?: boolean;
      blocked?: boolean;
      overusePenalty?: number;
      key: number;
    };

export type RivalEffect =
  | null
  | {
      type: 'damaged' | 'attacking' | 'frozen' | 'defeated';
      attackName?: string;
      damage?: number;
      heal?: number;
      isCrit?: boolean;
      blockedByRival?: boolean;
      key: number;
    };

export interface AttackDefinition {
  id: AttackId;
  name: string;
  emoji: string;
  minDamage: number;
  maxDamage: number;
  critChance: number;
  effectSummary: string;
  gradientClass: string;
  ringClass: string;
  shortcut: string;
}

export interface BattleLogEntry {
  id: string;
  turn: number;
  emoji: string;
  title: string;
  damage?: number;
  heal?: number;
  isCrit?: boolean;
  detail: string;
  kind: 'shield' | 'arrow' | 'lightning' | 'special' | 'counter' | 'system';
  hpAfter: number;
  maxHp: number;
  rivalHpAfter?: number;
}

export interface MonsterProfile {
  form: MonsterForm;
  kicker: string;
  name: string;
  maxHp: number;
  imageSrc: string;
  imageAlt: string;
  flavorLead: string;
  flavorBold: string;
  powerLabel: string;
  powerName: string;
  powerDesc: string;
  evolvesFrom?: string;
  attackStat: number;
  speedStat: string;
  cutenessStat: number;
  damageMultiplier: number;
}

export interface RivalProfile {
  kicker: string;
  name: string;
  maxHp: number;
  imageSrc: string;
  imageAlt: string;
  flavorLead: string;
  flavorBold: string;
  powerLabel: string;
  powerName: string;
  powerDesc: string;
  attackStat: number;
  speedStat: string;
  ferocityStat: number;
}

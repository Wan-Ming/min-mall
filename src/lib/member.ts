export type MemberLevelConfig = {
  level: number;
  name: string;
  thresholdCents: number;
  rateBp: number;
  badgeClass: string;
  accentClass: string;
};

// 会员等级唯一事实源：折扣率是资金规则，写死在代码而非后台可改
export const MEMBER_LEVELS: readonly MemberLevelConfig[] = [
  {
    level: 0,
    name: "普通会员",
    thresholdCents: 0,
    rateBp: 10000,
    badgeClass: "bg-zinc-100 text-zinc-600 border-zinc-200",
    accentClass: "bg-zinc-400",
  },
  {
    level: 1,
    name: "心悦1级",
    thresholdCents: 8000_00,
    rateBp: 9800,
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    accentClass: "bg-sky-500",
  },
  {
    level: 2,
    name: "心悦2级",
    thresholdCents: 80000_00,
    rateBp: 9500,
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
    accentClass: "bg-violet-500",
  },
  {
    level: 3,
    name: "心悦3级",
    thresholdCents: 800000_00,
    rateBp: 9000,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    accentClass: "bg-amber-500",
  },
];

export function getLevelConfig(level: number): MemberLevelConfig {
  const matched = MEMBER_LEVELS.find((item) => item.level === level);
  return matched ?? MEMBER_LEVELS[0];
}

export function getRateBp(level: number): number {
  return getLevelConfig(level).rateBp;
}

// 按累计消费算达标等级：取满足门槛的最高一级
export function getMemberLevel(totalSpentCents: number): number {
  let level = 0;
  for (const item of MEMBER_LEVELS) {
    if (totalSpentCents >= item.thresholdCents) level = item.level;
  }
  return level;
}

export function getNextLevelConfig(level: number): MemberLevelConfig | null {
  return MEMBER_LEVELS.find((item) => item.level === level + 1) ?? null;
}
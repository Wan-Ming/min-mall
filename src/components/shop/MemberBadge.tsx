import { getLevelConfig } from "@/lib/member";

export default function MemberBadge({ level }: { level: number }) {
  const config = getLevelConfig(level);
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs ${config.badgeClass}`}
    >
      {config.name}
    </span>
  );
}
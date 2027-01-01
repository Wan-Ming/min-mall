import { formatCents } from "@/lib/money";
import { getLevelConfig, getNextLevelConfig } from "@/lib/member";
import { requireUser } from "@/lib/session";
import { logoutAction } from "@/actions/auth.actions";
import MemberBadge from "@/components/shop/MemberBadge";

// 该页依赖 cookies() 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

export default async function AccountPage() {
  const user = await requireUser();
  const levelConfig = getLevelConfig(user.memberLevel);
  const nextLevel = getNextLevelConfig(user.memberLevel);

  // 升级进度：当前级门槛 → 下一级门槛（区间内百分比）
  let progress = 1;
  if (nextLevel) {
    const span = nextLevel.thresholdCents - levelConfig.thresholdCents;
    progress = Math.min(1, Math.max(0, (user.totalSpentCents - levelConfig.thresholdCents) / span));
  }
  const remainCents = nextLevel ? nextLevel.thresholdCents - user.totalSpentCents : 0;
  const discountText =
    levelConfig.rateBp < 10000 ? `${(levelConfig.rateBp / 1000).toFixed(1)} 折` : "无折扣";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">个人中心</h1>

      <section className="mb-6 rounded-lg border bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-zinc-500">会员卡</h2>
          <MemberBadge level={user.memberLevel} />
        </div>

        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-zinc-500">当前等级</dt>
            <dd className="mt-1 font-medium">{levelConfig.name}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">累计消费</dt>
            <dd className="mt-1 font-medium">¥{formatCents(user.totalSpentCents)}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">当前折扣</dt>
            <dd className="mt-1 font-medium">{discountText}</dd>
          </div>
        </dl>

        <div className="mt-5">
          {nextLevel ? (
            <>
              <div className="flex items-center justify-between text-xs text-zinc-500">
                <span>
                  距 {nextLevel.name} 还差 ¥{formatCents(remainCents)}
                </span>
                <span>{Math.round(progress * 100)}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-2 rounded-full ${levelConfig.accentClass}`}
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </>
          ) : (
            <p className="text-xs text-zinc-400">已达最高等级，感谢支持！</p>
          )}
        </div>
      </section>

      <div className="rounded-lg border bg-white p-6">
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-zinc-500">邮箱</dt>
            <dd className="mt-1 font-medium">{user.email}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">昵称</dt>
            <dd className="mt-1 font-medium">{user.name}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">角色</dt>
            <dd className="mt-1 font-medium">{user.role === "ADMIN" ? "管理员" : "普通用户"}</dd>
          </div>
        </dl>
        <form action={logoutAction} className="mt-6">
          <button
            type="submit"
            className="rounded border border-rose-300 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"
          >
            退出登录
          </button>
        </form>
      </div>
    </div>
  );
}
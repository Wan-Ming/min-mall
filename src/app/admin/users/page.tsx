import MemberBadge from "@/components/shop/MemberBadge";
import { formatCents } from "@/lib/money";
import { formatDateTime } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";
import { adminListUsers } from "@/services/user.service";

// 该页依赖 cookies() 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await adminListUsers();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">用户管理</h1>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-zinc-500">
              <th className="px-4 py-3 font-medium">用户</th>
              <th className="px-4 py-3 font-medium">等级</th>
              <th className="px-4 py-3 font-medium">累计消费</th>
              <th className="px-4 py-3 font-medium">订单数</th>
              <th className="px-4 py-3 font-medium">角色</th>
              <th className="px-4 py-3 font-medium">注册时间</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b last:border-0">
                <td className="px-4 py-3">
                  <div className="font-medium">{u.name}</div>
                  <div className="text-xs text-zinc-400">{u.email}</div>
                </td>
                <td className="px-4 py-3">
                  <MemberBadge level={u.memberLevel} />
                </td>
                <td className="px-4 py-3">¥{formatCents(u.totalSpentCents)}</td>
                <td className="px-4 py-3">{u.orderCount}</td>
                <td className="px-4 py-3">{u.role === "ADMIN" ? "管理员" : "会员"}</td>
                <td className="px-4 py-3 text-zinc-500">{formatDateTime(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
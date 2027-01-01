import Link from "next/link";
import MemberBadge from "@/components/shop/MemberBadge";
import { logoutAction } from "@/actions/auth.actions";
import { getSession } from "@/lib/session";
import { getCartCount } from "@/services/cart.service";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const user = await getSession();
  const cartCount = user ? await getCartCount(user.id) : 0;

  return (
    <>
      <header className="border-b bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="text-lg font-bold">
            Mini Mall
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/products" className="hover:text-sky-600">
              商品
            </Link>
            <Link href="/cart" className="flex items-center gap-1 hover:text-sky-600">
              购物车
              {cartCount > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-xs leading-none text-white">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>
            {user ? (
              <>
                <Link href="/orders" className="hover:text-sky-600">
                  我的订单
                </Link>
                {user.role === "ADMIN" && (
                  <Link href="/admin" className="font-medium text-sky-600 hover:text-sky-700">
                    后台管理
                  </Link>
                )}
                <MemberBadge level={user.memberLevel} />
                <Link href="/account" className="hover:text-sky-600">
                  {user.name}
                </Link>
                <form action={logoutAction}>
                  <button type="submit" className="text-zinc-500 hover:text-rose-600">
                    退出
                  </button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login" className="hover:text-sky-600">
                  登录
                </Link>
                <Link
                  href="/register"
                  className="rounded bg-sky-600 px-3 py-1.5 text-white hover:bg-sky-700"
                >
                  注册
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t py-6 text-center text-xs text-zinc-400">
        Mini Mall - 本地演示项目
      </footer>
    </>
  );
}
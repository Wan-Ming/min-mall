import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import type { RegisterInput } from "@/lib/validators/auth";

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

const GENERIC_LOGIN_ERROR = "邮箱或密码错误";

// ---- 登录失败限流（防暴力破解）----
// SQLite 持久化：服务重启后锁定期仍生效，单进程本地部署无需引入 Redis。
// 每个邮箱一行；windowStart 过期即清扫，避免攻击者用海量随机邮箱撑大库表。
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 分钟滑动窗口
const LOCK_MS = 15 * 60 * 1000; // 触发后锁定 15 分钟

async function sweepExpired(): Promise<void> {
  // 锁定中记录的 windowStart 会被重置为锁定起点（近 15 分钟内），不会命中此条件，故不会被误删
  await prisma.loginAttempt.deleteMany({
    where: { windowStart: { lte: new Date(Date.now() - WINDOW_MS) } },
  });
}

async function assertNotLocked(email: string): Promise<void> {
  const rec = await prisma.loginAttempt.findUnique({ where: { email } });
  if (!rec) return;

  if (rec.lockedUntil && rec.lockedUntil.getTime() > Date.now()) {
    const mins = Math.ceil((rec.lockedUntil.getTime() - Date.now()) / 60_000);
    throw new AuthError(`尝试过于频繁，请 ${mins} 分钟后再试`);
  }

  // 窗口已过期则重置计数
  if (rec.windowStart.getTime() + WINDOW_MS <= Date.now()) {
    await prisma.loginAttempt.delete({ where: { email } });
  }
}

async function recordAttempt(email: string): Promise<void> {
  const now = Date.now();
  const rec = await prisma.loginAttempt.findUnique({ where: { email } });

  if (!rec || rec.windowStart.getTime() + WINDOW_MS <= now) {
    await prisma.loginAttempt.upsert({
      where: { email },
      create: { email, count: 1, windowStart: new Date(now) },
      update: { count: 1, windowStart: new Date(now), lockedUntil: null },
    });
    return;
  }

  const count = rec.count + 1;
  if (count >= MAX_ATTEMPTS) {
    await prisma.loginAttempt.update({
      where: { email },
      data: { count: 0, windowStart: new Date(now), lockedUntil: new Date(now + LOCK_MS) },
    });
  } else {
    await prisma.loginAttempt.update({
      where: { email },
      data: { count },
    });
  }
}

async function clearAttempts(email: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { email } });
}

let dummyHash: Promise<string> | null = null;

function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("min-mall-dummy-password");
  return dummyHash;
}

export async function register(input: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AuthError("该邮箱已被注册");

  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.user.create({
      data: { email: input.email, name: input.name, passwordHash },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AuthError("该邮箱已被注册");
    }
    throw error;
  }
}

export async function authenticate(email: string, password: string) {
  await sweepExpired();
  await assertNotLocked(email);

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    // 用户不存在也走一次哈希比对，避免响应时间暴露账号是否存在
    await verifyPassword(password, await getDummyHash());
    await recordAttempt(email);
    throw new AuthError(GENERIC_LOGIN_ERROR);
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    await recordAttempt(email);
    throw new AuthError(GENERIC_LOGIN_ERROR);
  }

  await clearAttempts(email);
  return user;
}
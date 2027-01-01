# Mini Mall 微型电商

一个可本地跑通的微型电商闭环：浏览 → 注册/登录 → 加购 → 下单 → 模拟支付 → 后台管理，
重点验证**会员折扣**与**并发下单**的资金/库存一致性。单仓库、单进程、单 SQLite，仅本地运行。

## 技术栈

| 层 | 选型 |
|---|---|
| 框架 | Next.js 16.5（App Router + Turbopack，RSC + Server Actions） |
| 语言 | TypeScript（strict） |
| ORM / DB | Prisma 5.22 + SQLite |
| 样式 | TailwindCSS 4 |
| 校验 | Zod |
| 密码 | bcrypt（cost=10） |
| 认证 | 自研 Session 表 + httpOnly Cookie |

## 快速开始

```bash
npm install
cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
npx prisma db push      # 依据 prisma/schema.prisma 生成 SQLite 表结构
npx tsx prisma/seed.ts  # 填充种子数据（3 分类 / 12 商品 / 2 账号），幂等可重复执行
npm run dev             # 打开 http://localhost:3000
```

> 环境变量只有 `DATABASE_URL`（默认 `file:./dev.db`）。`.env` 与数据库文件 `prisma/dev.db` 均已被 `.gitignore` 忽略，不会进入仓库。

## 测试账号

> 仅为本地演示预置，**切勿用于任何生产环境**。首次部署前请修改或删除 seed 中的默认账号。

| 角色 | 邮箱 | 密码 |
|---|---|---|
| 管理员 | admin@minmall.dev | admin1234 |
| 普通会员 | member@minmall.dev | member1234 |

## 常用命令

```bash
npm run dev          # 开发服务器
npm run build        # 生产构建
npm run start        # 生产启动
npm run lint         # ESLint
npx tsc --noEmit     # TypeScript 类型检查
```

## 目录结构

```
src/
  actions/      # Server Actions：解析 → Zod 校验 → 鉴权 → 调 service → revalidatePath
  app/          # 页面路由：(shop) 前台 / (auth) 认证 / admin 后台
  components/   # UI 组件（shop / admin）
  lib/          # 基础设施：db / session / password / money / member / validators
  services/     # 领域服务层，唯一可直接访问 Prisma 的层
prisma/
  schema.prisma # 数据模型（SQLite 用 String 替代 enum）
  seed.ts       # 种子数据
docs/PLAN.md    # 设计权威文档
```

## 关键约定

- 金额一律使用「分」的整数，全链路不做浮点运算。
- 折扣用基点整数：10000 = 无折扣，9800 = 9.8 折。
- 下单走 `prisma.$transaction`，用 `updateMany` 条件更新防超卖；支付用 `updateMany(where: status=PENDING)` 保证幂等。
- 下单瞬间把 `memberLevelSnap` / `discountRateBp` 冻结进订单，不追溯已支付订单。
- 会员等级唯一事实源在 `src/lib/member.ts`（写死代码，资金规则不走后台）。

## 安全要点

- **会话**：32 字节随机 token，SHA-256 哈希后落库（库中不存明文）；Cookie 设置 httpOnly / SameSite=Lax / Secure（生产）。
- **登录限流**：15 分钟滑动窗口，失败 5 次锁定 15 分钟；记录持久化在 SQLite `LoginAttempt` 表，服务重启后锁定期仍生效。
- **越权防护**：所有写操作在服务端鉴权并校验数据归属；后台守卫返回 404 而非 403，不暴露后台存在。
- **防超卖 / 幂等**：下单与支付均用 `updateMany` 条件更新 + `$transaction`，受影响行数为 0 即回滚或跳过。
- **图片 SSRF 防护**：`next/image` 的 `remotePatterns` 仅允许白名单域名（`src/lib/image-hosts.ts` 单一事实源），且站内相对路径排除 `//host` 形式，阻断 `/_next/image` 被当作内网探测跳板。
- **响应头**：全站注入 CSP / X-Frame-Options / X-Content-Type-Options / Referrer-Policy / Permissions-Policy / HSTS，见 `next.config.ts`；生产环境 CSP 已移除 `script-src` 的 `unsafe-eval`。
- **依赖与密钥**：`.env` 不入库（模板见 `.env.example`）；仓库不含任何真实密钥、数据库文件或用户数据。
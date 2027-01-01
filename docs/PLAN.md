# Mini Mall 架构设计与实施计划

> 版本 v1.1 · 含「心悦会员」体系
> 项目根目录：仓库根目录（下文路径均相对仓库根）

---

## 1. 项目定位与边界

微型电商单体应用：单仓库、单进程、单数据库，把「浏览 → 注册登录 → 加购 → 下单 → 后台管理」串成一条可跑通的闭环。

**非目标**：真实支付网关、多商户、多仓库存、优惠券引擎、搜索引擎集群、消息队列、Redis。

---

## 2. 技术栈与版本风险

| 层 | 选型 | 说明 |
|---|---|---|
| 框架 | Next.js 16.5（App Router + Turbopack） | 全栈单体，RSC + Server Actions |
| 语言 | TypeScript（strict） | 端到端类型 |
| ORM / DB | Prisma 5.22 + SQLite | `file:./dev.db`，本地零依赖 |
| 样式 | TailwindCSS 4 | CSS-first（`@theme`），无 `tailwind.config.js` |
| 校验 | Zod | 所有边界输入 |
| 密码 | bcrypt | cost=10 |
| 认证 | 自研 Session 表 + httpOnly Cookie | 不引入 NextAuth v5（beta，适配成本高） |

**已知风险（P0 阶段实测确认）**

1. Next 16 将 `middleware.ts` 更名为 `proxy.ts`，且 `params` / `searchParams` 为 Promise。本设计**不把鉴权押在 proxy 上**：权威校验放在 layout / Server Action / service 内，proxy 仅做粗粒度跳转。
2. Prisma 5 官方支持至 Node 20，本机 Node 22.23 可运行但可能出现 engine 警告。若装后跑不起来，回退方案为升 Prisma 6（schema 无需改动）。
3. SQLite 并发写弱：下单必须走事务 + 条件更新，防超卖与超扣。

---

## 3. 目录结构

```
min_mall/
├─ docs/PLAN.md                 # 本文档
├─ prisma/
│  ├─ schema.prisma
│  └─ seed.ts                   # 3 分类 / 12 商品 / 1 管理员 / 1 测试会员
├─ src/
│  ├─ app/
│  │  ├─ (shop)/                # 前台，共用 shop layout
│  │  │  ├─ page.tsx            # 首页
│  │  │  ├─ products/page.tsx   # 列表 ?q= &category= &sort= &page=
│  │  │  ├─ products/[slug]/page.tsx
│  │  │  ├─ cart/page.tsx
│  │  │  ├─ checkout/page.tsx
│  │  │  ├─ account/page.tsx    # 个人中心：会员卡 / 等级 / 进度
│  │  │  ├─ orders/page.tsx
│  │  │  └─ orders/[orderNo]/page.tsx
│  │  ├─ (auth)/login/page.tsx · register/page.tsx
│  │  ├─ admin/                 # layout 内强制 role=ADMIN
│  │  │  ├─ page.tsx            # 概览
│  │  │  ├─ products/ · products/new/ · products/[id]/edit/
│  │  │  ├─ categories/
│  │  │  ├─ orders/ · orders/[id]/
│  │  │  └─ users/              # 只读：等级 / 累计消费（可选）
│  │  └─ api/health/route.ts    # 唯一 Route Handler
│  ├─ actions/                  # "use server"，只做 解析→校验→鉴权→调 service→revalidate
│  │  ├─ auth.actions.ts · cart.actions.ts · order.actions.ts
│  │  └─ admin/{product,category,order}.actions.ts
│  ├─ services/                 # 领域服务：业务规则 + 事务边界，唯一可触碰 prisma 的层
│  │  ├─ auth.service.ts · product.service.ts · category.service.ts
│  │  ├─ cart.service.ts · order.service.ts · member.service.ts
│  ├─ lib/
│  │  ├─ db.ts                  # PrismaClient 单例（dev 挂 globalThis）
│  │  ├─ session.ts             # 签发 / 校验 / 销毁
│  │  ├─ password.ts · money.ts
│  │  ├─ member.ts              # 会员等级唯一事实源（阈值 + 折扣基点）
│  │  └─ validators/*.ts        # Zod schema
│  └─ components/{ui,shop,admin}/
└─ .env                         # DATABASE_URL（入 .gitignore，模板见 .env.example）
```

**分层铁律**：组件不直接 import prisma；`actions/` 不放业务规则；折扣、库存、状态机逻辑只在 `services/` 中。这样后续换 Postgres 或加 HTTP API 只改 service 实现。

---

## 4. 数据模型

```prisma
enum Role          { USER ADMIN }
enum ProductStatus { ACTIVE DRAFT ARCHIVED }
enum OrderStatus   { PENDING PAID SHIPPED COMPLETED CANCELLED }

model User {
  id                String    @id @default(cuid())
  email             String    @unique
  passwordHash      String
  name              String
  role              Role      @default(USER)

  // ---- 会员字段 ----
  memberLevel       Int       @default(0)   // 0 普通 / 1 心悦1 / 2 心悦2 / 3 心悦3
  totalSpentCents   Int       @default(0)   // 累计实付（分），等级唯一依据
  memberUpgradedAt  DateTime?               // 最近一次升级时间

  createdAt         DateTime  @default(now())
  sessions          Session[]
  orders            Order[]
  cart              Cart?
  @@index([memberLevel])
}

model Session {
  id        String   @id @default(cuid())
  token     String   @unique          // 存 hash，不存明文
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())
  @@index([userId])
}

model Category {
  id          String    @id @default(cuid())
  name        String    @unique
  slug        String    @unique
  description String?
  products    Product[]
}

model Product {
  id          String        @id @default(cuid())
  name        String
  slug        String        @unique
  description String
  priceCents  Int                          // 单位：分，禁止浮点
  stock       Int           @default(0)
  imageUrl    String?
  status      ProductStatus @default(ACTIVE)
  categoryId  String
  category    Category      @relation(fields: [categoryId], references: [id])
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt
  cartItems   CartItem[]
  @@index([categoryId]) @@index([status])
}

model Cart {
  id     String     @id @default(cuid())
  userId String     @unique
  user   User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  items  CartItem[]
}

model CartItem {
  id        String  @id @default(cuid())
  cartId    String
  productId String
  quantity  Int
  cart      Cart    @relation(fields: [cartId], references: [id], onDelete: Cascade)
  product   Product @relation(fields: [productId], references: [id])
  @@unique([cartId, productId])
}

model Order {
  id              String      @id @default(cuid())
  orderNo         String      @unique
  userId          String
  user            User        @relation(fields: [userId], references: [id])
  status          OrderStatus @default(PENDING)

  // ---- 金额三段式（单位：分）----
  subtotalCents   Int         // 商品原价小计
  discountCents   Int         @default(0)   // 会员优惠额
  totalCents      Int         // 实付 = subtotal - discount

  // ---- 会员快照（下单时冻结，后续改规则不影响历史订单）----
  memberLevelSnap Int         @default(0)
  discountRateBp  Int         @default(10000)  // 基点：10000=无折扣,9800=9.8折

  receiverName    String
  receiverPhone   String
  address         String
  createdAt       DateTime    @default(now())
  paidAt          DateTime?
  items           OrderItem[]
  @@index([userId, status]) @@index([status])
}

model OrderItem {
  id             String  @id @default(cuid())
  orderId        String
  order          Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId      String?                       // 商品物理删除后置空，保留历史
  product        Product? @relation(fields: [productId], references: [id], onDelete: SetNull)
  nameSnapshot   String
  imageSnap      String?
  unitPriceCents Int
  quantity       Int
  @@index([orderId])
}
```

**关键取舍**

- **金额一律 Int 存「分」**，全链路不做浮点运算，折扣用基点（basis point）整数计算。
- **OrderItem 存快照**：商品改名/改价/删除都不破坏历史订单。商品下架用 `status=ARCHIVED` 软删除。
- **Session 落库**：可踢下线、改密码后批量失效，避免 JWT 无法撤销的问题。

---

## 5. 心悦会员体系

### 5.1 等级配置（唯一事实源：`src/lib/member.ts`）

| level | 名称 | 累计消费门槛 | 折扣 | 折扣基点 | 启用 |
|---|---|---|---|---|---|
| 0 | 普通会员 | 0 元 | 无 | 10000 | 默认 |
| 1 | 心悦 1 级 | 8,000 元 | 9.8 折 | 9800 | 达标自动 |
| 2 | 心悦 2 级 | 80,000 元 | 9.5 折 | 9500 | 达标自动 |
| 3 | 心悦 3 级 | 800,000 元 | 9.0 折 | 9000 | 达标自动 |

```ts
export const MEMBER_LEVELS = [
  { level: 0, name: '普通会员', thresholdCents: 0,          rateBp: 10000, color: 'slate'  },
  { level: 1, name: '心悦1级',  thresholdCents: 8_000_00,   rateBp: 9800,  color: 'sky'    },
  { level: 2, name: '心悦2级',  thresholdCents: 80_000_00,  rateBp: 9500,  color: 'violet' },
  { level: 3, name: '心悦3级',  thresholdCents: 800_000_00, rateBp: 9000,  color: 'amber'  },
] as const;
```

配置写死在代码而非后台可改：折扣率是资金规则，避免误操作导致资损。改规则 = 改代码 + 重新部署。

### 5.2 计费公式

```
payableCents  = Math.round(subtotalCents * rateBp / 10000)
discountCents = subtotalCents - payableCents
```

用 `Math.round` 而非 `floor`：避免商家永远多收一分，也让 9.8 折这类除不尽的金额有确定结果。

### 5.3 升级判定口径（已明确）

- **累加字段**：`User.totalSpentCents`
- **累加金额**：订单**实付金额** `totalCents`（即折扣后金额），不是原价小计
- **累加时机**：订单 `PENDING → PAID`（模拟支付成功）的同一事务内
- **等级只升不降**：按 `totalSpentCents` 重算时取 `max(当前等级, 新达标等级)`；唯一例外见 5.5 取消订单

> **口径说明**：需求原文为「下单达到一定标准升级」。此处落地为「支付成功后计入」，理由是未支付订单可被随意创建，按下单即升级会留下刷级漏洞。若你要求严格按下单即升级，改动点仅一处——把 `member.service.ts` 的等级重算调用从支付 action 移到创建订单事务末尾。

### 5.4 折扣生效范围

- 折扣只作用于**后续订单**，**不追溯**已支付订单。
- 下单瞬间把 `memberLevelSnap` 与 `discountRateBp` 冻结进订单，即使并发下用户升级，也不改已有订单金额。
- 商品单价、购物车展示价始终是原价；优惠只在**结算页**与**订单详情**以独立行呈现，避免用户对「商品降价了」产生误解。
- 折扣对**整单**生效（含运费，本项目无运费），不做单品类差异化。

### 5.5 取消订单的会员回滚

取消 `PENDING` 订单时，事务内：

1. 条件更新 `status: PENDING → CANCELLED`（受影响行数为 0 则中止，保证幂等）。
2. 回补库存 `stock + quantity`。
3. **若该单已支付过**（本设计 PENDING 单未支付，故不涉及）——若后续扩展「已支付订单退款」，需 `totalSpentCents - totalCents` 并**允许降级**，因为消费事实被撤销。

### 5.6 会员相关 UI

| 位置 | 内容 |
|---|---|
| 顶部导航 | 等级徽章（普通/心悦1/2/3，配色区分），未登录不显示 |
| `/account` | 会员卡：当前等级、累计消费、当前折扣率、距下一级差额 + 进度条 |
| `/checkout` | 优惠明细行：`商品小计 ¥x` / `会员优惠（心悦2级 9.5折）-¥y` / `应付 ¥z` |
| `/orders/[orderNo]` | 三段式金额 + 下单时的等级快照 |
| `/admin/users`（可选） | 只读表格：邮箱、等级、累计消费、注册时间 |

### 5.7 会员并发与一致性

- 支付事务内用 `update({ data: { totalSpentCents: { increment: totalCents } } })` 原子累加，再读回新值算等级，全程同一事务，避免两单并发支付互相覆盖。
- 等级重算与订单状态更新同事务提交；失败整体回滚，不出现「订单已付但等级没升」。
- 展示层读 `User.memberLevel` 为准，不实时计算，避免每次渲染扫全表订单。

---

## 6. 渲染与数据流

| 场景 | 策略 |
|---|---|
| 商品列表 / 详情 | RSC 服务端直查；筛选走 URL `searchParams`（可分享、可前进后退） |
| 分页 | `skip/take` + `count`，`pageSize=12` |
| 搜索 | Prisma `contains`（SQLite LIKE 对 ASCII 大小写不敏感，中文不受影响） |
| 加购 / 改数量 | `<form action={serverAction}>` + `useOptimistic` 乐观更新，失败回滚并提示 |
| 后台写操作 | Server Action + `revalidatePath` / `revalidateTag`，不引入全局缓存层 |
| 鉴权 | 首页只读公开；`/cart` `/checkout` `/orders` `/account` 在 layout 内取 session，未登录 `redirect('/login')` |

不引入 SWR / React Query：RSC + Server Actions 已覆盖全部读写，仅购物车角标用 `useOptimistic`。

---

## 7. 核心业务流程

**注册 / 登录**：Zod 校验 → bcrypt(cost=10) 哈希 → 唯一约束查重 → 建 User + Session → 写 httpOnly / SameSite=Lax / Secure(生产) cookie，7 天过期，DB 仅存 token 的 hash。登录失败统一提示「邮箱或密码错误」，不暴露账号是否存在。

**加购**：校验登录 → 校验商品 `ACTIVE` 且 `stock>0` → `upsert` CartItem（同商品累加，上限不超过库存）。

**下单（关键路径，必须事务）**

1. 读 CartItem，**重新从 DB 读**商品价格与库存（不信任何前端传值）。
2. 计算 `subtotalCents`；读 `User.memberLevel` → `discountRateBp`；算 `discountCents` / `totalCents`。
3. `prisma.$transaction`：
   - 逐件 `updateMany({ where: { id, status: 'ACTIVE', stock: { gte: qty } }, data: { stock: { decrement: qty } } })`，受影响行数为 0 即抛错回滚 → 天然防超卖。
   - 创建 Order（含三段金额与会员快照）+ OrderItem 快照。
   - 清空该用户购物车。
4. 生成 `orderNo`（时间戳 + 随机后缀），跳转订单详情。

**模拟支付**：条件更新 `updateMany({ where: { orderNo, status: 'PENDING' }, data: { status: 'PAID', paidAt: now } })` 保证幂等；同事务内累加 `totalSpentCents` 并重算 `memberLevel`、写 `memberUpgradedAt`。

**订单状态机**

```
PENDING ──支付──> PAID ──发货──> SHIPPED ──完成──> COMPLETED
   └────取消────> CANCELLED（回补库存）
```

非法跃迁在 service 层拒绝，前端按钮只是提示。

**后台权限**：`admin/layout.tsx` 取 session，`role !== 'ADMIN'` 直接 `notFound()`（返回 404 而非 403，不暴露后台存在）；每个 admin Server Action 内部**再次**校验 role，不依赖 layout。

---

## 8. 安全与工程约束

- 密码只存 bcrypt hash；Session token 存 hash。
- 所有写操作服务端鉴权 + 校验归属（`order.userId === session.userId`），防改 URL 越权。
- Zod 在 action 入口校验；`priceCents`、`stock`、`discountCents`、`totalCents`、`memberLevel` **禁止**从前端提交，一律服务端计算。
- 商品描述按纯文本渲染，不用 `dangerouslySetInnerHTML`。
- `.env` 存 `DATABASE_URL`（模板见 `.env.example`）；`dev.db`、`.env` 入 `.gitignore`。

---

## 9. 分阶段实施

| 阶段 | 内容 | 验收标准 |
|---|---|---|
| **P0** 脚手架 | `create-next-app`（TS + App Router + Tailwind4）、Prisma 初始化、完整 schema（含会员字段）、`db push`、seed | `npm run dev` 启动；`prisma studio` 能看到 3 分类 / 12 商品 / 管理员 / 测试会员 |
| **P1** 商品浏览 | 前台布局、列表（分页/排序/搜索/分类筛选）、详情页 | 四个筛选维度可任意组合，URL 可分享复现 |
| **P2** 认证 | 注册 / 登录 / 登出、session、路由保护 | 未登录访问 `/cart` 被重定向到 `/login` |
| **P3** 购物车 | 加购 / 改数量 / 删除 / 小计 | 刷新后状态持久；超库存被拒并提示 |
| **P4** 下单与订单 | 结算页、下单事务、订单列表 / 详情、模拟支付、取消 | 并发下单不超卖；取消后库存与累计消费正确回补 |
| **P5** 后台管理 | 商品 CRUD、分类 CRUD、订单状态流转 | 非管理员访问 `/admin` 返回 404；商品下架后前台不可见、历史订单不受影响 |
| **P6** 会员体系 | `lib/member.ts`、折扣计算、结算页优惠行、个人中心会员卡、支付后升级、徽章 | 用 seed 会员账号下满 8000 / 80000 / 800000 元三档，等级与折扣逐级正确切换；历史订单金额不变 |
| **P7** 收尾 | `tsc --noEmit` + `next build`、关键路径手测清单、README 启动说明 | 构建零错误、零 hydration 警告 |

---

## 10. 会员验收用例（P6 必须逐条通过）

| # | 场景 | 期望 |
|---|---|---|
| 1 | 新用户下单 ¥7,999 | 普通会员，无优惠，`totalSpent=7999` |
| 2 | 再下 ¥1 并支付 | 累计 ¥8,000 → 升心悦 1 级，**本单**是否折扣取决于付款时点（本设计：本单按支付前等级计，无优惠）；下一单起 9.8 折 |
| 3 | 心悦 1 级下 ¥1,000 单 | `discount=20`，`total=980` |
| 4 | 累计到 ¥80,000 | 升心悦 2 级，下一单 9.5 折 |
| 5 | 心悦 2 级下 ¥1,000 单 | `discount=50`，`total=950` |
| 6 | 累计到 ¥800,000 | 升心悦 3 级，下一单 9 折 |
| 7 | 心悦 3 级下 ¥1,000 单 | `discount=100`，`total=900` |
| 8 | 同一订单重复点支付 | 只累加一次，等级不变 |
| 9 | 并发下单库存仅剩 1 件 | 一单成功一单失败，库存不为负 |
| 10 | 取消未支付订单 | 库存回补，累计消费不变 |
| 11 | 历史订单查看 | 展示下单时的等级与折扣快照，不随当前等级变化 |

---

## 11. 已采用的默认假设（如需改动请指出）

| 项 | 采用值 | 备选 |
|---|---|---|
| 项目路径 | 仓库根目录 | — |
| 未登录加购 | **不允许**，点击加购跳登录 | 允许游客加购 + localStorage 合并 |
| 商品图片 | 填 URL + 内置占位图，不做上传 | 本地 `public/uploads` 上传（Vercel 不可用） |
| 部署目标 | **仅本地运行**（SQLite） | 上 Vercel 需换 Postgres / Turso |
| 升级口径 | 支付成功后累加实付金额 | 下单即累加（防刷漏洞） |
| 折扣取整 | `Math.round(subtotal × rateBp / 10000)` | 向下取整 |
| 会员降级 | 不降级（累计只增） | 按自然年清零重算 |

---

## 12. 主要风险与对策

| 风险 | 对策 |
|---|---|
| Prisma 5 在 Node 22 上 engine 报错 | 回退 Prisma 6（schema 不变） |
| SQLite 并发写 `SQLITE_BUSY` | 事务内短路径、失败重试 1 次；演示场景可接受 |
| Next 16 缓存语义变化导致后台改完前台不刷新 | 写操作后显式 `revalidatePath('/products')` 等，不依赖隐式缓存 |
| 折扣率规则改动引发资损 | 规则写死在 `lib/member.ts`，改动需走代码评审 |
| 大型促销改动取消订单回滚逻辑 | 当前无「已支付退款」，扩展时按 5.5 补降级逻辑并加测试 |
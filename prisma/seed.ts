import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // 按外键依赖反序清空，保证全新可复现
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();

  const adminPass = await bcrypt.hash('admin1234', 10);
  const memberPass = await bcrypt.hash('member1234', 10);

  await prisma.user.upsert({
    where: { email: 'admin@minmall.dev' },
    update: {},
    create: {
      email: 'admin@minmall.dev',
      passwordHash: adminPass,
      name: '平台管理员',
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'member@minmall.dev' },
    update: {},
    create: {
      email: 'member@minmall.dev',
      passwordHash: memberPass,
      name: '测试会员',
      role: 'USER',
      memberLevel: 0,
      totalSpentCents: 0,
    },
  });

  const categories = [
    { name: '数码配件', slug: 'digital', description: '耳机、键盘、充电器等数码周边' },
    { name: '居家生活', slug: 'home', description: '提升日常幸福感的小物' },
    { name: '户外出行', slug: 'outdoor', description: '通勤与短途出行装备' },
  ];

  const catRecords: Record<string, string> = {};
  for (const c of categories) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    catRecords[c.slug] = row.id;
  }

  const products = [
    // 数码配件（4）
    { name: '降噪蓝牙耳机', slug: 'bt-earphone', priceCents: 49900, stock: 30, category: 'digital', desc: '主动降噪，40 小时续航，通勤与办公两相宜。', img: '/products/bt-earphone.svg' },
    { name: '机械键盘 87 键', slug: 'mech-keyboard', priceCents: 35900, stock: 20, category: 'digital', desc: '87 键紧凑布局，热插拔轴体，手感清脆利落。', img: '/products/mech-keyboard.svg' },
    { name: '65W 氮化镓充电器', slug: 'gan-charger', priceCents: 12900, stock: 50, category: 'digital', desc: '小体积大功率，兼容手机、平板与笔记本快充。', img: '/products/gan-charger.svg' },
    { name: 'USB-C 数据线 1.5m', slug: 'usbc-cable', priceCents: 3900, stock: 100, category: 'digital', desc: '尼龙编织线身，支持 100W 快充与高速传输。', img: '/products/usbc-cable.svg' },
    // 居家生活（4）
    { name: '香薰蜡烛', slug: 'scented-candle', priceCents: 6900, stock: 40, category: 'home', desc: '天然大豆蜡，柔和香气，点亮居家氛围。', img: '/products/scented-candle.svg' },
    { name: '记忆棉枕', slug: 'memory-pillow', priceCents: 15900, stock: 25, category: 'home', desc: '慢回弹记忆棉，贴合颈椎曲线，安睡整晚。', img: '/products/memory-pillow.svg' },
    { name: '北欧风马克杯', slug: 'nordic-mug', priceCents: 4900, stock: 60, category: 'home', desc: '简约釉面马克杯，握感温润，办公桌常备。', img: '/products/nordic-mug.svg' },
    { name: '桌面收纳盒', slug: 'desk-organizer', priceCents: 8900, stock: 35, category: 'home', desc: '分区收纳，告别杂乱，让桌面清爽有序。', img: '/products/desk-organizer.svg' },
    // 户外出行（4）
    { name: '折叠晴雨伞', slug: 'fold-umbrella', priceCents: 5900, stock: 45, category: 'outdoor', desc: '晴雨两用，一键开合，轻巧便携随行。', img: '/products/fold-umbrella.svg' },
    { name: '保温水壶 500ml', slug: 'bottle-500', priceCents: 9900, stock: 30, category: 'outdoor', desc: '316 不锈钢内胆，长效保温，出行补水必备。', img: '/products/bottle-500.svg' },
    { name: '运动双肩包', slug: 'sport-backpack', priceCents: 23900, stock: 15, category: 'outdoor', desc: '轻量防泼水，大容量分区，通勤运动两用。', img: '/products/sport-backpack.svg' },
    { name: '骑行手套', slug: 'cycling-glove', priceCents: 4500, stock: 40, category: 'outdoor', desc: '透气缓震，掌心防滑，骑行更舒适安全。', img: '/products/cycling-glove.svg' },
  ];

  for (const p of products) {
    const data = {
      name: p.name,
      description: p.desc,
      priceCents: p.priceCents,
      stock: p.stock,
      imageUrl: p.img,
      status: 'ACTIVE',
      categoryId: catRecords[p.category],
    };
    // update 与 create 同源，重跑 seed 时图片等字段会同步刷新，不会残留旧值
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: data,
      create: { ...data, slug: p.slug },
    });
  }

  console.log('seed done: users=2, categories=3, products=12');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
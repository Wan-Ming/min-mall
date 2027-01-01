// 商品图片可信域名白名单：单一事实源。
// 该白名单同时被两处引用，务必保持同步（历史上曾因两处不一致导致破图与安全回归）：
//   1. next.config.ts 的 images.remotePatterns —— 决定 next/image 服务端优化器允许代理哪些域名；
//   2. src/lib/validators/admin/product.ts 的 imageUrl 校验 —— 决定后台可录入哪些图片地址。
//
// 为什么只允许 https 且白名单化：
//   next/image 会把远程图片交给服务端 `/_next/image` 端点去拉取并优化。若 remotePatterns 放开为
//   任意域名（hostname: "**"），任何访客都能借该端点让服务器去请求内网 / 云元数据地址，形成 SSRF。
//   因此这里只允许少数可信的 https 图片 CDN，从源头掐断 SSRF 面。
export const ALLOWED_IMAGE_HOSTS = ["images.unsplash.com"] as const;

export function isAllowedImageUrl(value: string): boolean {
  // 站内相对路径（如 /products/x.svg）由本站静态资源直接提供，不经过服务端图片代理，天然无 SSRF 风险。
  // 显式排除 "//host" 形式：浏览器会把它当作协议相对的外部地址，等同于外链。
  if (value.startsWith("/") && !value.startsWith("//")) return true;

  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (ALLOWED_IMAGE_HOSTS as readonly string[]).includes(url.hostname)
    );
  } catch {
    return false;
  }
}
import type { NextConfig } from "next";
import { ALLOWED_IMAGE_HOSTS } from "./src/lib/image-hosts";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // 只允许白名单内的可信图片域名走服务端优化器，避免放开任意域名后 `/_next/image` 被当作 SSRF 跳板。
    // 白名单单一事实源见 src/lib/image-hosts.ts，与后台 imageUrl 校验保持一致。
    remotePatterns: ALLOWED_IMAGE_HOSTS.map((hostname) => ({
      protocol: "https" as const,
      hostname,
    })),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // 全站统一注入安全响应头，覆盖所有路由（source: "/(.*)"）。
  // 这些头由 Next 服务端在响应阶段附加，因此对 RSC 渲染页、Server Action 响应同样生效。
  async headers() {
    // 生产环境收紧 CSP：去掉 script-src 的 'unsafe-eval'（Turbopack/dev 的 HMR 需要 eval，生产构建不需要）。
    // 'unsafe-inline' 仍保留：Next.js App Router 依赖内联 <script>self.__next_f.push(...)</script> 流式下发
    // RSC 载荷，移除会破坏 hydration；彻底去掉需引入 middleware nonce（下一步硬化项）。
    const isProd = process.env.NODE_ENV === "production";
    const scriptSrc = isProd
      ? "'self' 'unsafe-inline'"
      : "'self' 'unsafe-inline' 'unsafe-eval'";

    return [
      {
        source: "/(.*)",
        headers: [
          // 禁止浏览器按内容嗅探 MIME 类型，防止把声明为 text/plain 的文件当作脚本执行
          { key: "X-Content-Type-Options", value: "nosniff" },
          // 禁止本站被任何页面嵌套进 iframe，防点击劫持（与下方 CSP 的 frame-ancestors 双保险）
          { key: "X-Frame-Options", value: "DENY" },
          // 跨站跳转时只发送来源域名，不泄露完整 URL 路径（可能含订单号等敏感信息）
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // 关闭摄像头 / 麦克风 / 定位等浏览器能力，本项目无需这些权限
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // HSTS：强制浏览器走 HTTPS，防 SSL 降级劫持。仅在 HTTPS 响应中被浏览器采信，
          // 本地 http 开发时无害；正式部署到 HTTPS 域名后自动生效。
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          {
            key: "Content-Security-Policy",
            // default-src 'self'：未显式声明的资源类型一律只允许同源
            // script-src：生产去掉 unsafe-eval；unsafe-inline 为 RSC 内联脚本所需
            // style-src：允许 Tailwind 运行时样式与内联样式
            // img-src：data:/blob: 供本地占位图与图片预览使用
            // connect-src 'self'：限制 fetch/XHR 只能打同源接口，阻断外传数据
            // frame-ancestors 'none'：等价于 X-Frame-Options: DENY 的 CSP 版声明
            value: [
              "default-src 'self'",
              `script-src ${scriptSrc}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "font-src 'self' data:",
              "connect-src 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
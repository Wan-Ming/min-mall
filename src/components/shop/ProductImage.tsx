import Image from "next/image";

type Props = {
  src: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  emojiClassName?: string;
};

// 商品图统一出口：有图用 next/image 铺满裁剪，无图回退到 🛍️ 占位，避免各页面重复逻辑
export default function ProductImage({
  src,
  alt,
  className = "",
  sizes = "100vw",
  emojiClassName = "text-4xl",
}: Props) {
  if (!src) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-zinc-100 text-zinc-300 ${emojiClassName} ${className}`}
      >
        🛍️
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-zinc-100 ${className}`}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover"
        // 站内静态 SVG 走 unoptimized，直接由浏览器加载，不触发优化器对 SVG 的 dangerouslyAllowSVG 限制
        unoptimized={src.startsWith("/")}
      />
    </div>
  );
}
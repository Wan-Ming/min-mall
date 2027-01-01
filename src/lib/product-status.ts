// 商品状态文案与配色的唯一事实源（后台与前台共用）
export const PRODUCT_STATUS_LABELS: Record<string, string> = {
  ACTIVE: "已上架",
  DRAFT: "草稿",
  ARCHIVED: "已下架",
};

export const PRODUCT_STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
  ARCHIVED: "bg-zinc-100 text-zinc-400 border-zinc-200",
};

export function productStatusLabel(status: string): string {
  return PRODUCT_STATUS_LABELS[status] ?? status;
}

export function productStatusStyle(status: string): string {
  return PRODUCT_STATUS_STYLES[status] ?? "bg-zinc-100 text-zinc-600 border-zinc-200";
}
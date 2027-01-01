export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  return `${sign}${yuan}.${String(fen).padStart(2, "0")}`;
}

// 折扣用基点整数：10000 = 无折扣，9800 = 9.8 折
// 用 round 而非 floor，避免商家永远多收一分
export function computePayableCents(subtotalCents: number, rateBp: number): number {
  return Math.round((subtotalCents * rateBp) / 10000);
}

export function computeDiscountCents(subtotalCents: number, rateBp: number): number {
  return subtotalCents - computePayableCents(subtotalCents, rateBp);
}
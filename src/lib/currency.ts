export interface CurrencyConfig {
  code: string;
  symbol: string;
  position: "BEFORE" | "AFTER";
  decimals: number;
}

export const DEFAULT_CURRENCY: CurrencyConfig = {
  code: "BDT",
  symbol: "৳",
  position: "BEFORE",
  decimals: 0,
};

export function formatCurrency(
  amount: number | string | null | undefined,
  config: CurrencyConfig = DEFAULT_CURRENCY
): string {
  const numeric = typeof amount === "string" ? parseFloat(amount) : Number(amount ?? 0);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  const formatted = safe.toLocaleString("en-US", {
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  });

  if (config.position === "AFTER") {
    return `${formatted}${config.symbol}`;
  }
  return `${config.symbol}${formatted}`;
}

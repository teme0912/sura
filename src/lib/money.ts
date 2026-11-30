export const SUPPORTED_CURRENCIES = ["ETB", "USD", "EUR"] as const;
export type StoreCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export function parseStoreCurrency(value: string | undefined): StoreCurrency {
  return SUPPORTED_CURRENCIES.includes(value as StoreCurrency) ? value as StoreCurrency : "ETB";
}

export function formatMoney(amount: number, currency: StoreCurrency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

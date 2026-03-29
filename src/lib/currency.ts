import { EXCHANGE_RATES } from "@/lib/constants";

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
) {
  if (fromCurrency === toCurrency) {
    return amount;
  }

  const fromRate = EXCHANGE_RATES[fromCurrency];
  const toRate = EXCHANGE_RATES[toCurrency];

  if (!fromRate || !toRate) {
    return amount;
  }

  const amountInUsd = amount / fromRate;
  return Number((amountInUsd * toRate).toFixed(2));
}


export const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  India: "INR",
  "United States": "USD",
  Germany: "EUR",
  France: "EUR",
  "United Kingdom": "GBP",
  Singapore: "SGD",
  Australia: "AUD",
  Canada: "CAD",
  Japan: "JPY",
  "United Arab Emirates": "AED",
};

export const EXCHANGE_RATES: Record<string, number> = {
  USD: 1,
  INR: 83.2,
  EUR: 0.92,
  GBP: 0.79,
  SGD: 1.35,
  AUD: 1.49,
  CAD: 1.37,
  JPY: 151.2,
  AED: 3.67,
};

export const EXPENSE_CATEGORIES = [
  "Travel",
  "Meals",
  "Accommodation",
  "Office Supplies",
  "Client Entertainment",
  "Training",
  "Internet",
  "Miscellaneous",
];

export const DEFAULT_SESSION_SECRET =
  "local-dev-secret-change-this-before-production";


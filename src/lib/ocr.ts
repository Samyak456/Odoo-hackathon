type ParsedReceipt = {
  title: string;
  merchantName: string;
  amount: string;
  date: string;
  description: string;
  category: string;
};

function pickAmount(text: string) {
  const amountMatches = text.match(/(?:total|amount|grand total)[^\d]*([\d,]+\.\d{2})/i);
  if (amountMatches?.[1]) {
    return amountMatches[1].replace(/,/g, "");
  }

  const fallbackMatches = text.match(/([\d,]+\.\d{2})/g);
  if (!fallbackMatches?.length) {
    return "";
  }

  return fallbackMatches
    .map((value) => value.replace(/,/g, ""))
    .sort((first, second) => Number(second) - Number(first))[0];
}

function pickDate(text: string) {
  const dateMatch = text.match(
    /(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})/,
  );
  if (!dateMatch?.[1]) {
    return "";
  }

  const parts = dateMatch[1].split(/[/-]/);
  if (parts[0].length === 4) {
    return `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
  }

  const year = parts[2].length === 2 ? `20${parts[2]}` : parts[2];
  return `${year}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
}

function pickMerchant(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines[0] ?? "Scanned receipt";
}

export function parseReceiptText(rawText: string): ParsedReceipt {
  const text = rawText.replace(/\s+/g, " ").trim();
  const merchantName = pickMerchant(rawText);
  const amount = pickAmount(text);
  const date = pickDate(text);
  const description = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 5)
    .join(" | ");

  const lowerText = text.toLowerCase();
  const category = lowerText.includes("hotel")
    ? "Accommodation"
    : lowerText.includes("flight") || lowerText.includes("taxi")
      ? "Travel"
      : lowerText.includes("cafe") ||
          lowerText.includes("restaurant") ||
          lowerText.includes("meal")
        ? "Meals"
        : "Miscellaneous";

  return {
    title: merchantName,
    merchantName,
    amount,
    date,
    description,
    category,
  };
}


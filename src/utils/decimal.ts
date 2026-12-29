const MAX_DECIMALS = 2; // the database columns are DECIMAL(10, 2)

// Turns whatever was typed or pasted into a plain "1234.50" string, so nobody
// has to know which separator is right. Returns null when the edit should be
// ignored (a second separator).
export const sanitizeDecimal = (raw: string): string | null => {
  let text = raw.replace(/[^\d.,]/g, "");

  // Pasted amounts with thousands separators: "1.234,50" or "1,234.50".
  if (/^\d{1,3}([.,])(\d{3}\1)*\d{3}(?!\1)[.,]\d{1,2}$/.test(text)) {
    const decimalAt = Math.max(text.lastIndexOf("."), text.lastIndexOf(","));
    text = `${text.slice(0, decimalAt).replace(/[.,]/g, "")}.${text.slice(decimalAt + 1)}`;
  }

  const [whole, ...rest] = text.replace(/,/g, ".").split(".");
  if (rest.length === 0) return whole;
  if (rest.length > 1) return null;
  return `${whole || "0"}.${rest[0].slice(0, MAX_DECIMALS)}`;
};

// Odometer readings are whole numbers, so "125.400" can only mean 125400.
export const sanitizeInteger = (raw: string): string =>
  raw.replace(/[.,]\d{1,2}\s*$/, "").replace(/\D/g, "");

// Saved values arrive as "45.50" / "125400.00"; show them the local way.
export const toDisplay = (value: string, integer: boolean): string =>
  integer ? value.split(".")[0] : value.replace(".", ",");

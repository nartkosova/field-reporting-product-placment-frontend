import { describe, expect, it } from "vitest";
import { sanitizeDecimal, sanitizeInteger, toDisplay } from "./decimal";

describe("sanitizeDecimal", () => {
  it.each([
    ["45,50", "45.50"],
    ["45.50", "45.50"],
    ["45,", "45."],
    [",5", "0.5"],
    ["", ""],
    ["45,50 €", "45.50"],
    ["45a", "45"],
    ["-5", "5"],
    ["45,509", "45.50"],
    ["1.234,50", "1234.50"],
    ["1,234.50", "1234.50"],
    ["1.234.567,50", "1234567.50"],
  ])("turns %j into %j", (raw, expected) => {
    expect(sanitizeDecimal(raw)).toBe(expected);
  });

  it.each(["45,5,", "45,.", "45,5."])("ignores a second separator in %j", (raw) => {
    expect(sanitizeDecimal(raw)).toBeNull();
  });
});

describe("sanitizeInteger", () => {
  it.each([
    ["125400", "125400"],
    ["125.400", "125400"],
    ["125,400", "125400"],
    ["125.", "125"],
    ["125400.00", "125400"],
    ["125 400 km", "125400"],
  ])("turns %j into %j", (raw, expected) => {
    expect(sanitizeInteger(raw)).toBe(expected);
  });
});

describe("toDisplay", () => {
  it("shows a comma for amounts and no decimals for kilometres", () => {
    expect(toDisplay("45.50", false)).toBe("45,50");
    expect(toDisplay("125400.00", true)).toBe("125400");
  });
});

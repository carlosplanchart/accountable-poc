import { expect, test } from "vitest";
import { usd, usdFigure, usdShort } from "./money";

test("money is shown in whole dollars with its currency", () => {
  expect(usd(48500)).toBe("$48,500");
  expect(usd(0)).toBe("$0");
  expect(usd(1234567)).toBe("$1,234,567");
  expect(usd(99.49)).toBe("$99");
  expect(usd(99.5)).toBe("$100");
});

test("the short form", () => {
  expect(usdShort(1_200_000)).toBe("$1.2M");
  expect(usdShort(1_250_000)).toBe("$1.25M");
  expect(usdShort(192_500)).toBe("$192.5k");
  expect(usdShort(100_000)).toBe("$100k");
  expect(usdShort(9_350)).toBe("$9.4k");
  expect(usdShort(999)).toBe("$999");
  expect(usdShort(0)).toBe("$0");
  expect(usdShort(999_960)).toBe("$1M"); // not $1000k
});

test("figures are in full until a million", () => {
  expect(usdFigure(849_500)).toBe("$849,500");
  expect(usdFigure(1_200_000)).toBe("$1.2M");
});

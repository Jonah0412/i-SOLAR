import { test } from "node:test";
import assert from "node:assert/strict";
import packages from "../site/content/packages.json";
import { systemPrice } from "../src/savings";

test("package prices match the price list and the calculator", () => {
  for (const p of packages.packages) assert.equal(p.price_from, Math.round(systemPrice(p.kwp)[0] / 100) * 100, p.id);
});

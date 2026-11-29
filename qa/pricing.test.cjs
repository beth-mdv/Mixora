const assert = require("node:assert/strict");
const { test } = require("node:test");
const { calculatePrice } = require("../js/builder.js");

const single = Object.freeze({
  firstLot: "ethiopia-a", blendType: "single-origin", packageSize: "250g",
});
const custom = Object.freeze({
  ...single, secondLot: "brazil", blendType: "custom-blend", ratio: 60,
  roast: "medium", format: "ground-coffee",
});

test("P01 prices all four single-origin lots at 250 g", () => {
  const lots = { "ethiopia-a": 39000, "ethiopia-b": 42000, brazil: 33000, colombia: 36000 };
  for (const [firstLot, total] of Object.entries(lots)) {
    assert.deepEqual(calculatePrice({ ...single, firstLot }), {
      beansCost: total, blendFee: 0, roastFee: 0, formatFee: 0, packageMultiplier: 1, total,
    });
  }
});

test("P02 scales every component and reconciles the three package totals", () => {
  for (const [packageSize, m, total] of [["250g", 1, 42600], ["500g", 2, 85200], ["1000g", 4, 170400]]) {
    const price = calculatePrice({ ...custom, packageSize });
    assert.deepEqual(price, {
      beansCost: 36600 * m, blendFee: 3000 * m, roastFee: 2000 * m,
      formatFee: 1000 * m, packageMultiplier: m, total,
    });
    assert.equal(price.beansCost + price.blendFee + price.roastFee + price.formatFee, total);
  }
});

test("P03 prices the 1% and 99% boundaries and preserves fractional hryvnias", () => {
  assert.equal(calculatePrice({ ...custom, ratio: 1 }).beansCost, 33060);
  assert.equal(calculatePrice({ ...custom, ratio: 99 }).beansCost, 38940);
  assert.equal(calculatePrice({ ...custom, ratio: 61, packageSize: "1000g" }).total, 170640);
});

test("P04 rejects missing, nonnumeric, fractional and out-of-range ratios", () => {
  for (const ratio of [undefined, null, "", "60", "abc", NaN, Infinity, -Infinity, -5, 0, 100, 101, 60.5, Number.MAX_SAFE_INTEGER]) {
    assert.equal(calculatePrice({ ...custom, ratio }), null, String(ratio));
  }
});

test("P05 rejects unknown or missing package/lot IDs and duplicate lots", () => {
  for (const patch of [
    { firstLot: null }, { firstLot: "unknown" }, { firstLot: "constructor" },
    { secondLot: undefined }, { secondLot: "unknown" }, { secondLot: "ethiopia-a" },
    { packageSize: null }, { packageSize: 0 }, { packageSize: -250 },
    { packageSize: "750g" }, { packageSize: "999999g" },
    { roast: "unknown" }, { format: "unknown" }, { blendType: "unknown" },
  ]) {
    assert.equal(calculatePrice({ ...custom, ...patch }), null, JSON.stringify(patch));
  }
  assert.equal(calculatePrice(null), null);
});

test("P06 only charges selected fees and ignores parked ratio/lot on single origin", () => {
  assert.equal(calculatePrice({ ...custom, roast: null, format: null }).total, 39600);
  assert.equal(calculatePrice({ ...custom, blendType: "single-origin", ratio: 0 }).total, 42000);
  assert.equal(calculatePrice({ ...single, roast: "dark", format: "whole-bean" }).total, 42000);
});

test("P07 rejects array option IDs rather than coercing them to strings", () => {
  const invalidIds = [{ firstLot: ["ethiopia-a"] }, { packageSize: ["250g"] }];
  assert.deepEqual(invalidIds.map((patch) => calculatePrice({ ...single, ...patch })), [null, null]);
});

test("P08 rejects a duplicate lot even when its ID arrives as an array", () => {
  assert.equal(calculatePrice({ ...custom, secondLot: ["ethiopia-a"] }), null);
});

import assert from "node:assert/strict";
import test from "node:test";
import { calculateQuote, defaultPiece, defaultSettings } from "../lib/pricing.js";

const simulation = {
  ...defaultPiece,
  ...defaultSettings,
  hours: "5",
  minutes: "0",
  paybackMonths: "10",
  filamentPrice: "85",
};

test("calcula a simulação com diferentes formatos do valor da impressora", () => {
  for (const printerPrice of ["1300", "1.300", "1.300,00", "R$1.300", "R$ 1.300,00", "1300.00"]) {
    const { errors, quote } = calculateQuote({ ...simulation, printerPrice });
    assert.deepEqual(errors, {}, printerPrice);
    assert.equal(quote.filament.toFixed(3), "7.225");
    assert.equal(quote.consumption, 0.6);
    assert.equal(quote.energy, 0.6);
    assert.equal(quote.printer, 8.125);
    assert.equal(quote.cost, 15.95);
    assert.equal(quote.price, 21.27);
  }
});

test("mantém três casas decimais para tarifa de energia e peso", () => {
  const { errors, quote } = calculateQuote({ ...simulation, grams: "1.300", tariff: "1.300" });
  assert.deepEqual(errors, {});
  assert.equal(quote.energy, 0.78);
  assert.equal(quote.filament.toFixed(4), "0.1105");
});

test("valida valores monetários malformados e tempo zero", () => {
  const { errors, quote } = calculateQuote({ ...simulation, printerPrice: "R$", hours: "0" });
  assert.equal(quote, null);
  assert.ok(errors.printerPrice);
  assert.ok(errors.minutes);
});

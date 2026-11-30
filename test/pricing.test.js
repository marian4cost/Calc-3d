import assert from "node:assert/strict";
import test from "node:test";
import { applyProductTemplate, calculateQuote, defaultPiece, defaultSettings, migrateFailureRate, productTemplates, readChannelCosts, resolveSupplyCounts } from "../lib/pricing.js";

const simulation = {
  ...defaultPiece,
  ...defaultSettings,
  hourlyGoal: "0",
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

const tenRealPart = {
  ...defaultPiece,
  ...defaultSettings,
  hourlyGoal: "0",
  grams: "100",
  filamentPrice: "100",
  power: "0",
  printerPrice: "0",
};

test("inclui gastos extras e reserva no custo, e taxas no preço mínimo", () => {
  const { errors, quote } = calculateQuote({
    ...tenRealPart,
    paint: "R$ 2,50",
    hardware: "1",
    packaging: "0,50",
    laborMinutes: "15",
    laborRate: "40",
    failureRate: migrateFailureRate("10"),
    extras: "2",
    fees: "10",
    margin: "40",
  });
  assert.deepEqual(errors, {});
  assert.equal(quote.paint, 2.5);
  assert.equal(quote.hardware, 1);
  assert.equal(quote.packaging, 0.5);
  assert.equal(quote.labor, 10);
  assert.equal(quote.reprints.toFixed(2), "1.00");
  assert.equal(quote.cost.toFixed(2), "27.00");
  assert.equal(quote.breakEven, 30);
  assert.equal(quote.price, 54);
});

test("sinaliza margem e taxas incompatíveis", () => {
  const { errors, quote } = calculateQuote({ ...tenRealPart, margin: "80", fees: "20" });
  assert.equal(quote, null);
  assert.match(errors.margin, /abaixo de 100%/);
  assert.equal(errors.fees, errors.margin);
});

test("rateia o preço do lote e usa peso e tempo totais", () => {
  const { quote } = calculateQuote({ ...tenRealPart, mode: "batch", quantity: "10", extras: "1", margin: "0" });
  assert.equal(quote.filament, 10);
  assert.equal(quote.cost, 20);
  assert.equal(quote.price, 20);
  assert.equal(quote.unitPrice, 2);
  assert.ok(calculateQuote({ ...tenRealPart, mode: "batch", quantity: "0" }).errors.quantity);
});

test("distingue a compra de pacotes do consumo e substitui valores anteriores", () => {
  const input = {
    ...tenRealPart, mode: "batch", quantity: "10", hardware: "50", packaging: "50",
    ringsPrice: "5", ringsSize: "10", ringsUsed: "10",
    bagsPrice: "6", bagsSize: "10", bagsUsed: "1",
    stickersPrice: "2,50", stickersSize: "10", stickersUsed: "1",
  };
  const shared = calculateQuote(input).quote;
  assert.equal(shared.supplyCost, 5.85);
  assert.equal(shared.supplyPurchase, 13.5);
  assert.equal(shared.hardware + shared.packaging, 0);
  const individual = calculateQuote({ ...input, bagsUsed: "10", stickersUsed: "10" }).quote;
  assert.equal(individual.supplyCost, 13.5);
  const overflow = calculateQuote({ ...input, stickersUsed: "11", artworkPrice: "20", artworkRun: "100" }).quote;
  assert.equal(overflow.supplies.find(({ id }) => id === "stickers").purchase, 5);
  assert.equal(overflow.artwork, 2.2);
  assert.equal(overflow.supplyPurchase, 36);
  assert.ok(calculateQuote({ ...input, ringsSize: "0" }).errors.ringsSize);
});

test("calcula o resultado a R$ 89 e exige que o preço sugerido alcance as duas metas", () => {
  const input = { ...tenRealPart, mode: "batch", quantity: "10", intendedPrice: "R$ 89", hours: "2", minutes: "0", fees: "10" };
  const hourly = calculateQuote({ ...input, hourlyGoal: "15" }).quote;
  assert.equal(hourly.breakEven, 11.12);
  assert.equal(hourly.price, 44.45);
  assert.equal(hourly.intendedProfit.toFixed(2), "70.10");
  assert.equal(hourly.intendedHourly.toFixed(2), "35.05");
  assert.equal(hourly.intendedMargin.toFixed(2), "78.76");
  assert.equal(calculateQuote({ ...input, margin: "70", hourlyGoal: "15" }).quote.price, 50);
  assert.equal(calculateQuote({ ...input, intendedPrice: "0" }).quote.intendedMargin, null);
  assert.equal(calculateQuote({ ...input, intendedPrice: "" }).quote.intendedProfit, null);
});

test("cobra o trabalho do pedido uma vez e multiplica só o tempo por unidade", () => {
  const input = { ...tenRealPart, mode: "batch", quantity: "15", orderLaborMinutes: "20", laborRate: "60" };
  assert.equal(calculateQuote({ ...input, laborMinutes: "0" }).quote.labor, 20);
  const named = calculateQuote({ ...input, laborMinutes: "2" }).quote;
  assert.equal(named.labor, 50);
  assert.equal(named.laborMinutes, 50);
  assert.equal(calculateQuote({ ...input, mode: "single", laborMinutes: "2" }).quote.labor, 22);
});

test("inclui falha integral no custo esperado, horas ocupadas e lucro por hora", () => {
  const input = { ...tenRealPart, hours: "2", minutes: "0", failureRate: "10", intendedPrice: "89", hourlyGoal: "15" };
  const { quote } = calculateQuote(input);
  assert.equal(Math.round(quote.machineHours * 60), 133);
  assert.equal(quote.cost.toFixed(2), "11.11");
  assert.equal(quote.intendedHourly.toFixed(2), "35.05");
  assert.equal(quote.price, 44.45);
  assert.ok(calculateQuote({ ...input, failureRate: "100" }).errors.failureRate);
});

test("separa comissão, tarifa fixa, frete e rateio mensal em cada canal", () => {
  const input = {
    ...tenRealPart, intendedPrice: "89", monthlyFixed: "90", monthlyOrders: "30",
    "delivery-shipping": "8", "marketplace-fees": "10", "marketplace-fixedFee": "2",
  };
  const forChannel = (channel) => calculateQuote({ ...input, ...readChannelCosts(input, channel) }).quote;
  assert.equal(forChannel("pickup").breakEven, 13);
  assert.equal(forChannel("delivery").breakEven, 21);
  const marketplace = forChannel("marketplace");
  assert.equal(marketplace.monthlyShare, 3);
  assert.equal(marketplace.breakEven, 16.67);
  assert.equal(marketplace.intendedProfit.toFixed(2), "65.10");
  assert.ok(calculateQuote({ ...input, monthlyOrders: "0" }).errors.monthlyOrders);
});

test("aplica modelos editáveis e acompanha a quantidade dos insumos por unidade", () => {
  const piece = { ...defaultPiece, mode: "batch", quantity: "10" };
  const [keychain, identifier, favor] = productTemplates;
  const keychainSettings = applyProductTemplate(defaultSettings, keychain);
  assert.deepEqual(resolveSupplyCounts(keychainSettings, piece), { ringsUsed: "10", bagsUsed: "1", stickersUsed: "1", linksUsed: "0", sandpaperUsed: "0" });
  assert.equal(calculateQuote({ ...piece, ...keychainSettings, ...resolveSupplyCounts(keychainSettings, piece) }).quote.supplyCost, 5.85);
  assert.equal(resolveSupplyCounts(keychainSettings, { ...piece, quantity: "15" }).ringsUsed, "15");
  assert.equal(resolveSupplyCounts({ ...keychainSettings, ringsUsed: "7" }, piece).ringsUsed, "7");
  assert.equal(applyProductTemplate({ ...keychainSettings, ringsPrice: "22", ringsSize: "50" }, keychain).ringsPrice, "22");
  const identifierSettings = applyProductTemplate(keychainSettings, identifier);
  assert.equal(identifierSettings.fitTestMinutes, "10");
  assert.equal(resolveSupplyCounts(identifierSettings, piece).ringsUsed, "0");
  const favorSettings = applyProductTemplate({ ...identifierSettings, marker: "0,50" }, favor);
  assert.equal(resolveSupplyCounts(favorSettings, piece).bagsUsed, "10");
  assert.equal(calculateQuote({ ...piece, ...favorSettings, ...resolveSupplyCounts(favorSettings, piece) }).quote.marker, 5);
});

test("usa peso líquido e frete do carretel apenas quando o modo está ativo", () => {
  const input = {
    ...tenRealPart, filamentPricing: "spool", filamentPrice: "inválido",
    spoolPrice: "72", spoolShipping: "8", spoolNetGrams: "800",
    grams: "800", failureRate: "10",
  };
  const { quote } = calculateQuote(input);
  assert.equal(quote.filamentPriceKg, 100);
  assert.equal(quote.filament, 80);
  assert.equal(quote.spools, 2);
  assert.equal(quote.filamentPurchase, 160);
  assert.equal(quote.purchaseTotal, 160);
  assert.ok(calculateQuote({ ...input, spoolNetGrams: "" }).errors.spoolNetGrams);
  assert.equal(calculateQuote({ ...tenRealPart, spoolShipping: "inválido" }).quote.filament, 10);
});

test("cobra uma fração de lixa, elo avulso e um rateio de ferramenta por pedido", () => {
  const input = {
    ...tenRealPart, mode: "batch", quantity: "10",
    sandpaperPrice: "24,99", sandpaperSize: "10", sandpaperUsed: "0,5",
    linksPrice: "10", linksSize: "100", linksUsed: "10",
    pliersPrice: "20", pliersOrders: "40", storagePrice: "42", storageOrders: "30",
  };
  const { quote } = calculateQuote(input);
  assert.equal(quote.supplyCost.toFixed(4), "2.2495");
  assert.equal(quote.supplyPurchase.toFixed(2), "34.99");
  assert.equal(quote.tools.find(({ id }) => id === "pliers").share, 0.5);
  assert.equal(quote.cost.toFixed(2), "14.15");
  assert.equal(quote.purchaseTotal.toFixed(2), "96.99");
  assert.ok(calculateQuote({ ...input, pliersOrders: "0" }).errors.pliersOrders);
  assert.ok(calculateQuote({ ...input, linksUsed: "0,5" }).errors.linksUsed);
});

test("reproduz o custo de embalagem e o desembolso do comparativo", () => {
  const input = {
    ...tenRealPart, mode: "batch", quantity: "10", filamentPricing: "spool",
    spoolPrice: "76,60", spoolNetGrams: "1000",
    ringsPrice: "22,47", ringsSize: "100", ringsUsed: "10",
    bagsPrice: "43,98", bagsSize: "50", bagsUsed: "1",
    stickersPrice: "25", stickersSize: "100", stickersUsed: "1",
    pliersPrice: "19,68", pliersOrders: "100",
  };
  const quote = calculateQuote(input).quote;
  assert.equal(quote.supplyCost.toFixed(2), "3.38");
  assert.equal(quote.purchaseTotal.toFixed(2), "187.73");
  assert.equal(calculateQuote({ ...input, bagsUsed: "10", stickersUsed: "10" }).quote.supplyCost.toFixed(2), "13.54");
});

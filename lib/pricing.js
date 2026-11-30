export const defaultPiece = { mode: "single", quantity: "10", grams: "85", hours: "4", minutes: "30", intendedPrice: "" };

export const productTemplates = [
  {
    id: "keychain", label: "Chaveiro personalizado",
    description: "Uma argola por chaveiro e uma bolsa com adesivo por pedido. Para apresentação individual, ajuste bolsas e adesivos para a quantidade do lote.",
    values: { ringsUsed: "per-unit", bagsUsed: "1", stickersUsed: "1", orderLaborMinutes: "15", laborMinutes: "2", fitTestMinutes: "0" },
    examplePrices: { rings: "5", bags: "6", stickers: "2,50" },
  },
  {
    id: "identifier", label: "Identificador de lápis ou caneta",
    description: "Inclui 10 minutos de referência para testar o encaixe. Ajuste o trabalho por unidade quando os nomes forem diferentes.",
    values: { ringsUsed: "0", bagsUsed: "0", stickersUsed: "0", orderLaborMinutes: "10", laborMinutes: "2", fitTestMinutes: "10" },
  },
  {
    id: "favor", label: "Lembrancinha para pintar",
    description: "Uma bolsa por lembrancinha. Preencha o custo da canetinha por unidade quando ela fizer parte do kit.",
    values: { ringsUsed: "0", bagsUsed: "per-unit", stickersUsed: "0", orderLaborMinutes: "10", laborMinutes: "1", fitTestMinutes: "0" },
    examplePrices: { bags: "6" },
  },
];

export const packageSupplies = [
  { id: "rings", label: "Argolas", hint: "Normalmente, uma por chaveiro." },
  { id: "bags", label: "Bolsas de entrega", hint: "Use uma no pedido inteiro ou uma por unidade." },
  { id: "stickers", label: "Adesivos da marca", hint: "Se usar adesivo para lacrar, conte um por bolsa." },
  { id: "links", label: "Elos avulsos", hint: "Preencha se o elo for comprado à parte do kit de argolas." },
  { id: "sandpaper", label: "Lixas", hint: "Informe o equivalente em folhas usadas. Por exemplo, meia folha é 0,5.", fractional: true },
];

export const durablePurchases = [
  { id: "pliers", label: "Alicate de montagem" },
  { id: "caliper", label: "Paquímetro" },
  { id: "rotary", label: "Minirretífica" },
  { id: "storage", label: "Armazenamento de filamento", hint: "Pode incluir sacos reutilizáveis, bomba e acessórios do kit." },
];

const moneyRule = { min: 0, max: 1_000_000, optional: true, currency: true };
const countRule = { min: 0, max: 1_000_000, optional: true, integer: true };

export const salesChannels = [
  { id: "pickup", label: "Retirada" },
  { id: "delivery", label: "Entrega" },
  { id: "marketplace", label: "Marketplace" },
];

export const channelCosts = [
  ["fees", "Comissão e taxas percentuais", "%"],
  ["fixedFee", "Tarifa fixa por pedido", "R$"],
  ["shipping", "Frete pago por você no pedido", "R$"],
];

export function readChannelCosts(settings, channel) {
  return Object.fromEntries(channelCosts.map(([name]) => [name, settings[`${channel}-${name}`]]));
}

export const defaultSettings = {
  filamentPrice: "120",
  filamentPricing: "kg",
  spoolPrice: "0",
  spoolShipping: "0",
  spoolNetGrams: "",
  power: "120",
  tariff: "1,00",
  printerPrice: "2500",
  paybackMonths: "24",
  monthlyHours: "80",
  maintenance: "0",
  failureRate: "0",
  orderLaborMinutes: "0",
  fitTestMinutes: "0",
  laborMinutes: "0",
  laborRate: "0",
  paint: "0",
  marker: "0",
  hardware: "0",
  packaging: "0",
  extras: "0",
  margin: "25",
  hourlyGoal: "15",
  channel: "pickup",
  monthlyFixed: "0",
  monthlyOrders: "0",
  ...Object.fromEntries(salesChannels.flatMap(({ id }) => channelCosts.map(([name]) => [`${id}-${name}`, "0"]))),
  ...Object.fromEntries(packageSupplies.flatMap(({ id }) => [
    [`${id}Price`, "0"],
    [`${id}Size`, "0"],
    [`${id}Used`, "0"],
  ])),
  artworkPrice: "0",
  artworkRun: "0",
  ...Object.fromEntries(durablePurchases.flatMap(({ id }) => [
    [`${id}Price`, "0"],
    [`${id}Orders`, "0"],
  ])),
};

export const fieldRules = {
  quantity: { min: 1, max: 100_000, integer: true },
  grams: { min: 0.001, max: 1_000_000 },
  hours: { min: 0, max: 10_000, integer: true, optional: true },
  minutes: { min: 0, max: 59, integer: true, optional: true },
  filamentPrice: { min: 0, max: 1_000_000, currency: true },
  spoolPrice: moneyRule,
  spoolShipping: moneyRule,
  spoolNetGrams: { min: 1, max: 1_000_000, optional: true },
  power: { min: 0, max: 100_000 },
  tariff: { min: 0, max: 1000 },
  printerPrice: { min: 0, max: 10_000_000, currency: true },
  paybackMonths: { min: 1, max: 600, integer: true },
  monthlyHours: { min: 0.1, max: 744 },
  maintenance: { min: 0, max: 100, optional: true },
  failureRate: { min: 0, max: 99.99, optional: true },
  orderLaborMinutes: { min: 0, max: 60_000, optional: true },
  fitTestMinutes: { min: 0, max: 60_000, optional: true },
  laborMinutes: { min: 0, max: 60_000, optional: true },
  laborRate: { min: 0, max: 100_000, optional: true, currency: true },
  paint: { min: 0, max: 1_000_000, optional: true, currency: true },
  marker: moneyRule,
  hardware: { min: 0, max: 1_000_000, optional: true, currency: true },
  packaging: { min: 0, max: 1_000_000, optional: true, currency: true },
  extras: { min: 0, max: 1_000_000, optional: true, currency: true },
  margin: { min: 0, max: 99.99, optional: true },
  hourlyGoal: moneyRule,
  intendedPrice: moneyRule,
  fees: { min: 0, max: 99.99, optional: true },
  fixedFee: moneyRule,
  shipping: moneyRule,
  monthlyFixed: moneyRule,
  monthlyOrders: countRule,
  ...Object.fromEntries(packageSupplies.flatMap(({ id, fractional }) => [
    [`${id}Price`, moneyRule],
    [`${id}Size`, countRule],
    [`${id}Used`, fractional ? { ...countRule, integer: false } : countRule],
  ])),
  artworkPrice: moneyRule,
  artworkRun: countRule,
  ...Object.fromEntries(durablePurchases.flatMap(({ id }) => [
    [`${id}Price`, moneyRule],
    [`${id}Orders`, countRule],
  ])),
};

const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
const currencyFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatNumber(value) {
  return numberFormat.format(value);
}

export function formatMoney(value) {
  return currencyFormat.format(value);
}

function parseDecimal(raw, currency) {
  const trimmed = raw.trim();
  const value = currency ? trimmed.replace(/^R\$\s*/, "") : trimmed;
  const grouped = currency ? /^\d{1,3}(?:\.\d{3})+(?:,\d+)?$/ : /^\d{1,3}(?:\.\d{3})+,\d+$/;
  if (grouped.test(value)) {
    return Number(value.replaceAll(".", "").replace(",", "."));
  }
  if (/^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value)) {
    return Number(value.replace(",", "."));
  }
  return NaN;
}

export function migrateFailureRate(reserve) {
  const value = typeof reserve === "string" ? parseDecimal(reserve) : NaN;
  return value > 0 && value <= 100 ? Number((100 * value / (100 + value)).toFixed(10)).toString() : "0";
}

export function applyProductTemplate(settings, template) {
  const next = { ...settings, ...template.values };
  for (const [id, price] of Object.entries(template.examplePrices ?? {})) {
    const size = `${id}Size`;
    const packagePrice = `${id}Price`;
    if (["", "0"].includes(next[size]) && ["", "0"].includes(next[packagePrice])) {
      next[size] = "10";
      next[packagePrice] = price;
    }
  }
  return next;
}

export function resolveSupplyCounts(settings, piece) {
  const input = piece.mode === "batch" ? parseDecimal(piece.quantity ?? "") : 1;
  const quantity = Number.isInteger(input) && input >= 1 && input <= fieldRules.quantity.max ? String(input) : "0";
  return Object.fromEntries(packageSupplies.map(({ id }) => {
    const key = `${id}Used`;
    return [key, settings[key] === "per-unit" ? quantity : settings[key]];
  }));
}

function roundUpToCent(value) {
  const cents = value * 100;
  return Math.ceil(cents - Number.EPSILON * cents) / 100;
}

export function calculateQuote(fields) {
  const values = {};
  const errors = {};
  const useSpool = fields.filamentPricing === "spool";

  for (const [key, rule] of Object.entries(fieldRules)) {
    if (key === "quantity" && fields.mode !== "batch") continue;
    if (key === "filamentPrice" && useSpool) continue;
    if (key.startsWith("spool") && !useSpool) continue;
    const raw = fields[key] ?? "";
    if (raw.trim() === "") {
      if (rule.optional) values[key] = 0;
      else errors[key] = "Informe um valor.";
      continue;
    }

    const value = parseDecimal(raw, rule.currency);
    if (!Number.isFinite(value) || (rule.integer && !Number.isInteger(value))) {
      errors[key] = rule.integer ? "Informe um número inteiro." : "Informe um número válido.";
    } else if (value < rule.min || value > rule.max) {
      errors[key] = `Use um valor entre ${formatNumber(rule.min)} e ${formatNumber(rule.max)}.`;
    } else {
      values[key] = value;
    }
  }

  if (!errors.hours && !errors.minutes && values.hours + values.minutes === 0) {
    errors.minutes = "Informe um tempo maior que zero.";
  }
  if (!errors.margin && !errors.fees && values.margin + values.fees >= 100) {
    errors.margin = "A soma da margem e das taxas deve ficar abaixo de 100%.";
    errors.fees = errors.margin;
  }
  for (const { id } of packageSupplies) {
    const size = `${id}Size`;
    if (values[`${id}Used`] > 0 && values[size] === 0) errors[size] = "Informe quantas unidades vieram no pacote.";
  }
  if (values.stickersUsed > 0 && values.artworkPrice > 0 && values.artworkRun === 0) {
    errors.artworkRun = "Informe a tiragem usada para ratear a arte.";
  }
  if (values.monthlyFixed > 0 && values.monthlyOrders === 0) {
    errors.monthlyOrders = "Informe quantos pedidos por mês usar no rateio.";
  }
  if (useSpool && values.spoolNetGrams === 0) errors.spoolNetGrams = "Informe o peso líquido do filamento.";
  for (const { id } of durablePurchases) {
    const orders = `${id}Orders`;
    if (values[`${id}Price`] > 0 && values[orders] === 0) errors[orders] = "Informe em quantos pedidos pretende recuperar essa compra.";
  }
  if (Object.keys(errors).length) return { errors, quote: null };

  const quantity = fields.mode === "batch" ? values.quantity : 1;
  const duration = values.hours + values.minutes / 60;
  const successRate = (100 - values.failureRate) / 100;
  const machineHours = duration / successRate;
  const productiveHours = values.paybackMonths * values.monthlyHours;
  const printerHourly = values.printerPrice / productiveHours;
  const spoolTotal = useSpool ? values.spoolPrice + values.spoolShipping : 0;
  const filamentPriceKg = useSpool ? spoolTotal / values.spoolNetGrams * 1000 : values.filamentPrice;
  const filament = values.grams / 1000 * filamentPriceKg;
  const spools = useSpool ? Math.ceil(values.grams / (values.spoolNetGrams * successRate)) : 0;
  const filamentPurchase = spools * spoolTotal;
  const consumption = values.power / 1000 * duration;
  const energy = consumption * values.tariff;
  const printer = printerHourly * duration;
  const maintenance = printer * values.maintenance / 100;
  const printCost = filament + energy + printer + maintenance;
  const reprints = printCost / successRate - printCost;
  const laborMinutes = values.orderLaborMinutes + values.fitTestMinutes + values.laborMinutes * quantity;
  const labor = laborMinutes / 60 * values.laborRate;
  const supplies = packageSupplies.map(({ id, label }) => {
    const used = values[`${id}Used`];
    const size = values[`${id}Size`];
    const packagePrice = values[`${id}Price`];
    const packages = used > 0 ? Math.ceil(used / size) : 0;
    return { id, label, used, packages, purchase: packages * packagePrice, consumed: used > 0 ? used * packagePrice / size : 0 };
  });
  const artwork = values.stickersUsed > 0 && values.artworkPrice > 0
    ? values.artworkPrice / values.artworkRun * values.stickersUsed : 0;
  const artworkPurchase = values.stickersUsed > 0 ? values.artworkPrice : 0;
  const supplyPurchase = supplies.reduce((total, item) => total + item.purchase, artworkPurchase);
  const supplyCost = supplies.reduce((total, item) => total + item.consumed, artwork);
  const tools = durablePurchases
    .filter(({ id }) => values[`${id}Price`] > 0)
    .map(({ id, label }) => ({ id, label, purchase: values[`${id}Price`], share: values[`${id}Price`] / values[`${id}Orders`] }));
  const toolShare = tools.reduce((total, tool) => total + tool.share, 0);
  const toolPurchase = tools.reduce((total, tool) => total + tool.purchase, 0);
  const hardware = values.ringsUsed > 0 ? 0 : values.hardware * quantity;
  const packaging = values.bagsUsed > 0 || values.stickersUsed > 0 ? 0 : values.packaging * quantity;
  const monthlyShare = values.monthlyFixed > 0 ? values.monthlyFixed / values.monthlyOrders : 0;
  const productionCost = printCost + reprints + labor + (values.paint + values.marker + values.extras) * quantity + hardware + packaging + supplyCost + toolShare;
  const cost = productionCost + values.fixedFee + values.shipping + monthlyShare;
  const breakEven = roundUpToCent(cost / ((100 - values.fees) / 100));
  const marginPrice = cost / ((100 - (values.margin + values.fees)) / 100);
  const hourlyPrice = (cost + values.hourlyGoal * machineHours) / ((100 - values.fees) / 100);
  const price = roundUpToCent(Math.max(marginPrice, hourlyPrice));
  const saleFees = price * values.fees / 100;
  const intendedPrice = fields.intendedPrice?.trim() ? values.intendedPrice : null;
  const intendedProfit = intendedPrice === null ? null : intendedPrice * ((100 - values.fees) / 100) - cost;

  return {
    errors,
    quote: {
      filament,
      filamentPriceKg,
      filamentPurchase,
      spools,
      energy,
      consumption,
      printer,
      printerHourly,
      maintenance,
      reprints,
      labor,
      laborMinutes,
      paint: values.paint * quantity,
      marker: values.marker * quantity,
      hardware,
      packaging,
      supplies,
      supplyPurchase,
      supplyCost,
      tools,
      purchaseTotal: filamentPurchase + supplyPurchase + toolPurchase,
      artwork,
      artworkPurchase,
      extras: values.extras * quantity,
      quantity,
      machineHours,
      unitPrice: price / quantity,
      intendedPrice,
      intendedProfit,
      intendedMargin: intendedPrice > 0 ? intendedProfit / intendedPrice * 100 : null,
      intendedHourly: intendedProfit === null ? null : intendedProfit / machineHours,
      cost,
      fixedFee: values.fixedFee,
      shipping: values.shipping,
      monthlyShare,
      breakEven,
      price,
      saleFees,
      profit: price - saleFees - cost,
    },
  };
}

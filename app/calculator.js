"use client";

import { useEffect, useState } from "react";
import {
  applyProductTemplate, calculateQuote, channelCosts, defaultPiece, defaultSettings, durablePurchases, fieldRules, formatMoney,
  formatNumber, migrateFailureRate, packageSupplies, productTemplates, readChannelCosts, resolveSupplyCounts, salesChannels,
} from "../lib/pricing.js";

const storageKey = "calc-3d:settings";

function savedStrings(defaults, saved) {
  return Object.fromEntries(
    Object.keys(defaults)
      .filter((key) => typeof saved[key] === "string" && saved[key].length <= 24)
      .map((key) => [key, saved[key]]),
  );
}

const coreFields = [
  ["filamentPrice", "Preço do filamento", "R$/kg"],
  ["power", "Potência média em impressão", "W"],
  ["tariff", "Tarifa de energia", "R$/kWh"],
  ["printerPrice", "Valor da impressora", "R$"],
  ["paybackMonths", "Prazo para recuperar o valor", "meses"],
  ["monthlyHours", "Horas de produção vendidas", "h/mês"],
];

const laborFields = [
  ["orderLaborMinutes", "Modelagem e trabalho por pedido", "min"],
  ["fitTestMinutes", "Teste de encaixe por pedido", "min"],
  ["laborMinutes", "Montagem e trabalho por unidade", "min/un."],
  ["laborRate", "Valor da hora de trabalho", "R$/h"],
];

const maintenanceFields = [
  ["maintenance", "Reserva total para manutenção", "%"],
  ["failureRate", "Taxa de falha observada", "%"],
];

const finishingFields = [
  ["paint", "Tinta e materiais de acabamento", "R$/peça"],
  ["marker", "Canetinha incluída no kit", "R$/peça"],
  ["extras", "Outros custos por peça", "R$"],
];

const costTabs = [
  ["core", "Custos e margem"],
  ["buy", "Compras e ferramentas"],
  ["sale", "Canais de venda"],
];

const spoolFields = [
  ["spoolPrice", "Preço do carretel", "R$"],
  ["spoolShipping", "Frete de compra por carretel", "R$"],
  ["spoolNetGrams", "Peso líquido de filamento", "g"],
];

function Field({ name, label, unit, values, errors, onChange }) {
  const error = errors[name];

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="input-wrap">
        <input
          id={name}
          type="text"
          inputMode={fieldRules[name].integer ? "numeric" : "decimal"}
          maxLength={24}
          autoComplete="off"
          spellCheck={false}
          value={values[name]}
          aria-invalid={Boolean(error)}
          aria-describedby={`${name}-unit${error ? ` ${name}-error` : ""}`}
          onChange={(event) => onChange(name, event.target.value)}
        />
        <span className="unit" id={`${name}-unit`}>{unit}</span>
      </div>
      {error && <small id={`${name}-error`} className="error">{error}</small>}
    </div>
  );
}

function CostRow({ label, value, note }) {
  return (
    <div className="cost-row">
      <dt>{label}{note && <small>{note}</small>}</dt>
      <dd>{formatMoney(value)}</dd>
    </div>
  );
}

export default function Calculator() {
  const [piece, setPiece] = useState(defaultPiece);
  const [settings, setSettings] = useState(defaultSettings);
  const [activeTab, setActiveTab] = useState("core");
  const [templateId, setTemplateId] = useState("");
  const [appliedTemplate, setAppliedTemplate] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey));
      if (saved && typeof saved === "object") {
        const previousFees = typeof saved.fees === "string" && saved.fees.length <= 24 ? saved.fees : "0";
        setSettings({ ...defaultSettings, failureRate: migrateFailureRate(saved.reprintReserve), "pickup-fees": previousFees, ...savedStrings(defaultSettings, saved) });
        const pieceData = saved.piece && typeof saved.piece === "object" ? savedStrings(defaultPiece, saved.piece) : {};
        setPiece({ ...defaultPiece, ...pieceData, mode: pieceData.mode === "batch" ? "batch" : "single" });
      }
    } catch {
      // The calculator can still run when local storage is unavailable.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ ...settings, piece }));
    } catch {
      // Changes remain available for the current page session.
    }
  }, [ready, settings, piece]);

  const channel = salesChannels.find(({ id }) => id === settings.channel) ?? salesChannels[0];
  const channelValues = readChannelCosts(settings, channel.id);
  const supplyValues = { ...settings, ...resolveSupplyCounts(settings, piece) };
  const inputs = { ...piece, ...supplyValues };
  const { errors, quote } = calculateQuote({ ...inputs, ...channelValues });
  const comparison = salesChannels.map(({ id, label }) => ({
    id,
    label,
    result: id === channel.id ? quote : calculateQuote({ ...inputs, ...readChannelCosts(settings, id) }).quote,
  }));
  const isBatch = piece.mode === "batch";
  const useSpool = settings.filamentPricing === "spool";
  const machineMinutes = quote ? Math.round(quote.machineHours * 60) : 0;
  const updatePiece = (name, value) => setPiece((previous) => ({ ...previous, [name]: value }));
  const updateSettings = (name, value) => setSettings((previous) => ({ ...previous, [name]: value }));
  const template = productTemplates.find(({ id }) => id === templateId);
  const hasExtraErrors = [...laborFields, ...maintenanceFields, ...finishingFields].some(([name]) => errors[name]) ||
    packageSupplies.some(({ id }) => ["Price", "Size", "Used"].some((suffix) => errors[id + suffix])) ||
    Boolean(errors.artworkPrice || errors.artworkRun || errors.hardware || errors.packaging);
  const hasCoreErrors = Boolean(errors.margin || errors.hourlyGoal || coreFields.some(([name]) => errors[name]));
  const hasSaleErrors = Boolean(errors.monthlyFixed || errors.monthlyOrders || channelCosts.some(([name]) => errors[name]));
  const hasPurchaseErrors = spoolFields.some(([name]) => errors[name]) ||
    durablePurchases.some(({ id }) => errors[`${id}Price`] || errors[`${id}Orders`]);
  const tabErrors = { core: hasCoreErrors, buy: hasPurchaseErrors, sale: hasSaleErrors };
  const updateChannelCost = (name, value) => updateSettings(`${channel.id}-${name}`, value);

  function loadTemplate() {
    if (!template) return;
    setSettings((previous) => applyProductTemplate(previous, template));
    setAppliedTemplate(template.label);
  }

  function navigateCostTabs(event) {
    const index = costTabs.findIndex(([id]) => id === activeTab);
    const last = costTabs.length - 1;
    const keys = { ArrowLeft: index === 0 ? last : index - 1, ArrowRight: index === last ? 0 : index + 1, Home: 0, End: last };
    if (!Object.hasOwn(keys, event.key)) return;
    const [nextTab] = costTabs[keys[event.key]];
    event.preventDefault();
    setActiveTab(nextTab);
    event.currentTarget.querySelector(`#cost-tab-${nextTab}`).focus();
  }

  return (
    <>
      <header className="site-header">
        <div className="frame header-inner">
          <div className="brand"><span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>Calc<span className="brand-accent">3D</span></div>
          <a href="#metodo">Como calculamos</a>
        </div>
      </header>

      <main className="frame">
        <section className="intro" aria-labelledby="title">
          <h1 id="title">Quanto cobrar pela<br className="desktop-break" /> sua impressão 3D<span>?</span></h1>
          <p>Estime o gasto de cada peça e incorpore uma parte do valor da impressora ao preço de venda.</p>
        </section>

        <div className="workspace">
          <div className="inputs">
            <section className="panel order-panel" aria-labelledby="piece-title">
              <div className="panel-heading">
                <h2 id="piece-title">Dados do pedido</h2>
                <div className="order-links">
                  <a className="expense-link" href="#gastos-extras">Gastos extras</a>
                  <a href="#configuracao-de-custos">Configuração de custos</a>
                </div>
              </div>
              <div className="field-grid">
                <div className="field">
                  <label htmlFor="quote-mode">Modo do orçamento</label>
                  <div className="select-wrap">
                    <select id="quote-mode" value={piece.mode} onChange={(event) => updatePiece("mode", event.target.value)}>
                      <option value="single">Por peça</option>
                      <option value="batch">Por lote</option>
                    </select>
                  </div>
                </div>
                {isBatch && <Field name="quantity" label="Quantidade do lote" unit="un." values={piece} errors={errors} onChange={updatePiece} />}
              </div>
              <p className="hint">{isBatch ? "Informe o peso e o tempo totais do lote conforme o fatiador." : "Use o peso do fatiador, incluindo suportes e purga."}</p>
              <div className="piece-grid">
                <Field name="grams" label={isBatch ? "Peso total do lote" : "Peso do filamento"} unit="g" values={piece} errors={errors} onChange={updatePiece} />
                <Field name="hours" label={isBatch ? "Horas totais do lote" : "Horas de impressão"} unit="h" values={piece} errors={errors} onChange={updatePiece} />
                <Field name="minutes" label="Minutos" unit="min" values={piece} errors={errors} onChange={updatePiece} />
              </div>
              <div className="field-grid">
                <Field name="intendedPrice" label="Preço que pretendo cobrar" unit={isBatch ? "R$/lote" : "R$/peça"} values={piece} errors={errors} onChange={updatePiece} />
              </div>
              <fieldset className="margin-panel template-panel">
                <legend>Modelo de orçamento</legend>
                <div className="template-controls">
                  <div className="select-wrap">
                    <select aria-label="Modelo de produto" value={templateId} onChange={(event) => {
                      setTemplateId(event.target.value);
                      setAppliedTemplate("");
                    }}>
                      <option value="">Escolha um produto</option>
                      {productTemplates.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </div>
                  <button type="button" className="text-button" disabled={!template} onClick={loadTemplate}>Aplicar modelo</button>
                </div>
                {template && <p className="hint">{template.description} Revise os tempos e valores de exemplo em Gastos extras.</p>}
                <p role="status" className="hint">{appliedTemplate && `Modelo aplicado: ${appliedTemplate}.`}</p>
              </fieldset>
            </section>

            <section className="panel expenses-panel" id="gastos-extras" aria-labelledby="extras-title">
              <div className="panel-heading">
                <h2 id="extras-title">Gastos extras</h2>
                {hasExtraErrors && <span className="error">Revise os campos destacados</span>}
              </div>
              <a className="expense-link" href="#insumos">Ir para bolsas, adesivos e argolas</a>
              <h3 className="section-heading">Mão de obra e modelagem</h3>
              <p className="hint">Conte conversa, arte e aprovação uma vez por pedido. Para cada unidade, conte montagem, embalagem e personalização.</p>
              <div className="field-grid">
                {laborFields.map(([name, label, unit]) => (
                  <Field key={name} name={name} label={label} unit={unit} values={settings} errors={errors} onChange={updateSettings} />
                ))}
              </div>
              <h3 className="section-heading">Manutenção da impressora e falhas</h3>
              <div className="field-grid">
                {maintenanceFields.map(([name, label, unit]) => (
                  <Field key={name} name={name} label={label} unit={unit} values={settings} errors={errors} onChange={updateSettings} />
                ))}
              </div>
              <p className="hint">A taxa de falha considera a perda integral das tentativas que precisam ser refeitas.</p>
              <h3 className="section-heading" id="insumos">Embalagem, argolas e outros insumos</h3>
              <p className="hint">Some ao pacote apenas a parte dele no frete compartilhado. Lance cada insumo uma vez, inclusive lixas e elos.</p>
              {packageSupplies.map(({ id, label, hint, fractional }) => (
                <fieldset className="margin-panel supply-panel" key={id}>
                  <legend>{label}</legend>
                  <p className="hint">{hint}</p>
                  <div className="supply-grid">
                    <Field name={`${id}Price`} label="Valor do pacote com frete" unit="R$" values={settings} errors={errors} onChange={updateSettings} />
                    <Field name={`${id}Size`} label={fractional ? "Folhas no pacote" : "Unidades no pacote"} unit={fractional ? "folhas" : "un."} values={settings} errors={errors} onChange={updateSettings} />
                    <Field name={`${id}Used`} label={fractional ? "Folhas usadas no pedido" : "Unidades usadas no pedido"} unit={fractional ? "folhas" : "un."} values={supplyValues} errors={errors} onChange={updateSettings} />
                  </div>
                  {id === "stickers" && <div className="field-grid">
                    <Field name="artworkPrice" label="Criação da arte dos adesivos" unit="R$" values={settings} errors={errors} onChange={updateSettings} />
                    <Field name="artworkRun" label="Tiragem coberta pela arte" unit="un." values={settings} errors={errors} onChange={updateSettings} />
                  </div>}
                </fieldset>
              ))}
              {(settings.hardware !== "0" || settings.packaging !== "0") && (
                <fieldset className="margin-panel">
                  <legend>Valores salvos anteriormente</legend>
                  <p className="hint">O valor antigo de argolas ou embalagem é substituído quando você informa os insumos correspondentes por pacote.</p>
                  <div className="field-grid">
                    <Field name="hardware" label="Valor anterior de argolas" unit="R$/peça" values={settings} errors={errors} onChange={updateSettings} />
                    <Field name="packaging" label="Valor anterior de embalagem" unit="R$/peça" values={settings} errors={errors} onChange={updateSettings} />
                  </div>
                </fieldset>
              )}
              <h3 className="section-heading">Acabamento e outros custos</h3>
              <div className="field-grid">
                {finishingFields.map(([name, label, unit]) => (
                  <Field key={name} name={name} label={label} unit={unit} values={settings} errors={errors} onChange={updateSettings} />
                ))}
              </div>
            </section>

            <section className="panel" id="configuracao-de-custos" aria-labelledby="settings-title">
              <div className="panel-heading">
                <h2 id="settings-title">Configuração de custos</h2>
                <button type="button" className="text-button" onClick={() => {
                  setSettings(defaultSettings);
                  setPiece(defaultPiece);
                  setTemplateId("");
                  setAppliedTemplate("");
                }}>Restaurar exemplo</button>
              </div>
              <div className="cost-tabs" role="tablist" aria-label="Configuração de custos" onKeyDown={navigateCostTabs}>
                {costTabs.map(([id, label]) => (
                  <button type="button" key={id} id={`cost-tab-${id}`} role="tab" aria-selected={activeTab === id} aria-controls={`cost-panel-${id}`} tabIndex={activeTab === id ? 0 : -1} onClick={() => setActiveTab(id)}>
                    {label}{tabErrors[id] && <small className="error"> · Revisar</small>}
                  </button>
                ))}
              </div>
              <div id="cost-panel-core" role="tabpanel" aria-labelledby="cost-tab-core" hidden={activeTab !== "core"}>
                <p className="hint">Os valores iniciais são ilustrativos. Ajuste-os para sua produção.</p>
                <div className="field-grid">
                  {coreFields.filter(([name]) => !useSpool || name !== "filamentPrice").map(([name, label, unit]) => (
                    <Field key={name} name={name} label={label} unit={unit} values={settings} errors={errors} onChange={updateSettings} />
                  ))}
                </div>
                {useSpool && <p className="hint">O valor do filamento vem dos dados do carretel em Compras e ferramentas.</p>}
                <fieldset className="margin-panel">
                  <legend>Metas de venda</legend>
                  <div className="field-grid">
                    <Field name="margin" label="Margem mínima desejada" unit="%" values={settings} errors={errors} onChange={updateSettings} />
                    <Field name="hourlyGoal" label="Lucro mínimo por hora de máquina" unit="R$/h" values={settings} errors={errors} onChange={updateSettings} />
                  </div>
                  <p className="hint">O preço de referência atende às duas metas ao mesmo tempo.</p>
                </fieldset>
              </div>
              <div id="cost-panel-buy" role="tabpanel" aria-labelledby="cost-tab-buy" hidden={activeTab !== "buy"}>
                <div className="field">
                  <label htmlFor="filament-pricing">Como informar o preço do filamento</label>
                  <div className="select-wrap">
                    <select id="filament-pricing" value={useSpool ? "spool" : "kg"} onChange={(event) => updateSettings("filamentPricing", event.target.value)}>
                      <option value="kg">Preço por quilo</option>
                      <option value="spool">Preço e peso líquido do carretel</option>
                    </select>
                  </div>
                </div>
                {useSpool && <>
                  <div className="field-grid">
                    {spoolFields.map(([name, label, unit]) => (
                      <Field key={name} name={name} label={label} unit={unit} values={settings} errors={errors} onChange={updateSettings} />
                    ))}
                  </div>
                  <p className="hint">Use o peso sem a bobina e o preço do seu meio de pagamento. Rateie o frete compartilhado entre os itens comprados.</p>
                </>}
                <h3 className="section-heading">Ferramentas e armazenamento usados no pedido</h3>
                <p className="hint">Informe o valor pago com frete e em quantos pedidos espera recuperar a compra. Cada orçamento inclui uma parcela. Deixe em zero os itens que não usa no pedido.</p>
                {durablePurchases.map(({ id, label, hint }) => (
                  <fieldset className="margin-panel" key={id}>
                    <legend>{label}</legend>
                    {hint && <p className="hint">{hint}</p>}
                    <div className="field-grid">
                      <Field name={`${id}Price`} label="Valor de compra com frete" unit="R$" values={settings} errors={errors} onChange={updateSettings} />
                      <Field name={`${id}Orders`} label="Pedidos para recuperar a compra" unit="ped." values={settings} errors={errors} onChange={updateSettings} />
                    </div>
                  </fieldset>
                ))}
              </div>
              <div id="cost-panel-sale" role="tabpanel" aria-labelledby="cost-tab-sale" hidden={activeTab !== "sale"}>
                <div className="field">
                  <label htmlFor="sales-channel">Canal do orçamento</label>
                  <div className="select-wrap">
                    <select id="sales-channel" value={channel.id} onChange={(event) => updateSettings("channel", event.target.value)}>
                      {salesChannels.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </div>
                </div>
                <div className="field-grid">
                  {channelCosts.map(([name, label, unit]) => (
                    <Field key={name} name={name} label={label} unit={unit} values={channelValues} errors={errors} onChange={updateChannelCost} />
                  ))}
                </div>
                <fieldset className="margin-panel">
                  <legend>Rateio mensal em todos os canais</legend>
                  <div className="field-grid">
                    <Field name="monthlyFixed" label="Custos mensais, como o DAS" unit="R$/mês" values={settings} errors={errors} onChange={updateSettings} />
                    <Field name="monthlyOrders" label="Pedidos previstos por mês" unit="ped./mês" values={settings} errors={errors} onChange={updateSettings} />
                  </div>
                  <p className="hint">Some os custos fixos aplicáveis e informe o total de pedidos esperado nos três canais.</p>
                </fieldset>
              </div>
            </section>
          </div>

          <section className="panel result" aria-labelledby="result-title">
            <div className="price-area">
              <h2 id="result-title">{isBatch ? "Preço do lote para atingir as metas" : "Preço da peça para atingir as metas"}</h2>
              <p className="channel-current">Canal: {channel.label}</p>
              <output className="price" aria-live="polite">{quote ? formatMoney(quote.price) : "—"}</output>
              {quote && isBatch && <p>Cerca de {formatMoney(quote.unitPrice)} por unidade · {quote.quantity} unidades</p>}
              <p>{quote ? `Custo estimado de ${formatMoney(quote.cost)} ${isBatch ? "por lote" : "por peça"}` : "Revise os campos destacados para calcular o preço."}</p>
              {quote && <p>Máquina ocupada por cerca de {formatNumber(Math.floor(machineMinutes / 60))} h {machineMinutes % 60} min</p>}
              {quote && <p className="price-floor">Ponto de equilíbrio <strong>{formatMoney(quote.breakEven)}</strong></p>}
            </div>
            {quote && quote.intendedPrice !== null && (
              <div className="breakdown intended-result" aria-labelledby="intended-title">
                <h3 id="intended-title">Se cobrar {formatMoney(quote.intendedPrice)}</h3>
                <dl>
                  <CostRow label={quote.intendedProfit < 0 ? "Prejuízo no pedido" : "Lucro do pedido"} value={quote.intendedProfit} />
                  <div className="cost-row"><dt>Margem sobre a venda</dt><dd>{quote.intendedMargin === null ? "—" : `${formatNumber(quote.intendedMargin)}%`}</dd></div>
                  <CostRow label="Lucro por hora de máquina" value={quote.intendedHourly} />
                </dl>
              </div>
            )}
            <div className="breakdown">
              <h3>Detalhamento</h3>
              {quote ? (
                <dl>
                  <CostRow label="Filamento" value={quote.filament} note={useSpool ? `${formatMoney(quote.filamentPriceKg)} por kg com frete` : undefined} />
                  <CostRow label="Energia" value={quote.energy} note={`${formatNumber(quote.consumption)} kWh estimados`} />
                  <CostRow label="Recuperação da impressora" value={quote.printer} note={`${formatMoney(quote.printerHourly)} por hora de impressão`} />
                  {quote.maintenance > 0 && <CostRow label="Reserva para manutenção" value={quote.maintenance} />}
                  {quote.reprints > 0 && <CostRow label="Custo esperado das falhas" value={quote.reprints} />}
                  {quote.laborMinutes > 0 && <CostRow label="Mão de obra" value={quote.labor} note={`${formatNumber(quote.laborMinutes)} min no pedido`} />}
                  {quote.paint > 0 && <CostRow label="Tinta e acabamento" value={quote.paint} />}
                  {quote.marker > 0 && <CostRow label="Canetinhas" value={quote.marker} />}
                  {quote.hardware > 0 && <CostRow label="Argolas e acessórios" value={quote.hardware} />}
                  {quote.packaging > 0 && <CostRow label="Embalagem" value={quote.packaging} />}
                  {quote.supplies.filter(({ used }) => used > 0).map(({ id, label, consumed, purchase, packages }) => (
                    <CostRow key={id} label={label} value={consumed} note={`Compra de ${packages} pacote(s): ${formatMoney(purchase)}`} />
                  ))}
                  {quote.artwork > 0 && <CostRow label="Arte dos adesivos rateada" value={quote.artwork} note={`Criação da arte: ${formatMoney(quote.artworkPurchase)}`} />}
                  {quote.supplies.some(({ used }) => used > 0) && <CostRow label="Insumos consumidos no pedido" value={quote.supplyCost} />}
                  {quote.tools.map(({ id, label, share }) => <CostRow key={id} label={`Rateio de ${label.toLowerCase()}`} value={share} />)}
                  {quote.extras > 0 && <CostRow label="Outros custos" value={quote.extras} />}
                  {quote.fixedFee > 0 && <CostRow label="Tarifa fixa do canal" value={quote.fixedFee} />}
                  {quote.shipping > 0 && <CostRow label="Frete pago por você" value={quote.shipping} />}
                  {quote.monthlyShare > 0 && <CostRow label="Custos mensais rateados" value={quote.monthlyShare} />}
                  {quote.saleFees > 0 && <CostRow label="Taxas sobre a venda" value={quote.saleFees} />}
                  <CostRow label="Lucro do pedido no preço das metas" value={quote.profit} />
                </dl>
              ) : <p className="hint">A composição do preço aparece assim que os dados estiverem válidos.</p>}
            </div>
            {quote && quote.purchaseTotal > 0 && (
              <div className="breakdown purchase-result" aria-labelledby="purchase-title">
                <h3 id="purchase-title">Desembolso se comprar do zero</h3>
                <p className="hint">Valor dos itens informados, sem descontar o estoque e as ferramentas que você já tem.</p>
                <dl>
                  {useSpool && <CostRow label="Carretéis inteiros" value={quote.filamentPurchase} note={`${quote.spools} para cobrir o consumo estimado`} />}
                  {quote.supplyPurchase > 0 && <CostRow label="Pacotes inteiros e arte" value={quote.supplyPurchase} />}
                  {quote.tools.map(({ id, label, purchase }) => <CostRow key={id} label={label} value={purchase} />)}
                  <CostRow label="Total das compras informadas" value={quote.purchaseTotal} />
                </dl>
              </div>
            )}
          </section>
        </div>

        <section className="panel comparison" aria-labelledby="comparison-title">
          <h2 id="comparison-title">Comparar canais de venda</h2>
          <div className="comparison-grid">
            {comparison.map(({ id, label, result }) => (
              <article className="channel-card" key={id}>
                <h3>{label}</h3>
                {result ? <dl>
                  <CostRow label="Ponto de equilíbrio" value={result.breakEven} />
                  <CostRow label="Preço para as metas" value={result.price} />
                  {result.intendedPrice !== null && <CostRow label="Lucro no preço pretendido" value={result.intendedProfit} />}
                </dl> : <p className="hint">Revise os dados e as taxas deste canal.</p>}
              </article>
            ))}
          </div>
        </section>

        <section className="method" id="metodo" aria-labelledby="method-title">
          <h2 id="method-title">Como calculamos</h2>
          <div className="method-grid">
            <div><h3>Filamento</h3><p>Multiplicamos o peso em gramas pelo preço do quilo e dividimos por 1.000.</p></div>
            <div><h3>Energia</h3><p>Multiplicamos a potência média em kW pelo tempo em horas e pela tarifa da sua conta em R$/kWh. Use a potência média durante a impressão, de preferência medida na tomada.</p></div>
            <div><h3>Impressora</h3><p>Dividimos o valor da máquina pelas horas de produção vendidas no prazo de retorno. Multiplicamos esse valor por hora pelo tempo da peça.</p></div>
            <div><h3>Preço de venda</h3><p>O ponto de equilíbrio cobre os custos e as taxas. Para as metas, calculamos o preço necessário para cada uma e usamos o maior, arredondado para cima ao centavo.</p></div>
          </div>
          <p className="hint">Com perda integral, custo de impressão e tempo esperado são divididos pela proporção de tentativas bem-sucedidas. Com 10% de falha, 2 horas previstas viram cerca de 2 h 13 min de máquina ocupada.</p>
          <div className="sources">
            <span>Referências</span>
            <a href="https://blog.prusa3d.com/how-to-calculate-printing-costs_38650/">Prusa Research</a>
            <a href="https://formlabs.com/uk/blog/how-to-calculate-3d-printer-cost/">Formlabs</a>
            <a href="https://www.gov.br/aneel/pt-br/assuntos/tarifas/entenda-a-tarifa/custo-da-energia-que-chega-aos-consumidores">ANEEL</a>
            <a href="https://sebrae.com.br/Sebrae/Portal%20Sebrae/UFs/MS/Anexos/Cartilhas%20Agora%20Sou%20MEI/Como%20elaborar%20-%20Pre%C3%A7o%20de%20vendas.pdf">Sebrae</a>
          </div>
        </section>
      </main>
    </>
  );
}

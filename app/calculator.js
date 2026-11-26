"use client";

import { useEffect, useState } from "react";
import { calculateQuote, defaultPiece, defaultSettings, fieldRules, formatMoney, formatNumber } from "../lib/pricing.js";

const storageKey = "calc-3d:settings";

const coreFields = [
  ["filamentPrice", "Preço do filamento", "R$/kg"],
  ["power", "Potência média em impressão", "W"],
  ["tariff", "Tarifa de energia", "R$/kWh"],
  ["printerPrice", "Valor da impressora", "R$"],
  ["paybackMonths", "Prazo para recuperar o valor", "meses"],
  ["monthlyHours", "Horas de produção vendidas", "h/mês"],
  ["margin", "Margem desejada na venda", "%"],
];

const extraFields = [
  ["maintenance", "Reserva total para manutenção", "%"],
  ["laborMinutes", "Tempo de trabalho manual", "min"],
  ["laborRate", "Valor da hora de trabalho", "R$/h"],
  ["extras", "Outros custos por peça", "R$"],
  ["fees", "Taxas sobre a venda", "%"],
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
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey));
      if (saved && typeof saved === "object") {
        const valid = Object.fromEntries(
          Object.keys(defaultSettings)
            .filter((key) => typeof saved[key] === "string" && saved[key].length <= 24)
            .map((key) => [key, saved[key]]),
        );
        setSettings({ ...defaultSettings, ...valid });
      }
    } catch {
      // The calculator can still run when local storage is unavailable.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      // Changes remain available for the current page session.
    }
  }, [ready, settings]);

  const { errors, quote } = calculateQuote({ ...piece, ...settings });
  const updatePiece = (name, value) => setPiece((previous) => ({ ...previous, [name]: value }));
  const updateSettings = (name, value) => setSettings((previous) => ({ ...previous, [name]: value }));
  const hasExtraErrors = extraFields.some(([name]) => errors[name]);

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
            <section className="panel" aria-labelledby="piece-title">
              <h2 id="piece-title">Dados da peça</h2>
              <p className="hint">Use o peso total do fatiador, incluindo suportes e purga.</p>
              <div className="piece-grid">
                <Field name="grams" label="Peso do filamento" unit="g" values={piece} errors={errors} onChange={updatePiece} />
                <Field name="hours" label="Horas de impressão" unit="h" values={piece} errors={errors} onChange={updatePiece} />
                <Field name="minutes" label="Minutos" unit="min" values={piece} errors={errors} onChange={updatePiece} />
              </div>
            </section>

            <section className="panel" aria-labelledby="settings-title">
              <div className="panel-heading">
                <h2 id="settings-title">Configuração de custos</h2>
                <button type="button" className="text-button" onClick={() => setSettings(defaultSettings)}>Restaurar exemplo</button>
              </div>
              <p className="hint">Os valores iniciais são ilustrativos. Ajuste-os para sua produção.</p>
              <div className="field-grid">
                {coreFields.map(([name, label, unit]) => (
                  <Field key={name} name={name} label={label} unit={unit} values={settings} errors={errors} onChange={updateSettings} />
                ))}
              </div>
              <details className="additional">
                <summary>Custos opcionais {hasExtraErrors && <span className="error">· Corrija os campos abaixo</span>}</summary>
                <p className="hint">Inclua manutenção no prazo de retorno, mão de obra, embalagem e taxas, se aplicável.</p>
                <div className="field-grid">
                  {extraFields.map(([name, label, unit]) => (
                    <Field key={name} name={name} label={label} unit={unit} values={settings} errors={errors} onChange={updateSettings} />
                  ))}
                </div>
              </details>
            </section>
          </div>

          <section className="panel result" aria-labelledby="result-title">
            <div className="price-area">
              <h2 id="result-title">Preço sugerido por peça</h2>
              <output className="price" aria-live="polite">{quote ? formatMoney(quote.price) : "—"}</output>
              <p>{quote ? `Custo estimado de ${formatMoney(quote.cost)} por peça` : "Revise os campos destacados para calcular o preço."}</p>
            </div>
            <div className="breakdown">
              <h3>Detalhamento</h3>
              {quote ? (
                <dl>
                  <CostRow label="Filamento" value={quote.filament} />
                  <CostRow label="Energia" value={quote.energy} note={`${formatNumber(quote.consumption)} kWh estimados`} />
                  <CostRow label="Recuperação da impressora" value={quote.printer} note={`${formatMoney(quote.printerHourly)} por hora de impressão`} />
                  {quote.maintenance > 0 && <CostRow label="Reserva para manutenção" value={quote.maintenance} />}
                  {quote.labor > 0 && <CostRow label="Mão de obra" value={quote.labor} />}
                  {quote.extras > 0 && <CostRow label="Outros custos" value={quote.extras} />}
                  {quote.saleFees > 0 && <CostRow label="Taxas sobre a venda" value={quote.saleFees} />}
                  <CostRow label="Lucro estimado" value={quote.profit} />
                </dl>
              ) : <p className="hint">A composição do preço aparece assim que os dados estiverem válidos.</p>}
            </div>
          </section>
        </div>

        <section className="method" id="metodo" aria-labelledby="method-title">
          <h2 id="method-title">Como calculamos</h2>
          <div className="method-grid">
            <div><h3>Filamento</h3><p>Multiplicamos o peso em gramas pelo preço do quilo e dividimos por 1.000.</p></div>
            <div><h3>Energia</h3><p>Multiplicamos a potência média em kW pelo tempo em horas e pela tarifa da sua conta em R$/kWh. Use a potência média durante a impressão, de preferência medida na tomada.</p></div>
            <div><h3>Impressora</h3><p>Dividimos o valor da máquina pelas horas de produção vendidas no prazo de retorno. Multiplicamos esse valor por hora pelo tempo da peça.</p></div>
            <div><h3>Preço de venda</h3><p>Somamos os custos antes de arredondar os valores exibidos. Dividimos o total por 1 menos a soma da margem e das taxas em fração decimal e arredondamos o preço para cima ao centavo.</p></div>
          </div>
          <div className="sources">
            <span>Referências</span>
            <a href="https://blog.prusa3d.com/3d-printing-price-calculator_38905/">Prusa Research</a>
            <a href="https://www.gov.br/aneel/pt-br/assuntos/tarifas/entenda-a-tarifa/custo-da-energia-que-chega-aos-consumidores">ANEEL</a>
            <a href="https://sebrae.com.br/Sebrae/Portal%20Sebrae/UFs/MS/Anexos/Cartilhas%20Agora%20Sou%20MEI/Como%20elaborar%20-%20Pre%C3%A7o%20de%20vendas.pdf">Sebrae</a>
          </div>
        </section>
      </main>
    </>
  );
}

# Calc 3D

Calculadora em Next.js para estimar custos e sugerir o preço de venda de uma peça impressa em 3D. A tela abre com um exemplo editável. As configurações de custos ficam salvas no navegador.

## Executar

Requer Node.js 20.9 ou superior.

```sh
npm ci
npm run dev
```

Abra [localhost:3000](http://localhost:3000). Para executar a versão de produção, rode `npm run build` e depois `npm start`.

## Orçamentos e modelos

No modo **Por lote**, informe a quantidade e os totais de peso e tempo do fatiador para produzir o pedido inteiro. O preço por unidade é a média do preço do lote. Os modelos de chaveiro, identificador e lembrancinha preenchem referências editáveis de trabalho e uso de insumos. Quando a configuração de compra está vazia, o modelo pode usar os preços ilustrativos de pacotes de 10 unidades. Substitua-os pelos seus valores. Os campos do orçamento ficam salvos no navegador.

## Cálculo

| Componente | Fórmula |
| --- | --- |
| Impressão prevista | filamento + energia + recuperação da impressora + manutenção |
| Custo e horas de impressão esperados | valor previsto ÷ (1 − taxa de falha com perda integral) |
| Trabalho manual | (minutos por pedido + teste de encaixe + quantidade × minutos por unidade) ÷ 60 × valor da hora |
| Insumo de pacote consumido | valor do pacote com frete ÷ tamanho do pacote × unidades usadas |
| Filamento pelo carretel | (preço + frete de compra) ÷ peso líquido × peso consumido |
| Rateio de ferramentas e armazenamento | valor de compra com frete ÷ pedidos previstos para recuperar a compra |
| Desembolso de compra | carretéis e pacotes inteiros necessários + arte + ferramentas e armazenamento informados |
| Arte de adesivos consumida | valor da arte ÷ tiragem × adesivos usados |
| Rateio mensal | despesas mensais ÷ pedidos mensais previstos em todos os canais |
| Custo fixo do pedido | impressão esperada + mão de obra + insumos consumidos + demais gastos + tarifa fixa + frete pago pelo vendedor + rateio mensal |
| Ponto de equilíbrio | custo fixo do pedido ÷ (1 − comissão e taxas percentuais) |
| Preço para as metas | maior entre o preço que atinge a margem e o preço que atinge o lucro por hora, arredondado para cima ao centavo |
| Lucro no preço pretendido | preço informado × (1 − comissão e taxas percentuais) − custo fixo do pedido |

As metas iniciais são 25% de margem sobre a venda e R$ 15 de lucro por hora de máquina ocupada. A taxa de venda, a tarifa fixa e o frete são editáveis para retirada, entrega e marketplace. Use as taxas efetivas do seu canal. Os valores de compra dos pacotes são exibidos para ajudar a planejar o caixa e só a parte consumida entra no custo do pedido.

O filamento é calculado com o peso total incluindo suportes e purga. A energia usa a potência média e a tarifa em R$/kWh. A recuperação da impressora divide o valor da máquina pelo prazo de retorno em meses multiplicado pelas horas vendidas por mês. A manutenção é um percentual desse rateio.

Na aba **Compras e ferramentas**, o modo por carretel usa o peso líquido sem a bobina para calcular o preço por quilo. Distribua o frete compartilhado entre os itens uma única vez. Em **Gastos extras**, informe elos quando forem comprados separadamente e a fração de folha de lixa usada no pedido. Se esses valores já estiverem em outros custos ou se o rateio de ferramentas já estiver nos custos mensais, ajuste os campos para evitar duplicidade.

## Referências

- [Prusa Research — custos de impressão 3D](https://blog.prusa3d.com/how-to-calculate-printing-costs_38650/)
- [Formlabs — custo por peça](https://formlabs.com/uk/blog/how-to-calculate-3d-printer-cost/)
- [ANEEL — composição da conta de energia](https://www.gov.br/aneel/pt-br/assuntos/tarifas/entenda-a-tarifa/custo-da-energia-que-chega-aos-consumidores)
- [Sebrae — formação do preço de venda](https://sebrae.com.br/Sebrae/Portal%20Sebrae/UFs/MS/Anexos/Cartilhas%20Agora%20Sou%20MEI/Como%20elaborar%20-%20Pre%C3%A7o%20de%20vendas.pdf)

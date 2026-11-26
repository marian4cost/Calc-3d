# Calc 3D

Calculadora em Next.js para estimar custos e sugerir o preço de venda de uma peça impressa em 3D. A tela abre com um exemplo editável. As configurações de custos ficam salvas no navegador.

## Executar

Requer Node.js 20.9 ou superior.

```sh
npm ci
npm run dev
```

Abra [localhost:3000](http://localhost:3000). Para executar a versão de produção, rode `npm run build` e depois `npm start`.

## Cálculo por peça

| Componente | Fórmula |
| --- | --- |
| Tempo em horas | horas + minutos ÷ 60 |
| Filamento | peso total em g × preço do kg ÷ 1.000 |
| Consumo elétrico | potência média em W ÷ 1.000 × tempo em horas |
| Energia | consumo em kWh × tarifa em R$/kWh |
| Recuperação da impressora | valor da impressora ÷ (prazo em meses × horas de produção vendidas por mês) × tempo em horas |
| Manutenção | recuperação por peça × percentual de reserva |
| Mão de obra | tempo manual em minutos ÷ 60 × valor da hora |
| Custo total | filamento + energia + recuperação + manutenção + mão de obra + outros custos |
| Preço de venda | custo total ÷ (1 − margem − taxas sobre a venda), arredondado para cima ao centavo |

As porcentagens são convertidas em frações antes de aplicar as fórmulas. Use o peso total do fatiador, incluindo suportes e purga, e a tarifa variável da sua fatura em R$/kWh. Considere a potência média da máquina ao longo de uma impressão. A meta de retorno depende de vender as horas de produção informadas.

No exemplo inicial de 85 g e 4 h 30 min, o filamento custa R$ 10,20, a energia custa R$ 0,54 e a parcela da impressora é R$ 5,86. Com margem de 25% sobre a venda, o preço sugerido é R$ 22,14.

## Referências

- [Prusa Research — custos de impressão 3D](https://blog.prusa3d.com/how-to-calculate-printing-costs_38650/)
- [ANEEL — composição da conta de energia](https://www.gov.br/aneel/pt-br/assuntos/tarifas/entenda-a-tarifa/custo-da-energia-que-chega-aos-consumidores)
- [Sebrae — formação do preço de venda](https://sebrae.com.br/Sebrae/Portal%20Sebrae/UFs/MS/Anexos/Cartilhas%20Agora%20Sou%20MEI/Como%20elaborar%20-%20Pre%C3%A7o%20de%20vendas.pdf)

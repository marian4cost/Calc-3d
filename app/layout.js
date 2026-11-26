import "./globals.css";

export const metadata = {
  title: "Calc 3D — Calculadora de impressão 3D",
  description: "Calcule o custo de filamento, energia e uso da impressora para definir o preço de cada peça impressa em 3D.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.AUTH_URL ?? "https://donodavenda.jezreel.dev"),
  title: "Dono da Venda — gestão para mercadinhos",
  alternates: { canonical: "/" },
  description:
    "Estoque, validade, caixa e equipe para mercadinhos. 14 dias grátis para testar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}

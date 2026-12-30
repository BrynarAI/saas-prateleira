import { Brand } from "@/components/brand";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { demoAccount, isDemo } from "@/lib/demo";

export default async function LandingPage() {
  const session = await auth();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 10% 0%, #d9ecd9 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 90% 20%, #f0e0c4 0%, transparent 50%), linear-gradient(180deg, #f4f7f2 0%, #e8f0e6 100%)",
        }}
      />
      <div className="relative mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <header className="flex items-center justify-between">
          <span className="font-display text-3xl text-brand-dark"><Brand /></span>
          <div className="flex gap-3 text-sm">
            {session ? (
              <Link
                href="/app/dashboard"
                className="rounded-full bg-brand px-4 py-2 text-white"
              >
                Abrir app
              </Link>
            ) : (
              <>
                <Link href="/login" className="rounded-full px-4 py-2 text-brand-dark">
                  Entrar
                </Link>
                <Link
                  href={isDemo ? "/login" : "/register"}
                  className="rounded-full bg-brand px-4 py-2 text-white"
                >
                  {isDemo ? "Ver demonstração" : "Testar 14 dias"}
                </Link>
              </>
            )}
          </div>
        </header>

        <section className="mt-20 max-w-2xl">
          <h1 className="font-display text-5xl leading-tight text-brand-dark sm:text-6xl">
            Sua venda em ordem, do estoque ao caixa.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Controle de validade, caixa com dinheiro, PIX e cartão e um acesso
            para cada funcionário. Feito para mercearias que precisam vender
            e saber o que tem em estoque e o que está para vencer.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={isDemo ? "/login" : "/register"}
              className="rounded-full bg-brand px-6 py-3 text-sm font-medium text-white hover:bg-brand-dark"
            >
              {isDemo ? "Entrar na demonstração" : "Começar grátis"}
            </Link>
            <a
              href="#precos"
              className="rounded-full border border-border bg-card px-6 py-3 text-sm font-medium"
            >
              Ver planos
            </a>
          </div>
          {isDemo && (
            <p className="mt-4 text-sm text-muted">
              Demonstração somente leitura: {demoAccount.email} · senha {demoAccount.password}
            </p>
          )}
        </section>

        <section className="mt-24 grid gap-6 sm:grid-cols-3">
          {[
            ["Lotes & validade", "Cada entrada tem sua validade. O que vence antes sai primeiro e o painel avisa."],
            ["Caixa rápido", "Toque no produto, escolha o pagamento e o estoque baixa na hora."],
            ["Sua equipe", "Dono, gerente e caixa: cada um vê só o que precisa."],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-border bg-card/80 p-5 backdrop-blur">
              <h2 className="font-display text-xl">{t}</h2>
              <p className="mt-2 text-sm text-muted">{d}</p>
            </div>
          ))}
        </section>

        <section id="precos" className="mt-24 pb-24">
          <h2 className="font-display text-3xl text-brand-dark">Planos</h2>
          <p className="mt-2 text-muted">
            14 dias grátis para testar. Cancele quando quiser.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <PlanCard
              name="Essencial"
              price="R$ 97"
              items={["1 loja", "Até 5 usuários", "Produtos, lotes e caixa", "Painel do dia"]}
            />
            <PlanCard
              name="Profissional"
              price="R$ 197"
              highlight
              items={[
                "Até 20 lojas",
                "Até 50 usuários",
                "Tudo do Essencial",
                "Ideal multi-filial",
              ]}
            />
          </div>
          <p className="mt-6 text-sm text-muted">
            Ainda não emite nota fiscal nem se conecta à maquininha.
          </p>
        </section>
      </div>
    </div>
  );
}

function PlanCard({
  name,
  price,
  items,
  highlight,
}: {
  name: string;
  price: string;
  items: string[];
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-6 ${
        highlight
          ? "border-accent bg-card shadow-sm"
          : "border-border bg-card/80"
      }`}
    >
      <h3 className="font-display text-2xl">{name}</h3>
      <p className="mt-2 text-3xl font-semibold">
        {price}
        <span className="text-base font-normal text-muted">/mês</span>
      </p>
      <ul className="mt-4 space-y-2 text-sm text-muted">
        {items.map((i) => (
          <li key={i}>• {i}</li>
        ))}
      </ul>
      <Link
        href={isDemo ? "/login" : "/register"}
        className="mt-6 inline-block rounded-full bg-brand px-5 py-2.5 text-sm text-white"
      >
        {isDemo ? "Ver demonstração" : "Começar teste"}
      </Link>
    </div>
  );
}

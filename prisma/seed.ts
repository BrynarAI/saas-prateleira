import "dotenv/config";
import bcrypt from "bcryptjs";
import { addDays } from "date-fns";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.lot.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.shop.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("demo1234", 10);
  const forceActive = process.env.SEED_FORCE_ACTIVE === "1";

  const user = (name: string, email: string) =>
    prisma.user.create({ data: { name, email, passwordHash } });
  const owner = await user("Marina Alves", "dono@donodavenda.app");
  const manager = await user("Rafael Souza", "gerente@donodavenda.app");
  const cashier = await user("Bia Santos", "caixa@donodavenda.app");

  const org = await prisma.organization.create({
    data: {
      name: "Mercado Esperança",
      slug: "mercado-esperanca",
      trialEndsAt: addDays(new Date(), 14),
      plan: forceActive ? "PROFISSIONAL" : "NONE",
      subscriptionStatus: forceActive ? "ACTIVE" : "TRIALING",
    },
  });

  await prisma.membership.createMany({
    data: [
      { userId: owner.id, organizationId: org.id, role: "OWNER" },
      { userId: manager.id, organizationId: org.id, role: "MANAGER" },
      { userId: cashier.id, organizationId: org.id, role: "CASHIER" },
    ],
  });

  const centro = await prisma.shop.create({
    data: { organizationId: org.id, name: "Loja Centro", slug: "centro" },
  });
  const bairro = await prisma.shop.create({
    data: { organizationId: org.id, name: "Loja do Bairro", slug: "bairro" },
  });

  // nome, imagem, categoria, código, custo, preço, mínimo, estoque, validade em dias
  const catalog: [string, string, string, string, number, number, number, number, number | null][] = [
    ["Arroz 5kg", "arroz", "Mercearia", "ARZ-5", 1800, 2490, 10, 40, 180],
    ["Feijão 1kg", "feijao", "Mercearia", "FEJ-1", 650, 990, 15, 25, 120],
    ["Açúcar 1kg", "acucar", "Mercearia", "ACU-1", 320, 489, 12, 36, 200],
    ["Café 500g", "cafe", "Mercearia", "CAF-500", 1200, 1790, 10, 7, 150],
    ["Macarrão 500g", "macarrao", "Mercearia", "MAC-500", 260, 449, 12, 48, 240],
    ["Farinha de trigo 1kg", "farinha", "Mercearia", "FAR-1", 340, 529, 8, 22, 90],
    ["Óleo de soja 900ml", "oleo", "Mercearia", "OLE-900", 520, 789, 10, 30, 210],
    ["Molho de tomate", "molho", "Enlatados", "MOL-340", 180, 329, 20, 54, 300],
    ["Milho verde", "milho", "Enlatados", "MIL-170", 230, 399, 10, 31, 330],
    ["Sardinha", "sardinha", "Enlatados", "SAR-125", 410, 649, 10, 6, 260],
    ["Leite 1L", "leite", "Laticínios", "LEI-1", 380, 549, 20, 38, 25],
    ["Iogurte 170g", "iogurte", "Laticínios", "IOG-170", 150, 279, 12, 18, 4],
    ["Manteiga 200g", "manteiga", "Laticínios", "MAN-200", 790, 1199, 8, 14, 6],
    ["Refrigerante 2L", "refri", "Bebidas", "REF-2", 560, 899, 12, 44, 120],
    ["Suco de laranja 1L", "suco", "Bebidas", "SUC-1", 480, 799, 8, 16, 45],
    ["Água mineral 1,5L", "agua", "Bebidas", "AGU-15", 140, 299, 24, 60, 365],
    ["Detergente 500ml", "detergente", "Limpeza", "DET-500", 160, 289, 15, 33, null],
    ["Sabão em pó 800g", "sabao", "Limpeza", "SAB-800", 870, 1349, 8, 5, null],
  ];

  type Item = { id: string; price: number; cost: number };
  async function stockShop(shopId: string, rows: typeof catalog, factor: number) {
    const categories = new Map<string, string>();
    for (const name of new Set(rows.map((r) => r[2]))) {
      const c = await prisma.category.create({ data: { shopId, name } });
      categories.set(name, c.id);
    }
    const items: Item[] = [];
    for (const [name, img, cat, sku, cost, price, min, qty, days] of rows) {
      const p = await prisma.product.create({
        data: {
          shopId,
          categoryId: categories.get(cat),
          name,
          sku,
          costCents: cost,
          priceCents: price,
          minStock: min,
          imageUrl: `/products/${img}.svg`,
        },
      });
      await prisma.lot.create({
        data: {
          productId: p.id,
          quantity: Math.max(1, Math.round(qty * factor)),
          costCents: cost,
          expiresAt: days === null ? null : addDays(new Date(), days),
        },
      });
      items.push({ id: p.id, price, cost });
    }
    return items;
  }
  const main_ = await stockShop(centro.id, catalog, 1);

  // um lote já vencido, para o painel mostrar o aviso de retirar da prateleira
  const yogurt = await prisma.product.findFirstOrThrow({ where: { shopId: centro.id, sku: "IOG-170" } });
  await prisma.lot.create({
    data: { productId: yogurt.id, quantity: 5, costCents: yogurt.costCents, expiresAt: addDays(new Date(), -2) },
  });
  await stockShop(bairro.id, catalog.filter((_, i) => i % 2 === 0), 0.6);

  // vendas dos últimos 7 dias, sempre no passado, para o painel e o histórico
  const methods = ["PIX", "CARD", "CASH"] as const;
  const now = Date.now();
  for (let i = 0; i < 42; i++) {
    const minutesAgo = i < 12 ? 7 + i * 19 : 12 * 60 + (i - 12) * 300;
    const lines = [0, 1, 2]
      .slice(0, 1 + (i % 3))
      .map((n) => ({ p: main_[(i * 5 + n * 7) % main_.length], qty: 1 + ((i + n) % 3) }));
    await prisma.sale.create({
      data: {
        shopId: centro.id,
        userId: i % 4 === 0 ? owner.id : cashier.id,
        paymentMethod: methods[(i * 2) % 3],
        totalCents: lines.reduce((t, l) => t + l.p.price * l.qty, 0),
        createdAt: new Date(now - minutesAgo * 60_000),
        items: {
          create: lines.map((l) => ({
            productId: l.p.id,
            qty: l.qty,
            unitPriceCents: l.p.price,
            unitCostCents: l.p.cost,
          })),
        },
      },
    });
  }

  console.log("Seed OK");
  console.log("  dono@donodavenda.app / demo1234 (OWNER)");
  console.log("  gerente@donodavenda.app / demo1234 (MANAGER)");
  console.log("  caixa@donodavenda.app / demo1234 (CASHIER)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });

/** Testes contra um PostgreSQL de verdade: TEST_DATABASE_URL aponta para um banco descartável. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, beforeEach, describe, it } from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { registerSale } from "../src/lib/checkout";
import { expiryCutoff, isExpired, sellableStock } from "../src/lib/expiry";

const url = process.env.TEST_DATABASE_URL;
if (!url || !/_test(\?|$)/.test(url)) throw new Error("Defina TEST_DATABASE_URL apontando para um banco terminado em _test");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const day = (offset: number) => new Date(expiryCutoff().getTime() + offset * 86_400_000);
let shopId: string;
let userId: string;

async function product(name: string, lots: [quantity: number, expiresAt: Date | null, costCents?: number][]) {
  const created = await db.product.create({
    data: { shopId, name, priceCents: 500, lots: { create: lots.map(([quantity, expiresAt, costCents = 100]) => ({ quantity, expiresAt, costCents })) } },
  });
  return created.id;
}
const sell = (...items: [productId: string, qty: number][]) =>
  registerSale(db, { shopId, userId, paymentMethod: "CASH", items: items.map(([productId, qty]) => ({ productId, qty })) });
const lotsOf = (productId: string) => db.lot.findMany({ where: { productId }, orderBy: { expiresAt: "asc" } });
const total = async (productId: string) => (await lotsOf(productId)).reduce((sum, lot) => sum + lot.quantity, 0);

before(async () => {
  await db.organization.deleteMany();
  await db.user.deleteMany();
});
beforeEach(async () => {
  await db.sale.deleteMany();
  await db.organization.deleteMany();
  await db.user.deleteMany();
  const user = await db.user.create({ data: { name: "Teste", email: "teste@example.com", passwordHash: "x" } });
  const org = await db.organization.create({
    data: { name: "Mercado", slug: "mercado", trialEndsAt: day(14), shops: { create: { name: "Centro", slug: "centro" } } },
    include: { shops: true },
  });
  userId = user.id;
  shopId = org.shops[0].id;
});
after(() => db.$disconnect());

describe("venda", () => {
  it("tira primeiro do lote que vence antes e grava o custo médio", async () => {
    const id = await product("Iogurte", [[5, day(20), 300], [2, day(3), 100], [4, null, 900]]);
    const sale = await sell([id, 4]);
    assert.deepEqual((await lotsOf(id)).map((l) => l.quantity), [0, 3, 4]);
    assert.equal(sale.items[0].unitCostCents, 200);
    assert.equal(sale.totalCents, 2000);
  });

  it("não deixa duas vendas simultâneas venderem a mesma unidade", async () => {
    const id = await product("Café", [[10, day(30)]]);
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => sell([id, 3])));
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 3);
    assert.equal(await total(id), 1);
    assert.equal(await db.sale.count(), 3);
  });

  it("não trava quando dois carrinhos têm os mesmos produtos em ordem contrária", async () => {
    const a = await product("Arroz", [[50, null]]);
    const b = await product("Feijão", [[50, null]]);
    const results = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => (i % 2 ? sell([a, 1], [b, 1]) : sell([b, 1], [a, 1]))));
    assert.deepEqual(results.filter((r) => r.status === "rejected"), []);
    assert.equal(await total(a), 40);
    assert.equal(await total(b), 40);
  });

  it("não vende lote vencido", async () => {
    const id = await product("Leite", [[5, day(-1)], [2, day(0)]]);
    await assert.rejects(sell([id, 3]), /vencidas/);
    assert.equal(await total(id), 7);
    await sell([id, 2]);
    assert.deepEqual((await lotsOf(id)).map((l) => l.quantity), [5, 0]);
  });

  it("desfaz a venda inteira quando um item não tem estoque", async () => {
    const a = await product("Açúcar", [[5, null]]);
    const b = await product("Sal", [[1, null]]);
    await assert.rejects(sell([a, 2], [b, 2]), /insuficiente/);
    assert.equal(await total(a), 5);
    assert.equal(await db.sale.count(), 0);
  });
});

describe("validade", () => {
  it("vale até o fim do dia no horário do Brasil", () => {
    const expires = new Date("2026-03-10T00:00:00.000Z");
    assert.equal(isExpired(expires, new Date("2026-03-11T02:30:00.000Z")), false); // 23h30 do dia 10
    assert.equal(isExpired(expires, new Date("2026-03-11T03:30:00.000Z")), true); // 00h30 do dia 11
  });

  it("não conta vencidos no estoque disponível", () => {
    assert.equal(sellableStock([{ quantity: 5, expiresAt: day(-2) }, { quantity: 3, expiresAt: day(2) }, { quantity: 1, expiresAt: null }]), 4);
  });
});

describe("assinatura", () => {
  it("não expõe como server action a função que alterava o plano sem checar quem chama", () => {
    assert.doesNotMatch(readFileSync("src/actions/billing.ts", "utf8"), /applySubscriptionToOrg/);
  });
});

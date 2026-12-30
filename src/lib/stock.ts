import type { Prisma } from "@/generated/prisma/client";
import { isExpired } from "@/lib/expiry";

type Tx = Prisma.TransactionClient;

/**
 * Baixa o estoque começando pelo lote que vence antes (sem validade por último).
 * Lotes vencidos não são vendidos. Retorna o custo médio das unidades retiradas.
 * Precisa rodar dentro de uma transação: os lotes ficam travados até o fim dela.
 */
export async function debitLotsFifo(tx: Tx, productId: string, qty: number): Promise<number> {
  // Trava os lotes do produto: uma venda simultânea espera e lê o saldo já atualizado.
  await tx.$queryRaw`SELECT "id" FROM "Lot" WHERE "productId" = ${productId} ORDER BY "id" FOR UPDATE`;

  const lots = await tx.lot.findMany({
    where: { productId, quantity: { gt: 0 } },
    orderBy: [{ expiresAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
  });

  let remaining = qty;
  let costAcc = 0;

  for (const lot of lots) {
    if (remaining <= 0) break;
    if (isExpired(lot.expiresAt)) continue;
    const take = Math.min(lot.quantity, remaining);
    await tx.lot.update({ where: { id: lot.id }, data: { quantity: { decrement: take } } });
    costAcc += lot.costCents * take;
    remaining -= take;
  }

  if (remaining > 0) {
    const expired = lots.some((lot) => isExpired(lot.expiresAt));
    throw new Error(expired ? "Estoque insuficiente: há unidades vencidas que não podem ser vendidas" : "Estoque insuficiente");
  }

  return qty > 0 ? Math.round(costAcc / qty) : 0;
}

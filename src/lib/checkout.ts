import type { PaymentMethod, PrismaClient } from "@/generated/prisma/client";
import { debitLotsFifo } from "@/lib/stock";

export type CartItem = { productId: string; qty: number };

/** Grava a venda e baixa o estoque numa única transação. O preço vem sempre do banco. */
export function registerSale(
  db: PrismaClient,
  input: { shopId: string; userId: string; paymentMethod: PaymentMethod; items: CartItem[] },
) {
  // Mesma ordem em todas as vendas, para dois carrinhos não travarem um ao outro.
  const items = [...input.items].sort((a, b) => a.productId.localeCompare(b.productId));

  return db.$transaction(async (tx) => {
    let totalCents = 0;
    const lines: { productId: string; qty: number; unitPriceCents: number; unitCostCents: number }[] = [];

    for (const item of items) {
      const product = await tx.product.findFirst({ where: { id: item.productId, shopId: input.shopId } });
      if (!product) throw new Error("Produto não encontrado");

      const unitCostCents = await debitLotsFifo(tx, product.id, item.qty);
      totalCents += product.priceCents * item.qty;
      lines.push({ productId: product.id, qty: item.qty, unitPriceCents: product.priceCents, unitCostCents });
    }

    return tx.sale.create({
      data: {
        shopId: input.shopId,
        userId: input.userId,
        totalCents,
        paymentMethod: input.paymentMethod,
        items: { create: lines },
      },
      include: { items: true },
    });
  });
}

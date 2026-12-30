"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireOrgAccess } from "@/lib/session";
import { resolveActiveShopId } from "@/actions/shops";
import { registerSale } from "@/lib/checkout";

const checkoutSchema = z.object({
  paymentMethod: z.enum(["CASH", "PIX", "CARD"]),
  items: z
    .array(
      z.object({
        productId: z.string(),
        qty: z.number().int().positive(),
      }),
    )
    .min(1),
});

export async function checkoutSaleAction(payload: {
  paymentMethod: "CASH" | "PIX" | "CARD";
  items: { productId: string; qty: number }[];
}) {
  const { session, org } = await requireOrgAccess();
  const shopId = await resolveActiveShopId();
  if (!shopId) throw new Error("Nenhuma loja selecionada");

  const shop = await prisma.shop.findFirst({
    where: { id: shopId, organizationId: org.id },
  });
  if (!shop) throw new Error("Loja inválida");

  const parsed = checkoutSchema.safeParse(payload);
  if (!parsed.success) throw new Error("Carrinho inválido");

  const sale = await registerSale(prisma, {
    shopId,
    userId: session.user.id,
    paymentMethod: parsed.data.paymentMethod,
    items: parsed.data.items,
  });

  revalidatePath("/app/pos");
  revalidatePath("/app/sales");
  revalidatePath("/app/dashboard");
  revalidatePath("/app/lots");
  return { saleId: sale.id, totalCents: sale.totalCents };
}

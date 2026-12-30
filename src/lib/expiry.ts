/** A validade é uma data sem hora, gravada como meia-noite UTC. O produto vale até o fim desse dia, no horário do Brasil. */
export function expiryCutoff(now: Date = new Date()): Date {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(now);
  return new Date(`${today}T00:00:00.000Z`);
}

export function isExpired(expiresAt: Date | null, now?: Date): boolean {
  return expiresAt !== null && expiresAt < expiryCutoff(now);
}

/** Unidades que podem ser vendidas: ignora lotes vencidos. */
export function sellableStock(lots: { quantity: number; expiresAt: Date | null }[], now?: Date): number {
  return lots.reduce((total, lot) => (isExpired(lot.expiresAt, now) ? total : total + lot.quantity), 0);
}

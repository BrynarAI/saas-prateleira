/** Símbolo e nome do produto. */
export function Brand({ size = 32 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={size} height={size} />
      Dono da Venda
    </span>
  );
}

import { LoginForm } from "@/components/auth-forms";
import { AuthLayout } from "@/components/auth-layout";
import { demoAccount, isDemo } from "@/lib/demo";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const sp = await searchParams;
  return (
    <AuthLayout title="Entrar">
      {isDemo && (
        <p className="mb-4 rounded-xl border border-border p-3 text-sm text-muted">
          Demonstração somente leitura. E-mail {demoAccount.email}, senha {demoAccount.password}.
        </p>
      )}
      <LoginForm callbackUrl={sp.callbackUrl} />
    </AuthLayout>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/utils/supabase/server";
import { normalizePublicRole } from "@/utils/roleRoute";

type UpgradeRolePageProps = {
  searchParams: Promise<{
    role?: string;
  }>;
};

export default async function UpgradeRolePage({
  searchParams,
}: UpgradeRolePageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const params = await searchParams;
  const role = normalizePublicRole(params.role) || "tenant";
  const roleLabel = role === "landlord" ? "landlord" : "tenant";

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <Card className="w-full max-w-md rounded-none">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold">
            Upgrade your account
          </CardTitle>
          <p className="text-sm text-gray-500">
            Your account is not registered as a {roleLabel} yet.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 text-center">
          <p className="text-sm text-gray-600">
            This is where the {roleLabel} verification and onboarding flow will
            start once those screens are ready.
          </p>
          <Button
            asChild
            className="h-12 rounded-none bg-[#0D47A1] hover:bg-[#1565C0]"
          >
            <Link href={`/api/auth/upgrade-role?role=${role}`}>
              Continue as {roleLabel}
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-12 rounded-none"
          >
            <Link href="/select-role">Back to role selection</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}

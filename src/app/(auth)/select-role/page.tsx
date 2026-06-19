import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SelectRolePicker from "@/components/auth/SelectRolePicker";
import { createClient } from "@/utils/supabase/server";
import { getSelectableRoles, nextLinkbyRole } from "@/utils/roleRoute";

export default async function SelectRolePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const roles = getSelectableRoles(user.user_metadata, profile);

  if (roles.length <= 1) {
    redirect(nextLinkbyRole(roles[0] || user.user_metadata?.role || "tenant"));
  }

  return (
    <main className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <Card className="w-full max-w-xl rounded-none">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold">
            Select your role
          </CardTitle>
          <p className="text-sm text-gray-500">
            Choose how you want to continue for this session.
          </p>
        </CardHeader>
        <CardContent>
          <SelectRolePicker roles={roles} />
        </CardContent>
      </Card>
    </main>
  );
}

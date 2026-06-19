import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/utils/supabase/server";
import {
  getRegisteredRoles,
  nextLinkbyRole,
  normalizePublicRole,
  type PublicRole,
} from "@/utils/roleRoute";

async function createRoleProfile(
  supabase: ReturnType<typeof createAdminClient>,
  profileId: string,
  role: PublicRole
) {
  if (role === "landlord") {
    return supabase
      .from("landlord_profiles")
      .insert({ profile_id: profileId });
  }

  return supabase.from("tenant_profiles").insert({ profile_id: profileId });
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const requestedRole = normalizePublicRole(searchParams.get("role"));

  if (!requestedRole) {
    return NextResponse.redirect(`${origin}/select-role`);
  }

  const supabase = await createClient();
  const adminSupabase = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    console.error("upgradeRoleProfileError", profileError);
    return NextResponse.redirect(`${origin}/select-role?error=missing_profile`);
  }

  const roles = Array.from(
    new Set([...getRegisteredRoles(user.user_metadata, profile), requestedRole])
  );

  const { error: profileUpdateError } = await adminSupabase
    .from("profiles")
    .update({ roles })
    .eq("id", user.id);

  if (profileUpdateError) {
    console.error("upgradeRoleProfileUpdateError", profileUpdateError);
    return NextResponse.redirect(`${origin}/upgrade-role?role=${requestedRole}&error=profile_update_failed`);
  }

  const { error: roleProfileError } = await createRoleProfile(
    adminSupabase,
    user.id,
    requestedRole
  );

  if (roleProfileError && roleProfileError.code !== "23505") {
    console.error("upgradeRoleProfileCreateError", roleProfileError);
    return NextResponse.redirect(`${origin}/upgrade-role?role=${requestedRole}&error=role_profile_failed`);
  }

  const { error: userUpdateError } = await adminSupabase.auth.admin.updateUserById(
    user.id,
    {
      user_metadata: {
        ...user.user_metadata,
        role: requestedRole,
        roles,
      },
    }
  );

  if (userUpdateError) {
    console.error("upgradeRoleUserUpdateError", userUpdateError);
    return NextResponse.redirect(`${origin}/upgrade-role?role=${requestedRole}&error=user_update_failed`);
  }

  const { error: refreshError } = await supabase.auth.refreshSession();
  if (refreshError) {
    console.error("upgradeRoleRefreshError", refreshError);
  }

  return NextResponse.redirect(`${origin}${nextLinkbyRole(requestedRole)}`);
}

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/utils/supabase/server";
import {
  getRegisteredRoles,
  isAdminRole,
  nextLinkbyRole,
  normalizePublicRole,
} from "@/utils/roleRoute";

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

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const registeredRoles = getRegisteredRoles(user.user_metadata, profile);
  const isAdmin = isAdminRole(user.user_metadata, profile);

  if (!isAdmin && !registeredRoles.includes(requestedRole)) {
    return NextResponse.redirect(`${origin}/upgrade-role?role=${requestedRole}`);
  }

  const roles = Array.from(new Set([...registeredRoles, requestedRole]));

  const { error } = await adminSupabase.auth.admin.updateUserById(user.id, {
    user_metadata: {
      ...user.user_metadata,
      role: requestedRole,
      roles,
    },
  });

  if (error) {
    console.error("switchRoleError", error);
    return NextResponse.redirect(`${origin}/select-role?error=switch_failed`);
  }

  const { error: refreshError } = await supabase.auth.refreshSession();
  if (refreshError) {
    console.error("switchRoleRefreshError", refreshError);
  }

  return NextResponse.redirect(`${origin}${nextLinkbyRole(requestedRole)}`);
}

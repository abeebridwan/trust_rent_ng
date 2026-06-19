export type AppRole = "landlord" | "tenant" | "admin";
export type PublicRole = Exclude<AppRole, "admin">;

export const APP_ROLES: AppRole[] = ["landlord", "tenant", "admin"];
export const PUBLIC_ROLES: PublicRole[] = ["landlord", "tenant"];

export function nextLinkbyRole(role: string){
  let finalRedirect = '/'
  switch (role) {
    case 'landlord':
      finalRedirect = '/landlord/dashboard'
      break
    case 'tenant':
      finalRedirect = '/properties?search=all'
      break
    case 'admin':
      finalRedirect = '/admin/dashboard'
      break
    default:
      finalRedirect = '/properties?search=all'
  }

  return finalRedirect
}

export function normalizeRole(role: unknown): AppRole | null {
  return role === "landlord" || role === "tenant" || role === "admin"
    ? role
    : null;
}

export function normalizePublicRole(role: unknown): PublicRole | null {
  return role === "landlord" || role === "tenant" ? role : null;
}

export function getRegisteredRoles(
  metadata?: Record<string, unknown> | null,
  profile?: Record<string, unknown> | null
): AppRole[] {
  const roleSet = new Set<AppRole>();
  const metadataRoles = metadata?.roles;
  const profileRoles = profile?.roles;

  const addRole = (role: unknown) => {
    const normalizedRole = normalizeRole(role);
    if (normalizedRole) roleSet.add(normalizedRole);
  };

  const addRoles = (roles: unknown) => {
    if (Array.isArray(roles)) {
      roles.forEach(addRole);
      return;
    }

    if (typeof roles === "string") {
      roles.split(",").forEach((role) => addRole(role.trim()));
    }
  };

  addRoles(metadataRoles);
  addRoles(profileRoles);
  addRole(metadata?.role);

  return APP_ROLES.filter((role) => roleSet.has(role));
}

export function isAdminRole(
  metadata?: Record<string, unknown> | null,
  profile?: Record<string, unknown> | null
) {
  return getRegisteredRoles(metadata, profile).includes("admin");
}

export function getSelectableRoles(
  metadata?: Record<string, unknown> | null,
  profile?: Record<string, unknown> | null
): PublicRole[] {
  const roles = getRegisteredRoles(metadata, profile);

  if (roles.includes("admin")) {
    return PUBLIC_ROLES;
  }

  return PUBLIC_ROLES.filter((role) => roles.includes(role));
}

export function getPostLoginUrl(
  metadata?: Record<string, unknown> | null,
  profile?: Record<string, unknown> | null
) {
  const roles = getSelectableRoles(metadata, profile);

  if (roles.length > 1) {
    return "/select-role";
  }

  return nextLinkbyRole(
    roles[0] || normalizePublicRole(metadata?.role) || "tenant"
  );
}

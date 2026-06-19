"use client";

import Image from "next/image";
import LandlordSelected from "@/assets/Icons/Landlord Selected.png";
import LandlordUnselected from "@/assets/Icons/Landlord Unselected.png";
import TenantSelected from "@/assets/Icons/Tenant selected.png";
import TenantUnselected from "@/assets/Icons/Tenant Unselected.png";
import { cn } from "@/lib/utils";
import type { PublicRole } from "@/utils/roleRoute";

type RoleSelectionCardsProps = {
  roles?: PublicRole[];
  selectedRole: PublicRole | null;
  onRoleChange: (role: PublicRole) => void;
};

const roleOptions: {
  role: PublicRole;
  label: string;
  selectedIcon: typeof LandlordSelected;
  unselectedIcon: typeof LandlordUnselected;
}[] = [
  {
    role: "landlord",
    label: "Landlord",
    selectedIcon: LandlordSelected,
    unselectedIcon: LandlordUnselected,
  },
  {
    role: "tenant",
    label: "Tenant",
    selectedIcon: TenantSelected,
    unselectedIcon: TenantUnselected,
  },
];

export default function RoleSelectionCards({
  roles = ["landlord", "tenant"],
  selectedRole,
  onRoleChange,
}: RoleSelectionCardsProps) {
  const allowedRoles = new Set(roles);

  return (
    <div className="flex flex-col sm:flex-row gap-2">
      {roleOptions
        .filter(({ role }) => allowedRoles.has(role))
        .map(({ role, label, selectedIcon, unselectedIcon }) => {
          const isSelected = selectedRole === role;

          return (
            <button
              key={role}
              type="button"
              className={cn(
                "w-full sm:w-[239px] h-[137px] flex flex-col items-center justify-center cursor-pointer",
                isSelected
                  ? "border-2 border-vetarent-blue bg-white"
                  : "bg-[#F3F6FA] opacity-100"
              )}
              onClick={() => onRoleChange(role)}
            >
              <Image
                src={isSelected ? selectedIcon : unselectedIcon}
                alt={label}
                width={66}
                height={66}
              />
              <p className="font-semibold mt-2">{label}</p>
            </button>
          );
        })}
    </div>
  );
}

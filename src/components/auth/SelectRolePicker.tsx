"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import RoleSelectionCards from "@/components/auth/RoleSelectionCards";
import { Button } from "@/components/ui/button";
import type { PublicRole } from "@/utils/roleRoute";

type SelectRolePickerProps = {
  roles: PublicRole[];
};

export default function SelectRolePicker({ roles }: SelectRolePickerProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<PublicRole | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleProceed = () => {
    if (!selectedRole) return;

    startTransition(() => {
      router.push(`/api/auth/switch-role?role=${selectedRole}`);
    });
  };

  return (
    <div className="text-center px-4">
      <RoleSelectionCards
        roles={roles}
        selectedRole={selectedRole}
        onRoleChange={setSelectedRole}
      />
      <Button
        onClick={handleProceed}
        className="mt-4 w-full h-12 bg-[#0D47A1] text-white font-semibold text-sm sm:text-base rounded-none shadow-[inset_4px_8px_8px_rgba(255,255,255,0.25),inset_-4px_-8px_8px_rgba(0,0,0,0.25)] hover:bg-[#1565C0] transition-all duration-200"
        disabled={!selectedRole || isPending}
      >
        {isPending ? "Proceeding..." : "Proceed"}
      </Button>
    </div>
  );
}

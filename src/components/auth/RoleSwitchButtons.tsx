import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { AppRole } from "@/utils/roleRoute";

type RoleSwitchButtonsProps = {
  activeRole?: string | null;
};

const roleOptions: { role: AppRole; label: string }[] = [
  { role: "landlord", label: "For Landlords" },
  { role: "tenant", label: "For Tenants" },
];

export default function RoleSwitchButtons({
  activeRole,
}: RoleSwitchButtonsProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3 mt-4">
      {roleOptions.map(({ role, label }) => {
        const isActive = activeRole === role;

        return (
          <Button
            key={role}
            asChild
            variant={isActive ? "default" : "outline"}
            className="rounded-none"
          >
            <Link href={`/api/auth/switch-role?role=${role}`}>{label}</Link>
          </Button>
        );
      })}
    </div>
  );
}

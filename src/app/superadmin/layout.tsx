import { PanelShell } from "@/components/PanelShell";
import { requireSuperadmin } from "@/lib/auth";

export default async function SuperadminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireSuperadmin();
  return (
    <PanelShell
      title="Tap Tap · Superadmin"
      subtitle={profile.email ?? undefined}
      nav={[
        { href: "/superadmin", label: "Restaurants" },
        { href: "/superadmin/new", label: "Add restaurant" },
      ]}
    >
      {children}
    </PanelShell>
  );
}

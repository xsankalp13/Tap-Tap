import { PanelShell } from "@/components/PanelShell";
import { requireStaff } from "@/lib/auth";
import { brandStyle } from "@/lib/utils";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { restaurant } = await requireStaff();
  return (
    <div style={{ ...brandStyle(restaurant.primary_color), background: "linear-gradient(180deg, var(--brand-soft), var(--brand-tint) 320px)" }} className="min-h-screen">
      <PanelShell
        title={restaurant.name}
        subtitle="Restaurant admin"
        nav={[
          { href: "/admin", label: "Live orders" },
          { href: "/admin/bills", label: "Bills" },
          { href: "/admin/menu", label: "Menu" },
          { href: "/admin/tables", label: "Table QR codes" },
        ]}
      >
        {children}
      </PanelShell>
    </div>
  );
}

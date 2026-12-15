import { PanelShell } from "@/components/PanelShell";
import { requireStaff } from "@/lib/auth";
import { brandStyle } from "@/lib/utils";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { restaurant } = await requireStaff();
  return (
    <div style={brandStyle(restaurant.primary_color)}>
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

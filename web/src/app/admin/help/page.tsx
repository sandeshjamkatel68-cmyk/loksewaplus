import { AdminShell } from "@/components/admin/admin-shell";
import { Card } from "@/components/ui/card";

export default function AdminHelpPage() {
  return (
    <AdminShell title="Help Center">
      <Card className="p-5 text-sm text-muted-foreground">Documentation and support links go here.</Card>
    </AdminShell>
  );
}

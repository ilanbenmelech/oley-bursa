import { getAdminUser } from "@/lib/adminAuth";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // דף ההתחברות בלבד חשוף ללא הזדהות; middleware.ts אוכף זאת גם ברמת הרשת.
  const user = await getAdminUser();

  return (
    <div className="min-h-dvh bg-slate-50">
      {user && <AdminNav adminEmail={user.email ?? ""} />}
      <div className="mx-auto max-w-4xl px-4 py-6">{children}</div>
    </div>
  );
}

export async function generateMetadata() {
  return { title: "ניהול - רישום הגעה" };
}


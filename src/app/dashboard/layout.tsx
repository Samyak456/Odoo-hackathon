import { getCurrentUser, requireSession } from "@/lib/auth";
import { TopNav } from "@/components/top-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireSession();
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  return (
    <main className="dashboard-layout">
      <TopNav user={user} />
      {children}
    </main>
  );
}

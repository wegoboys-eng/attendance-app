import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import NavTabs from "./nav-tabs";
import SignOutButton from "./sign-out-button";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const isManager = session.user.role === "MANAGER";

  return (
    <div className="min-h-screen bg-bg">
      <header className="bg-white border-b border-border sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-ink tracking-tight text-sm">勤怠管理システム</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-sm font-semibold text-ink leading-tight">{session.user.name}</div>
              <div className="text-[11px] text-faint leading-tight">
                {session.user.department} ・ {isManager ? "マネージャー" : "社員"}
              </div>
            </div>
            <SignOutButton />
          </div>
        </div>
        <NavTabs isManager={isManager} />
      </header>
      <main className="max-w-5xl mx-auto px-5 py-6">{children}</main>
    </div>
  );
}

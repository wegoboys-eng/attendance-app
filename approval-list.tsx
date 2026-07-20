import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import TeamManager from "./team-manager";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const session = await getServerSession(authOptions);
  if (session!.user.role !== "MANAGER") redirect("/clock");

  const members = await prisma.user.findMany({
    where: { managerId: session!.user.id },
    orderBy: { createdAt: "asc" },
  });

  const items = members.map((m) => ({
    id: m.id, name: m.name, email: m.email, department: m.department, active: m.active,
  }));

  return (
    <div className="bg-white rounded-xl border border-border p-6">
      <h2 className="text-[15px] font-bold text-ink tracking-tight mb-1">メンバー管理</h2>
      <p className="text-xs text-muted mb-4">あなたの部下として社員アカウントを発行します。発行後、本人に仮パスワードを安全な方法で伝えてください。</p>
      <TeamManager members={items} />
    </div>
  );
}

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonthKey, shiftMonthKey, monthLabel, monthRange, workedHours, fmtHours } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function ReportPage({ searchParams }: { searchParams: { m?: string; scope?: string } }) {
  const session = await getServerSession(authOptions);
  if (session!.user.role !== "MANAGER") redirect("/clock");

  const ym = searchParams.m || currentMonthKey();
  const scope = searchParams.scope === "all" ? "all" : "team";
  const { start, end } = monthRange(ym);

  const targets = scope === "team"
    ? await prisma.user.findMany({ where: { managerId: session!.user.id } })
    : await prisma.user.findMany({ where: { id: { not: session!.user.id } } });

  const targetIds = targets.map((t) => t.id);

  const attendances = await prisma.attendance.findMany({
    where: { userId: { in: targetIds }, date: { gte: start, lt: end } },
  });
  const requests = await prisma.leaveRequest.findMany({
    where: { employeeId: { in: targetIds }, date: { gte: start, lt: end } },
  });

  const rows = targets.map((t) => {
    const att = attendances.filter((a) => a.userId === t.id && a.clockIn && a.clockOut);
    const workedDays = att.length;
    const totalHours = att.reduce((s, a) => s + workedHours(a.clockIn, a.clockOut), 0);
    const overtimeApproved = requests
      .filter((r) => r.employeeId === t.id && r.type === "OVERTIME" && r.status === "APPROVED")
      .reduce((s, r) => s + r.amount, 0);
    const leaveApproved = requests
      .filter((r) => r.employeeId === t.id && r.type === "LEAVE" && r.status === "APPROVED")
      .reduce((s, r) => s + r.amount, 0);
    const pendingCount = requests.filter((r) => r.employeeId === t.id && r.status === "PENDING").length;
    return { name: t.name, dept: t.department, workedDays, totalHours, overtimeApproved, leaveApproved, pendingCount };
  });

  return (
    <div className="bg-white rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <h2 className="text-[15px] font-bold text-ink tracking-tight">月次レポート</h2>
        <div className="flex items-center gap-2">
          <Link href={`/report?m=${shiftMonthKey(ym, -1)}&scope=${scope}`} className="px-2 py-1 rounded-lg border border-border text-sm">‹</Link>
          <span className="text-sm font-semibold text-ink w-24 text-center inline-block">{monthLabel(ym)}</span>
          <Link href={`/report?m=${shiftMonthKey(ym, 1)}&scope=${scope}`} className="px-2 py-1 rounded-lg border border-border text-sm">›</Link>
        </div>
      </div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          <Link href={`/report?m=${ym}&scope=team`} className="px-3 py-1.5 rounded-lg text-xs font-semibold border"
            style={scope === "team" ? { background: "#1B2430", color: "white", borderColor: "#1B2430" } : { borderColor: "#D0D5DD", color: "#475467" }}>
            自チーム
          </Link>
          <Link href={`/report?m=${ym}&scope=all`} className="px-3 py-1.5 rounded-lg text-xs font-semibold border"
            style={scope === "all" ? { background: "#1B2430", color: "white", borderColor: "#1B2430" } : { borderColor: "#D0D5DD", color: "#475467" }}>
            全社
          </Link>
        </div>
        <a href={`/api/report/csv?m=${ym}&scope=${scope}`} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white" style={{ background: "#1F6F63" }}>
          CSV出力
        </a>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-faint border-b border-border">
              <th className="py-2 font-medium">氏名</th>
              <th className="py-2 font-medium">部署</th>
              <th className="py-2 font-medium">出勤日数</th>
              <th className="py-2 font-medium">実働時間</th>
              <th className="py-2 font-medium">残業(承認済)</th>
              <th className="py-2 font-medium">休暇(承認済)</th>
              <th className="py-2 font-medium">承認待ち</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="text-center py-8 text-faint">対象の社員がいません</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-[#F1F2F4]">
                <td className="py-2 font-semibold text-ink">{r.name}</td>
                <td className="py-2 text-muted">{r.dept}</td>
                <td className="py-2 font-mono tabular-nums">{r.workedDays}</td>
                <td className="py-2 font-mono tabular-nums">{fmtHours(r.totalHours)}</td>
                <td className="py-2 font-mono tabular-nums">{fmtHours(r.overtimeApproved)}</td>
                <td className="py-2 font-mono tabular-nums">{fmtHours(r.leaveApproved)}</td>
                <td className="py-2">{r.pendingCount > 0 ? <span className="text-amber font-semibold">{r.pendingCount}</span> : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

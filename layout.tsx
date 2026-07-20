import { getServerSession } from "next-auth";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  currentMonthKey, shiftMonthKey, monthLabel, monthRange, daysInMonth,
  formatDateOnly, formatHM, workedHours, fmtHours, weekdayLabel, toDateOnly,
} from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function HistoryPage({ searchParams }: { searchParams: { m?: string } }) {
  const session = await getServerSession(authOptions);
  const ym = searchParams.m || currentMonthKey();
  const { start, end } = monthRange(ym);

  const records = await prisma.attendance.findMany({
    where: { userId: session!.user.id, date: { gte: start, lt: end } },
    orderBy: { date: "asc" },
  });
  const byDate = new Map(records.map((r) => [formatDateOnly(r.date), r]));

  const dim = daysInMonth(ym);
  const today = new Date();
  const rows = [];
  for (let d = 1; d <= dim; d++) {
    const dateObj = toDateOnly(`${ym}-${String(d).padStart(2, "0")}`);
    if (dateObj > today) break;
    rows.push({ dateObj, rec: byDate.get(formatDateOnly(dateObj)) });
  }

  const totalHours = rows.reduce((s, r) => s + (r.rec ? workedHours(r.rec.clockIn, r.rec.clockOut) : 0), 0);
  const workedDays = rows.filter((r) => r.rec?.clockIn).length;

  return (
    <div className="bg-white rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15px] font-bold text-ink tracking-tight">勤怠履歴</h2>
        <div className="flex items-center gap-2">
          <Link href={`/history?m=${shiftMonthKey(ym, -1)}`} className="px-2 py-1 rounded-lg border border-border text-sm">‹</Link>
          <span className="text-sm font-semibold text-ink w-24 text-center inline-block">{monthLabel(ym)}</span>
          <Link href={`/history?m=${shiftMonthKey(ym, 1)}`} className="px-2 py-1 rounded-lg border border-border text-sm">›</Link>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-lg bg-bg px-4 py-3">
          <div className="text-xs text-muted">出勤日数</div>
          <div className="text-lg font-bold text-ink">{workedDays} 日</div>
        </div>
        <div className="rounded-lg bg-bg px-4 py-3">
          <div className="text-xs text-muted">合計実働時間</div>
          <div className="text-lg font-bold text-ink">{fmtHours(totalHours)} 時間</div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-faint border-b border-border">
              <th className="py-2 font-medium">日付</th>
              <th className="py-2 font-medium">出勤</th>
              <th className="py-2 font-medium">退勤</th>
              <th className="py-2 font-medium">実働</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ dateObj, rec }) => (
              <tr key={dateObj.toISOString()} className="border-b border-[#F1F2F4]">
                <td className="py-2 text-[#475467]">{dateObj.getUTCDate()}日({weekdayLabel(dateObj)})</td>
                <td className="py-2 font-mono tabular-nums text-ink">{formatHM(rec?.clockIn ?? null)}</td>
                <td className="py-2 font-mono tabular-nums text-ink">{formatHM(rec?.clockOut ?? null)}</td>
                <td className="py-2 font-mono tabular-nums text-ink">
                  {rec?.clockIn && rec?.clockOut ? fmtHours(workedHours(rec.clockIn, rec.clockOut)) : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

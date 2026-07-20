import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayDateOnly, formatHM, workedHours, fmtHours, weekdayLabel } from "@/lib/time";
import ClockButtons from "./clock-buttons";

export const dynamic = "force-dynamic";

export default async function ClockPage() {
  const session = await getServerSession(authOptions);
  const userId = session!.user.id;
  const date = todayDateOnly();

  const record = await prisma.attendance.findUnique({
    where: { userId_date: { userId, date } },
  });

  const status = !record?.clockIn ? "before" : !record?.clockOut ? "working" : "done";

  return (
    <div className="grid md:grid-cols-2 gap-5">
      <ClockButtons
        status={status}
        userLabel={`${session!.user.name} ・ ${session!.user.department}`}
        dateLabel={`${date.toISOString().slice(0, 10)} (${weekdayLabel(date)})`}
      />
      <div className="bg-white rounded-xl border border-border p-6">
        <h2 className="text-[15px] font-bold text-ink tracking-tight mb-4">本日のタイムカード</h2>
        <div className="border border-dashed border-[#D0D5DD] rounded-lg divide-y divide-dashed divide-[#E4E7EC]">
          <Row label="出勤" value={formatHM(record?.clockIn ?? null)} />
          <Row label="退勤" value={formatHM(record?.clockOut ?? null)} />
          <Row
            label="実働時間"
            value={record?.clockIn && record?.clockOut ? `${fmtHours(workedHours(record.clockIn, record.clockOut))} 時間` : "--"}
          />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between px-4 py-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-mono tabular-nums font-semibold text-ink">{value}</span>
    </div>
  );
}

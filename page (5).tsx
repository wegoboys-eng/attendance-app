import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { currentMonthKey, monthRange, workedHours, fmtHours } from "@/lib/time";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "権限がありません" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const ym = searchParams.get("m") || currentMonthKey();
  const scope = searchParams.get("scope") === "all" ? "all" : "team";
  const { start, end } = monthRange(ym);

  const targets = scope === "team"
    ? await prisma.user.findMany({ where: { managerId: session.user.id } })
    : await prisma.user.findMany({ where: { id: { not: session.user.id } } });
  const targetIds = targets.map((t) => t.id);

  const attendances = await prisma.attendance.findMany({
    where: { userId: { in: targetIds }, date: { gte: start, lt: end } },
  });
  const requests = await prisma.leaveRequest.findMany({
    where: { employeeId: { in: targetIds }, date: { gte: start, lt: end }, status: "APPROVED" },
  });

  const header = ["氏名", "部署", "出勤日数", "実働時間", "承認済み残業(時間)", "承認済み休暇(日)"];
  const lines = [header.join(",")];

  for (const t of targets) {
    const att = attendances.filter((a) => a.userId === t.id && a.clockIn && a.clockOut);
    const workedDays = att.length;
    const totalHours = att.reduce((s, a) => s + workedHours(a.clockIn, a.clockOut), 0);
    const overtime = requests.filter((r) => r.employeeId === t.id && r.type === "OVERTIME").reduce((s, r) => s + r.amount, 0);
    const leave = requests.filter((r) => r.employeeId === t.id && r.type === "LEAVE").reduce((s, r) => s + r.amount, 0);
    lines.push([t.name, t.department, workedDays, fmtHours(totalHours), fmtHours(overtime), fmtHours(leave)].join(","));
  }

  const csv = "\uFEFF" + lines.join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="report_${ym}_${scope}.csv"`,
    },
  });
}

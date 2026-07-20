import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatDateOnly } from "@/lib/time";
import RequestForm from "./request-form";

export const dynamic = "force-dynamic";

const TYPE_LABEL: Record<string, string> = { OVERTIME: "残業申請", LEAVE: "休暇申請" };
const UNIT: Record<string, string> = { OVERTIME: "時間", LEAVE: "日" };
const STATUS_META: Record<string, { label: string; bg: string; fg: string }> = {
  PENDING: { label: "承認待ち", bg: "#FDF3E1", fg: "#96660F" },
  APPROVED: { label: "承認済み", bg: "#E9F4EF", fg: "#1F6F63" },
  REJECTED: { label: "却下", bg: "#FBEAE9", fg: "#B23A32" },
};

export default async function RequestsPage() {
  const session = await getServerSession(authOptions);
  const mine = await prisma.leaveRequest.findMany({
    where: { employeeId: session!.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="grid md:grid-cols-2 gap-5">
      <RequestForm />
      <div className="bg-white rounded-xl border border-border p-6">
        <h2 className="text-[15px] font-bold text-ink tracking-tight mb-4">申請履歴</h2>
        <div className="space-y-2 max-h-[26rem] overflow-y-auto pr-1">
          {mine.length === 0 && <p className="text-sm text-faint text-center py-8">申請はまだありません</p>}
          {mine.map((r) => {
            const meta = STATUS_META[r.status];
            return (
              <div key={r.id} className="border border-border rounded-lg px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">{TYPE_LABEL[r.type]}</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: meta.bg, color: meta.fg }}>
                    {meta.label}
                  </span>
                </div>
                <div className="text-xs text-muted mt-1">{formatDateOnly(r.date)} ・ {r.amount}{UNIT[r.type]}</div>
                <div className="text-xs text-[#475467] mt-1">{r.reason}</div>
                {r.approverComment && (
                  <div className="text-xs text-faint mt-1 border-t border-[#F1F2F4] pt-1">承認者コメント: {r.approverComment}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { todayDateOnly, toDateOnly, nowUtc } from "@/lib/time";
import { RequestType } from "@prisma/client";

async function requireSession() {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("認証が必要です");
  return session;
}

/* ---------------- 打刻 ---------------- */

export async function clockIn() {
  const session = await requireSession();
  const date = todayDateOnly();
  const existing = await prisma.attendance.findUnique({
    where: { userId_date: { userId: session.user.id, date } },
  });
  if (existing?.clockIn) throw new Error("本日は既に出勤済みです");

  await prisma.attendance.upsert({
    where: { userId_date: { userId: session.user.id, date } },
    update: { clockIn: nowUtc() },
    create: { userId: session.user.id, date, clockIn: nowUtc() },
  });
  revalidatePath("/clock");
}

export async function clockOut() {
  const session = await requireSession();
  const date = todayDateOnly();
  const existing = await prisma.attendance.findUnique({
    where: { userId_date: { userId: session.user.id, date } },
  });
  if (!existing?.clockIn) throw new Error("先に出勤の打刻をしてください");
  if (existing.clockOut) throw new Error("本日は既に退勤済みです");

  await prisma.attendance.update({
    where: { userId_date: { userId: session.user.id, date } },
    data: { clockOut: nowUtc() },
  });
  revalidatePath("/clock");
}

/* ---------------- 申請 ---------------- */

export async function submitRequest(input: {
  type: RequestType;
  date: string;
  amount: number;
  reason: string;
}) {
  const session = await requireSession();
  if (!input.reason.trim()) throw new Error("理由を入力してください");
  if (!(input.amount > 0)) throw new Error("数量は0より大きい値を入力してください");

  await prisma.leaveRequest.create({
    data: {
      employeeId: session.user.id,
      type: input.type,
      date: toDateOnly(input.date),
      amount: input.amount,
      reason: input.reason.trim(),
    },
  });
  revalidatePath("/requests");
}

export async function decideRequest(requestId: string, approve: boolean, comment: string) {
  const session = await requireSession();
  if (session.user.role !== "MANAGER") throw new Error("権限がありません");

  const req = await prisma.leaveRequest.findUnique({ where: { id: requestId } });
  if (!req) throw new Error("申請が見つかりません");

  const employee = await prisma.user.findUnique({ where: { id: req.employeeId } });
  if (employee?.managerId !== session.user.id) throw new Error("この申請を承認する権限がありません");

  await prisma.leaveRequest.update({
    where: { id: requestId },
    data: {
      status: approve ? "APPROVED" : "REJECTED",
      approverId: session.user.id,
      approverComment: comment,
      decidedAt: new Date(),
    },
  });
  revalidatePath("/approval");
  revalidatePath("/report");
}

/* ---------------- メンバー管理 ---------------- */

export async function createEmployee(input: {
  name: string;
  email: string;
  department: string;
  role: "EMPLOYEE" | "MANAGER";
  tempPassword: string;
}) {
  const session = await requireSession();
  if (session.user.role !== "MANAGER") throw new Error("権限がありません");
  if (!input.name.trim() || !input.email.trim() || !input.tempPassword) {
    throw new Error("必須項目が入力されていません");
  }

  const passwordHash = await bcrypt.hash(input.tempPassword, 10);
  await prisma.user.create({
    data: {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      department: input.department.trim(),
      role: input.role,
      passwordHash,
      managerId: input.role === "EMPLOYEE" ? session.user.id : null,
    },
  });
  revalidatePath("/team");
}

export async function deactivateEmployee(userId: string) {
  const session = await requireSession();
  if (session.user.role !== "MANAGER") throw new Error("権限がありません");

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (target?.managerId !== session.user.id) throw new Error("この社員を編集する権限がありません");

  await prisma.user.update({ where: { id: userId }, data: { active: !target.active } });
  revalidatePath("/team");
}

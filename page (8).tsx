"use client";

import { useState, useTransition } from "react";
import { createEmployee, deactivateEmployee } from "../actions";

type Member = { id: string; name: string; email: string; department: string; active: boolean };

function randomTempPassword() {
  return Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6).toUpperCase() + "!1";
}

export default function TeamManager({ members }: { members: Member[] }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [role, setRole] = useState<"EMPLOYEE" | "MANAGER">("EMPLOYEE");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<{ email: string; password: string } | null>(null);

  const submit = () => {
    setError("");
    setIssued(null);
    if (!name.trim() || !email.trim() || !department.trim()) {
      setError("すべての項目を入力してください");
      return;
    }
    const tempPassword = randomTempPassword();
    startTransition(async () => {
      try {
        await createEmployee({ name, email, department, role, tempPassword });
        setIssued({ email: email.trim().toLowerCase(), password: tempPassword });
        setName(""); setEmail(""); setDepartment("");
      } catch (e: any) {
        setError(e?.message || "エラーが発生しました");
      }
    });
  };

  return (
    <div className="grid md:grid-cols-2 gap-5">
      <div className="space-y-3">
        <div>
          <label className="text-xs font-semibold text-[#475467]">氏名</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="山田 太郎"
            className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-sm outline-none focus:border-teal" />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#475467]">メールアドレス</label>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="taro@example.com"
            className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-sm outline-none focus:border-teal" />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#475467]">部署</label>
          <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="営業部"
            className="mt-1 w-full px-3 py-2 rounded-lg border border-[#D0D5DD] text-sm outline-none focus:border-teal" />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#475467]">役割</label>
          <div className="mt-1 flex gap-2">
            {(["EMPLOYEE", "MANAGER"] as const).map((r) => (
              <button key={r} onClick={() => setRole(r)}
                className="flex-1 px-3 py-2 rounded-lg border text-sm font-medium"
                style={role === r ? { background: "#1F6F63", color: "white", borderColor: "#1F6F63" } : { borderColor: "#D0D5DD", color: "#475467" }}>
                {r === "EMPLOYEE" ? "社員" : "マネージャー"}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="text-xs text-red">{error}</p>}
        {issued && (
          <div className="text-xs bg-greenBg border border-greenRing rounded-lg p-3 text-teal">
            発行しました。以下の仮パスワードを本人に安全な方法(対面・社内チャット等)で伝えてください。<br />
            メール: <b>{issued.email}</b><br />
            仮パスワード: <b>{issued.password}</b>
          </div>
        )}
        <button onClick={submit} disabled={pending} className="w-full py-2.5 rounded-lg font-semibold text-white disabled:opacity-50" style={{ background: "#1B2430" }}>
          {pending ? "発行中…" : "アカウントを発行する"}
        </button>
      </div>

      <div>
        <h3 className="text-sm font-bold text-ink mb-2">部下一覧</h3>
        <div className="space-y-2 max-h-[24rem] overflow-y-auto pr-1">
          {members.length === 0 && <p className="text-sm text-faint text-center py-8">まだメンバーがいません</p>}
          {members.map((m) => (
            <div key={m.id} className="border border-border rounded-lg px-4 py-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-ink">{m.name}</div>
                <div className="text-xs text-muted">{m.email} ・ {m.department}</div>
              </div>
              <button
                onClick={() => startTransition(() => deactivateEmployee(m.id))}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border"
                style={m.active ? { borderColor: "#EFC6C2", color: "#B23A32" } : { borderColor: "#BEE0D3", color: "#1F6F63" }}
              >
                {m.active ? "無効化" : "有効化"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

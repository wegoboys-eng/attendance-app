"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const BASE_TABS = [
  { href: "/clock", label: "打刻" },
  { href: "/history", label: "勤怠履歴" },
  { href: "/requests", label: "申請" },
];
const MANAGER_TABS = [
  { href: "/approval", label: "承認" },
  { href: "/report", label: "月次レポート" },
  { href: "/team", label: "メンバー管理" },
];

export default function NavTabs({ isManager }: { isManager: boolean }) {
  const pathname = usePathname();
  const tabs = isManager ? [...BASE_TABS, ...MANAGER_TABS] : BASE_TABS;

  return (
    <nav className="max-w-5xl mx-auto px-5 flex gap-1 overflow-x-auto">
      {tabs.map((t) => {
        const active = pathname?.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className="px-3.5 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap"
            style={active ? { borderColor: "#1F6F63", color: "#1F6F63" } : { borderColor: "transparent", color: "#667085" }}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

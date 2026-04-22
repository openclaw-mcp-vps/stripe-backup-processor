"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/access/logout", {
      method: "POST"
    });

    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex items-center gap-2 rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-sm text-[#d7e1ec] transition hover:border-[#4a5f7d]"
    >
      <LogOut className="h-4 w-4" />
      Sign Out
    </button>
  );
}

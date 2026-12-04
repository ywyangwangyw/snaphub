"use client";

import type { ReactNode } from "react";

import { AdminBar } from "@/components/AdminBar";
import { useSnapAppearance } from "@/components/useSnapAppearance";

export function StockShell({ children }: { children: ReactNode }) {
  const { theme } = useSnapAppearance("dark");
  return (
    <div className="min-h-screen" style={{ background: theme === "light" ? "#f5f6fa" : "#07080c" }}>
      <AdminBar title="Stockwatch" appearanceFallback="dark" />
      <div className="stockwatch-root" data-theme={theme}>
        {children}
      </div>
    </div>
  );
}

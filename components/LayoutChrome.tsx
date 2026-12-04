"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { clearAppearancePaint } from "@/components/useSnapAppearance";

export function LayoutChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminArea =
    pathname?.startsWith("/mobile") ||
    pathname?.startsWith("/stock") ||
    pathname?.startsWith("/flights") ||
    pathname === "/admin" ||
    pathname?.startsWith("/admin/");

  useEffect(() => {
    if (!isAdminArea) clearAppearancePaint();
  }, [isAdminArea]);

  if (isAdminArea) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}

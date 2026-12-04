"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export function LayoutChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminArea =
    pathname?.startsWith("/mobile") ||
    pathname?.startsWith("/stock") ||
    pathname?.startsWith("/flights") ||
    pathname === "/admin" ||
    pathname?.startsWith("/admin/");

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

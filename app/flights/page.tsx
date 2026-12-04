import { cookies } from "next/headers";

import { AdminBar } from "@/components/AdminBar";
import { FlightsDesk } from "@/components/FlightsDesk";
import { RegistrationNotice } from "@/components/RegistrationNotice";
import { parseSession } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Flights",
  robots: { index: false, follow: false },
};

export default async function FlightsPage() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  const session = parseSession(token, process.env.SESSION_SECRET || "");
  return (
    <div className="min-h-screen bg-black pt-14">
      <AdminBar title="Flights" role={session?.role === "admin" ? "admin" : "user"} />
      {session?.role === "admin" ? <RegistrationNotice /> : null}
      <FlightsDesk />
    </div>
  );
}

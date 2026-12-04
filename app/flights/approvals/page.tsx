import { cookies } from "next/headers";

import { AdminBar } from "@/components/AdminBar";
import { FlightApprovals } from "@/components/FlightApprovals";
import { parseSession } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Approvals",
  robots: { index: false, follow: false },
};

export default async function ApprovalsPage() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  const session = parseSession(token, process.env.SESSION_SECRET || "");
  return (
    <div className="min-h-screen bg-black pt-14">
      <AdminBar title="Approvals" role={session?.role === "admin" ? "admin" : "user"} />
      <div className="mx-auto max-w-7xl px-6 pt-8">
        <h1 className="text-2xl font-semibold text-white">Registrations</h1>
        <p className="mt-1 text-sm text-white/50">Approve an account to open the flight search.</p>
      </div>
      <FlightApprovals showEmpty />
    </div>
  );
}

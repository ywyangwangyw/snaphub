import { cookies } from "next/headers";

import { FlightsShell } from "@/components/FlightsShell";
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
  return <FlightsShell role={session?.role === "admin" ? "admin" : "user"} />;
}

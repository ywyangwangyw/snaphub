import { AdminBar } from "@/components/AdminBar";
import { FlightsDesk } from "@/components/FlightsDesk";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Flights",
  robots: { index: false, follow: false },
};

export default function FlightsPage() {
  return (
    <div className="min-h-screen bg-black pt-14">
      <AdminBar title="Flights" />
      <FlightsDesk />
    </div>
  );
}

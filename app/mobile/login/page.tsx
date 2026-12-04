import { redirect } from "next/navigation";

export default async function MobileLoginRedirect({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const params = await searchParams;
  const from = params.from ? `?from=${encodeURIComponent(params.from)}` : "";
  redirect(`/admin${from}`);
}

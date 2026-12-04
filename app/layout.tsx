import type { Metadata } from "next";
import { LayoutChrome } from "@/components/LayoutChrome";
import { APPEARANCE_BOOT } from "@/lib/appearance";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "SnapHub Global",
    template: "%s · SnapHub Global",
  },
  description:
    "SnapHub Global — gaming supply, AI system configuration, and server infrastructure for B2B partners. Inquiry-based.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-black antialiased" suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT }} />
        <LayoutChrome>{children}</LayoutChrome>
      </body>
    </html>
  );
}

"use client";

import { useState } from "react";

import { AdminBar } from "@/components/AdminBar";
import { useSnapAppearance } from "@/components/useSnapAppearance";

type AdminToolFrameProps = {
  title: string;
  src: string;
  emptyHint?: string;
};

export function AdminToolFrame({ title, src, emptyHint }: AdminToolFrameProps) {
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const { theme } = useSnapAppearance("light");
  const ready = Boolean(src);
  const canvas = theme === "light" ? "#f6f4f0" : "#0b0c10";

  return (
    <div className="min-h-screen" style={{ background: canvas, color: theme === "light" ? "#25211b" : "#f3efe6" }}>
      <AdminBar
        title={title}
        extra={
          ready ? (
            <a href={src} target="_blank" rel="noopener noreferrer" className="text-xs transition">
              Open in new tab ↗
            </a>
          ) : null
        }
      />

      <div className="pt-14">
        <div className="relative h-[calc(100vh-3.5rem)] w-full">
          {!ready && (
            <div className="absolute inset-0 flex items-center justify-center px-6" style={{ background: canvas }}>
              <p className="max-w-md text-center text-sm" style={{ color: "var(--snap-muted)" }}>
                {emptyHint ?? "This tool is not configured yet."}
              </p>
            </div>
          )}
          {ready && !iframeLoaded && (
            <div className="absolute inset-0 flex items-center justify-center" style={{ background: canvas }}>
              <div className="text-center">
                <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-t-blue-500" style={{ borderColor: "var(--snap-hair)", borderTopColor: "#3b82f6" }} />
                <p className="text-sm" style={{ color: "var(--snap-muted)" }}>Loading {title}…</p>
              </div>
            </div>
          )}
          {ready && (
            <iframe
              src={src}
              title={title}
              className="h-full w-full border-0"
              onLoad={() => setIframeLoaded(true)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

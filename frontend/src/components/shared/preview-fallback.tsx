"use client";

import { Component, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PreviewLoading() {
  return (
    <div role="status" className="absolute inset-0 z-10 flex items-center justify-center gap-2 text-sm text-muted-foreground pointer-events-none">
      <Loader2 className="animate-spin" size={18} aria-hidden="true" />
      Loading 3D preview…
    </div>
  );
}

/** What the shopper gets instead of a spinner that never ends: why, and a way on. */
export function PreviewUnavailable({ reason = "failed", onRetry, onShowPicture }: {
  reason?: "failed" | "unsupported";
  onRetry?: () => void;
  onShowPicture?: () => void;
}) {
  return (
    <div role="alert" className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-muted p-6 text-center">
      <p className="font-medium text-foreground">3D preview unavailable</p>
      <p className="max-w-[40ch] text-sm text-muted-foreground">
        {reason === "unsupported" ? "This file format can’t be previewed in the browser." : "It didn’t load. Your connection may be slow."}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {onRetry && reason !== "unsupported" && <Button type="button" onClick={onRetry}>Try again</Button>}
        {onShowPicture && <Button type="button" variant="outline" onClick={onShowPicture}>View the picture instead</Button>}
      </div>
    </div>
  );
}

/** Catches a viewer that throws (no WebGL, code that failed to download) so it cannot leave an empty box. */
export class PreviewBoundary extends Component<{ fallback: ReactNode; onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError?.(); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

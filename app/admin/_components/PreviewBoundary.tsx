"use client";
import { Component, type ErrorInfo, type ReactNode } from "react";

/**
 * Keeps a crash inside the live preview from taking the admin page with it.
 *
 * The preview renders the real public components against a half-finished
 * draft, so it meets shapes the published invitation never does. Without a
 * boundary, React unmounts the whole tree on a throw — including the form —
 * and the couple loses everything they typed since their last save. The form
 * is the product; the preview is a convenience, so the preview is what fails.
 */
export class PreviewBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[preview] render failed:", error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="h-full flex flex-col items-center justify-center gap-2 p-6 text-center">
          <p className="text-sm text-secondary">
            미리보기를 그리지 못했어요.
          </p>
          <p className="text-xs text-muted leading-relaxed">
            입력한 내용은 그대로 있어요. 아직 덜 채운 칸을 채우면 다시 나타나요.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

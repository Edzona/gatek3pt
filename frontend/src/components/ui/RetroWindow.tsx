"use client";

import { cn } from "@/lib/utils";

interface RetroWindowProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  active?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
}

export default function RetroWindow({
  title = "Untitled",
  children,
  className,
  contentClassName,
  active = true,
  onClose,
  onMinimize,
}: RetroWindowProps) {
  return (
    <div className={cn("win95-window overflow-hidden", className)}>
      <div
        className={cn(
          "win95-title-bar",
          active ? "win95-title-bar-active" : "win95-title-bar-inactive"
        )}
      >
        <span className="win95-title-text">{title}</span>
        <div className="flex gap-1">
          <button
            className="win95-title-btn"
            aria-label="Minimize"
            onClick={onMinimize}
            disabled={!onMinimize}
          >
            _
          </button>
          <button className="win95-title-btn" aria-label="Maximize">
            □
          </button>
          <button
            className="win95-title-btn"
            onClick={onClose}
            aria-label="Close"
            disabled={!onClose}
          >
            ×
          </button>
        </div>
      </div>
      <div className={cn("win95-content", contentClassName)}>{children}</div>
    </div>
  );
}

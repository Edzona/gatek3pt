"use client";

import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface RetroButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
}

const RetroButton = forwardRef<HTMLButtonElement, RetroButtonProps>(
  ({ className, isLoading, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "win95-btn",
          isLoading && "opacity-70 cursor-not-allowed",
          className
        )}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {isLoading ? (
          <span className="mr-2 inline-block h-3 w-3 animate-spin border-2 border-current border-t-transparent" />
        ) : null}
        {children}
      </button>
    );
  }
);

RetroButton.displayName = "RetroButton";

export default RetroButton;

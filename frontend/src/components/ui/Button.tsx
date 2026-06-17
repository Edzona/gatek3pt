"use client";

import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-full font-semibold tracking-[0.02em] transition-all duration-200",
          "focus:outline-none focus:ring-2 focus:ring-brand-700 focus:ring-offset-2 focus:ring-offset-surface-light",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          {
            "bg-stone-950 text-surface-light hover:bg-brand-900 shadow-soft hover:shadow-lifted":
              variant === "primary",
            "bg-surface text-stone-950 border border-brand-200 hover:bg-brand-100":
              variant === "secondary",
            "border border-stone-950 text-stone-950 hover:bg-stone-950 hover:text-surface-light":
              variant === "outline",
            "text-stone-600 hover:text-stone-950 hover:bg-brand-100":
              variant === "ghost",
            "bg-red-950 text-red-50 hover:bg-red-900": variant === "danger",
            "px-3 py-1.5 text-sm": size === "sm",
            "px-5 py-2.5 text-base": size === "md",
            "px-8 py-4 text-lg": size === "lg",
          },
          className
        )}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {isLoading ? (
          <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;

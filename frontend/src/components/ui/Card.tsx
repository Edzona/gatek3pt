import { cn } from "@/lib/utils";
import { HTMLAttributes, forwardRef } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  isInteractive?: boolean;
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, isInteractive, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "bg-surface/90 rounded-2xl border border-brand-200/70 p-6 shadow-soft",
          isInteractive && "hover:-translate-y-0.5 hover:border-stone-950/30 hover:shadow-lifted transition-all cursor-pointer",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

export default Card;

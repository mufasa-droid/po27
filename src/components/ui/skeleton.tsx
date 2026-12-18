import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Loading placeholder block. Animation is disabled automatically under prefers-reduced-motion.
 */
export function Skeleton({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-[var(--radius-md)] bg-[var(--bg-subtle)]",
        className,
      )}
      {...props}
    />
  );
}

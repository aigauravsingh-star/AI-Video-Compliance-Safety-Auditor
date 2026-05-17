import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const severityClass: Record<string, string> = {
  critical: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  high: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  medium: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200",
  low: "bg-lime-100 text-lime-800 dark:bg-lime-950 dark:text-lime-200"
};

export function Badge({ children, severity, className }: { children: ReactNode; severity?: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold", severity ? severityClass[severity] : "bg-muted text-foreground", className)}>
      {children}
    </span>
  );
}

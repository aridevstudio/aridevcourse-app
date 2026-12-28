import type { ReactNode } from "react";
import { cn } from "../../lib/utils";

interface SectionHeadingProps {
  kicker?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: "left" | "center";
  dark?: boolean;
  className?: string;
}

export function SectionHeading({
  kicker,
  title,
  description,
  action,
  align = "left",
  dark = false,
  className,
}: SectionHeadingProps) {
  const isCenter = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        !isCenter && "md:flex-row md:items-end md:justify-between",
        isCenter && "items-center text-center",
        className
      )}
    >
      <div className={cn("max-w-2xl space-y-3", isCenter && "mx-auto")}>
        {kicker && (
          <p
            className={cn(
              "text-sm font-semibold tracking-tight",
              dark ? "text-brand-400" : "text-brand-700"
            )}
          >
            {kicker}
          </p>
        )}
        <h2
          className={cn(
            "text-2xl font-bold tracking-tight sm:text-3xl",
            dark ? "text-white" : "text-slate-900"
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "text-base leading-relaxed",
              dark ? "text-slate-300" : "text-slate-600"
            )}
          >
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Brand({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      to="/app"
      aria-label="Fortress home"
      className={cn(
        "font-display font-semibold tracking-[-0.035em] text-foreground transition-colors hover:text-primary",
        compact ? "text-sm" : "text-lg",
        className,
      )}
    >
      Fortress
    </Link>
  );
}

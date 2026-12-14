/** Product mark: a bin inside a lime tile, plus the product name. */
import { Trash2 } from "lucide-react";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-md bg-accent text-brand-900">
        <Trash2 className="h-[18px] w-[18px]" strokeWidth={2} />
      </span>
      <span className={`font-display text-[17px] font-bold leading-tight ${light ? "text-white" : "text-ink"}`}>
        Smart Waste
        <span className={`block text-[11px] font-medium tracking-wide ${light ? "text-[#9DB8AC]" : "text-ink-3"}`}>
          Door-to-door collection
        </span>
      </span>
    </div>
  );
}

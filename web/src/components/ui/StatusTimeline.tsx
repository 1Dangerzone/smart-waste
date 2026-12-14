/** Vertical history of a request: who changed the status and when. */
import { Check } from "lucide-react";
import { STATUS_LABEL, fmtDateTime, type StatusLog } from "../../lib/types";

export function StatusTimeline({ logs }: { logs: StatusLog[] }) {
  return (
    <ol className="relative">
      {logs.map((l, i) => (
        <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
          {i < logs.length - 1 && <span className="absolute left-[13px] top-7 h-[calc(100%-20px)] w-px bg-line" />}
          <span className={`z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full ${i === logs.length - 1 ? "bg-accent text-brand-900" : "bg-brand-900 text-white"}`}>
            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
          </span>
          <div className="pt-0.5">
            <p className="text-sm font-semibold">{STATUS_LABEL[l.to_status]}</p>
            <p className="mt-0.5 text-[13px] text-ink-2">
              {fmtDateTime(l.timestamp)}{l.changed_by ? ` · ${l.changed_by}` : ""}
            </p>
            {l.note && <p className="mt-1 text-[13px] text-ink-3">{l.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

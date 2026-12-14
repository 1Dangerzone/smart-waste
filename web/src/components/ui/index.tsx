/**
 * Shared building blocks used on every screen: buttons, inputs, cards,
 * status badges, skeletons, empty states, drawer and confirm dialog.
 */
import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Loader2, X } from "lucide-react";
import { STATUS_LABEL, type Status } from "../../lib/types";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Button ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "dark";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-brand-900 hover:bg-accent-hover",
  dark: "bg-brand-900 text-white hover:bg-brand-800",
  secondary: "bg-white text-ink border border-line hover:bg-bg",
  ghost: "text-ink-2 hover:bg-bg hover:text-ink",
  danger: "bg-white text-[#B42318] border border-[#F4C7C3] hover:bg-[#FDECEC]",
};
interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant; size?: "sm" | "md" | "lg"; loading?: boolean; icon?: ReactNode;
}
export function Button({ variant = "primary", size = "md", loading, icon, className, children, disabled, ...rest }: BtnProps) {
  const sizes = { sm: "h-9 px-3 text-[13px]", md: "h-10 px-4 text-sm", lg: "h-12 px-5 text-[15px]" };
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={cx("inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed",
        variants[variant], sizes[size], className)}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* ---------- Form fields ---------- */
export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>
      {children}
      {error ? <span className="mt-1.5 block text-xs text-[#B42318]">{error}</span>
        : hint ? <span className="mt-1.5 block text-xs text-ink-3">{hint}</span> : null}
    </label>
  );
}
const fieldCls = "w-full rounded-md border border-line bg-white px-3 text-sm text-ink placeholder:text-ink-3 transition-shadow focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-accent/60";
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...p }, ref) => <input ref={ref} {...p} className={cx(fieldCls, "h-10", className)} />);
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, ...p }, ref) => <select ref={ref} {...p} className={cx(fieldCls, "h-10 pr-8", className)} />);
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...p }, ref) => <textarea ref={ref} {...p} className={cx(fieldCls, "py-2.5 min-h-[88px]", className)} />);

/* ---------- Card ---------- */
export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-lg border border-line bg-white shadow-card", className)}>{children}</div>;
}
export function CardHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div>
        <h3 className="text-[15px] font-semibold">{title}</h3>
        {sub && <p className="mt-0.5 text-[13px] text-ink-2">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Status badge ---------- */
const statusCls: Record<Status, string> = {
  pending: "bg-[#F1F3F2] text-[#4B5D55]",
  assigned: "bg-[#E8F0FE] text-[#1E4FB4]",
  on_the_way: "bg-[#FFF4E0] text-[#A15C00]",
  collected: "bg-[#E6F5EC] text-[#1F7A45]",
  cancelled: "bg-[#FDECEC] text-[#B42318]",
};
export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", statusCls[status])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}

/* ---------- Progress through the 4 steps ---------- */
const STEPS: Status[] = ["pending", "assigned", "on_the_way", "collected"];
export function StatusProgress({ status }: { status: Status }) {
  const idx = STEPS.indexOf(status);
  return (
    <div className="flex items-center gap-1.5" aria-label={`Progress: ${STATUS_LABEL[status]}`}>
      {STEPS.map((s, i) => (
        <div key={s} className={cx("h-1.5 flex-1 rounded-full", status === "cancelled" ? "bg-line" : i <= idx ? "bg-brand-700" : "bg-line")} />
      ))}
    </div>
  );
}

/* ---------- Loading / empty ---------- */
export const Skeleton = ({ className }: { className?: string }) =>
  <div className={cx("animate-pulse rounded-md bg-[#EAF0ED]", className)} />;

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 grid h-12 w-12 place-items-center rounded-lg bg-bg text-ink-2">{icon}</div>
      <p className="font-display text-base font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-ink-2">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ---------- Drawer & dialog ---------- */
export function Drawer({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-brand-900/30" onClick={onClose} />
      <aside className="relative flex h-full w-full max-w-[480px] flex-col bg-white shadow-pop">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-md text-ink-2 hover:bg-bg"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </aside>
    </div>
  );
}

export function ConfirmDialog({ open, title, text, confirmLabel, onConfirm, onClose, loading }: {
  open: boolean; title: string; text: string; confirmLabel: string; onConfirm: () => void; onClose: () => void; loading?: boolean;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-brand-900/30" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-pop">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-ink-2">{text}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Keep it</Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

export { cx };

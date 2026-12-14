/** Resident screens: home, new pickup request, and request detail. */
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Leaf, Package, Plus, Recycle, ShoppingBag, Trash2 } from "lucide-react";
import { api, errorMessage } from "../../api/client";
import { Button, Card, CardHeader, ConfirmDialog, EmptyState, Field, Input, Skeleton, StatusBadge,
  StatusProgress, Textarea, cx } from "../../components/ui";
import { StatusTimeline } from "../../components/ui/StatusTimeline";
import { useAuth } from "../../features/auth/AuthContext";
import { SLOT_LABEL, WASTE_LABEL, fmtDate, type Page, type PickupRequest } from "../../lib/types";

const useMyRequests = () =>
  useQuery({ queryKey: ["my-requests"], queryFn: async () => (await api.get<Page<PickupRequest>>("/requests/?page_size=50")).data });

/* ---------- Home ---------- */
export function ResidentHome() {
  const { user } = useAuth();
  const { data, isLoading } = useMyRequests();
  const all = data?.results ?? [];
  const active = all.filter((r) => ["pending", "assigned", "on_the_way"].includes(r.status));
  const history = all.filter((r) => !active.includes(r));
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 rounded-xl bg-brand-900 p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-sm text-[#9DB8AC]">{greet},</p>
          <h2 className="mt-1 text-[28px] font-bold">{user?.full_name.split(" ")[0]}</h2>
          <p className="mt-2 text-sm text-[#C8D9D1]">{user?.address}</p>
        </div>
        <Link to="/app/new"><Button size="lg" icon={<Plus className="h-5 w-5" />}>Request pickup</Button></Link>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Active requests</h2>
        {isLoading ? <div className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>
          : active.length === 0 ? (
            <Card><EmptyState icon={<Trash2 className="h-6 w-6" />} title="No active pickups"
              text="When you request a pickup, you can follow it here from assigned to collected."
              action={<Link to="/app/new"><Button variant="dark">Request your first pickup</Button></Link>} /></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {active.map((r) => (
                <Link key={r.id} to={`/app/requests/${r.id}`} className="group">
                  <Card className="p-5 transition-shadow group-hover:shadow-pop">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-ink-3">Request #{r.id}</p>
                        <p className="mt-1 font-display text-[17px] font-semibold">{WASTE_LABEL[r.waste_type]} pickup</p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-3 text-sm text-ink-2">{fmtDate(r.preferred_date)} · {SLOT_LABEL[r.time_slot]}</p>
                    <div className="mt-4"><StatusProgress status={r.status} /></div>
                    <p className="mt-3 text-[13px] text-ink-2">{r.collector ? `Collector: ${r.collector.full_name}` : "Waiting for a collector to be assigned"}</p>
                  </Card>
                </Link>
              ))}
            </div>
          )}
      </section>

      <section>
        <Card>
          <CardHeader title="History" sub="Your completed and cancelled pickups" />
          {isLoading ? <div className="space-y-3 p-5"><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            : history.length === 0 ? <p className="px-5 py-8 text-center text-sm text-ink-2">Nothing here yet.</p>
            : (
              <ul className="divide-y divide-line">
                {history.map((r) => (
                  <li key={r.id}>
                    <Link to={`/app/requests/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-bg">
                      <span className="w-16 text-sm font-medium text-ink-3 tnum">#{r.id}</span>
                      <span className="flex-1 text-sm">{WASTE_LABEL[r.waste_type]} · {fmtDate(r.preferred_date)}</span>
                      <StatusBadge status={r.status} />
                      <ArrowRight className="h-4 w-4 text-ink-3" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
        </Card>
      </section>
    </div>
  );
}

/* ---------- New request ---------- */
const WASTE_OPTIONS = [
  { v: "household", icon: <ShoppingBag className="h-5 w-5" />, d: "Daily kitchen and home waste" },
  { v: "recyclable", icon: <Recycle className="h-5 w-5" />, d: "Paper, plastic, glass, metal" },
  { v: "organic", icon: <Leaf className="h-5 w-5" />, d: "Garden and food scraps" },
  { v: "bulk", icon: <Package className="h-5 w-5" />, d: "Furniture and large items" },
] as const;

const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const reqSchema = z.object({
  waste_type: z.enum(["household", "recyclable", "organic", "bulk"]),
  preferred_date: z.string().refine((d) => d >= new Date().toISOString().slice(0, 10), "Pick today or a later date"),
  time_slot: z.enum(["morning", "afternoon", "evening"]),
  address: z.string().min(5, "Enter the pickup address"),
  notes: z.string().max(300).optional(),
});
type ReqForm = z.infer<typeof reqSchema>;

export function NewRequestPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<ReqForm>({
    resolver: zodResolver(reqSchema),
    defaultValues: { waste_type: "household", time_slot: "morning", preferred_date: tomorrow(), address: user?.address ?? "", notes: "" },
  });
  const wt = watch("waste_type"); const slot = watch("time_slot");
  const create = useMutation({
    mutationFn: async (v: ReqForm) => (await api.post<PickupRequest>("/requests/", v)).data,
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ["my-requests"] }); toast.success("Pickup requested"); navigate(`/app/requests/${r.id}`); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/app" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft className="h-4 w-4" />Back</Link>
      <Card>
        <CardHeader title="Request a pickup" sub="A collector from your area will be assigned." />
        <form onSubmit={handleSubmit((v) => create.mutate(v))} className="space-y-6 p-5 sm:p-6" noValidate>
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium">Type of waste</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {WASTE_OPTIONS.map((o) => (
                <button type="button" key={o.v} onClick={() => setValue("waste_type", o.v)} aria-pressed={wt === o.v}
                  className={cx("flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                    wt === o.v ? "border-brand-700 bg-accent-soft ring-1 ring-brand-700" : "border-line hover:bg-bg")}>
                  <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-md", wt === o.v ? "bg-brand-900 text-accent" : "bg-bg text-ink-2")}>{o.icon}</span>
                  <span><span className="block text-sm font-semibold">{WASTE_LABEL[o.v]}</span><span className="text-[13px] text-ink-2">{o.d}</span></span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Pickup date" error={errors.preferred_date?.message}><Input type="date" {...register("preferred_date")} /></Field>
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-medium">Time slot</legend>
              <div className="grid grid-cols-3 rounded-md border border-line bg-bg p-1">
                {(["morning", "afternoon", "evening"] as const).map((s) => (
                  <button type="button" key={s} onClick={() => setValue("time_slot", s)} aria-pressed={slot === s}
                    className={cx("h-8 rounded text-[13px] font-medium capitalize transition-colors", slot === s ? "bg-white text-ink shadow-card" : "text-ink-2")}>{s}</button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-ink-3">{SLOT_LABEL[slot].split("· ")[1]}</p>
            </fieldset>
          </div>
          <Field label="Pickup address" error={errors.address?.message}><Input {...register("address")} /></Field>
          <Field label="Notes for the collector" hint="Optional, e.g. gate location or number of bags"><Textarea {...register("notes")} /></Field>
          <div className="flex items-center justify-between gap-4 rounded-lg bg-bg p-4 text-sm">
            <span className="text-ink-2"><b className="text-ink">{WASTE_LABEL[wt]}</b> · {SLOT_LABEL[slot]}</span>
            <Button type="submit" loading={create.isPending}>Confirm request</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

/* ---------- Request detail ---------- */
export function RequestDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const { data: r, isLoading } = useQuery({ queryKey: ["request", id], queryFn: async () => (await api.get<PickupRequest>(`/requests/${id}/`)).data });
  const cancel = useMutation({
    mutationFn: async () => (await api.post(`/requests/${id}/cancel/`)).data,
    onSuccess: () => { qc.invalidateQueries(); setConfirm(false); toast.success("Request cancelled"); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading || !r) return <div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-64" /></div>;
  const info = [
    ["Waste type", WASTE_LABEL[r.waste_type]], ["Date", fmtDate(r.preferred_date)], ["Time slot", SLOT_LABEL[r.time_slot]],
    ["Area", r.area], ["Address", r.address], ["Collector", r.collector ? `${r.collector.full_name} · ${r.collector.phone}` : "Not assigned yet"],
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/app" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"><ArrowLeft className="h-4 w-4" />All requests</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3"><h2 className="text-2xl font-bold">Request #{r.id}</h2><StatusBadge status={r.status} /></div>
        {r.status === "pending" && <Button variant="danger" onClick={() => setConfirm(true)}>Cancel request</Button>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Details" />
          <dl className="grid gap-x-6 gap-y-5 p-5 sm:grid-cols-2">
            {info.map(([k, v]) => <div key={k}><dt className="text-xs font-medium text-ink-3">{k}</dt><dd className="mt-1 text-sm">{v}</dd></div>)}
            {r.notes && <div className="sm:col-span-2"><dt className="text-xs font-medium text-ink-3">Notes</dt><dd className="mt-1 text-sm">{r.notes}</dd></div>}
          </dl>
        </Card>
        <Card><CardHeader title="Status history" /><div className="p-5"><StatusTimeline logs={r.logs} /></div></Card>
      </div>
      <ConfirmDialog open={confirm} title="Cancel this pickup?" text="The request will be closed and no collector will come. You can make a new request anytime."
        confirmLabel="Cancel pickup" loading={cancel.isPending} onConfirm={() => cancel.mutate()} onClose={() => setConfirm(false)} />
    </div>
  );
}

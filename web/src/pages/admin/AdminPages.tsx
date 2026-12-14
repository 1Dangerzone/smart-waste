/** Admin screens: dashboard, all requests with assign drawer, and users. */
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronLeft, ChevronRight, Inbox, Plus, Search, Users } from "lucide-react";
import { api, errorMessage } from "../../api/client";
import { Button, Card, CardHeader, Drawer, EmptyState, Field, Input, Select, Skeleton, StatusBadge, cx } from "../../components/ui";
import { StatusTimeline } from "../../components/ui/StatusTimeline";
import { SLOT_LABEL, STATUS_LABEL, WASTE_LABEL, fmtDate, type Page, type PickupRequest, type Status, type User } from "../../lib/types";

interface Stats {
  total: number; by_status: Record<Status, number>; collected_today: number; completion_rate: number;
  this_week: number; previous_week: number; per_day: { date: string; count: number }[];
  by_area: { area: string; count: number }[];
  collector_workload: { id: number; full_name: string; area: string; open: number; collected: number }[];
}

const useCollectors = () => useQuery({
  queryKey: ["collectors"],
  queryFn: async () => (await api.get<Page<User>>("/admin/users/?role=collector&is_active=true&page_size=100")).data.results,
});

/* ---------- Dashboard ---------- */
function StatCard({ label, value, foot }: { label: string; value: string | number; foot?: string }) {
  return (
    <Card className="p-5">
      <p className="text-[13px] font-medium text-ink-2">{label}</p>
      <p className="mt-2 font-display text-[36px] font-bold leading-none tnum">{value}</p>
      {foot && <p className="mt-3 text-xs text-ink-3">{foot}</p>}
    </Card>
  );
}

export function AdminDashboard() {
  const { data: s, isLoading } = useQuery({ queryKey: ["stats"], queryFn: async () => (await api.get<Stats>("/admin/stats/")).data });
  if (isLoading || !s) return (
    <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div><Skeleton className="h-80" /></div>
  );
  const delta = s.this_week - s.previous_week;
  const chartDays = s.per_day.map((d) => ({ ...d, label: new Date(d.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) }));
  const maxOpen = Math.max(1, ...s.collector_workload.map((c) => c.open));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total requests" value={s.total} foot={`${s.this_week} this week · ${delta >= 0 ? "+" : ""}${delta} vs last week`} />
        <StatCard label="Waiting for assignment" value={s.by_status.pending} foot={`${s.by_status.assigned + s.by_status.on_the_way} in progress`} />
        <StatCard label="Collected today" value={s.collected_today} foot={`${s.by_status.collected} collected in total`} />
        <StatCard label="Completion rate" value={`${s.completion_rate}%`} foot="Collected out of all non-cancelled" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card>
          <CardHeader title="Requests over the last 14 days" />
          <div className="h-72 p-4 pr-6">
            <ResponsiveContainer>
              <AreaChart data={chartDays} margin={{ left: -16 }}>
                <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1E4A3A" stopOpacity={0.18} /><stop offset="100%" stopColor="#1E4A3A" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="#E3EAE6" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#8A9C93" }} axisLine={false} tickLine={false} interval={1} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#8A9C93" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid #E3EAE6", fontSize: 13 }} />
                <Area type="monotone" dataKey="count" name="Requests" stroke="#1E4A3A" strokeWidth={2} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader title="Requests by area" />
          <div className="h-72 p-4 pr-6">
            <ResponsiveContainer>
              <BarChart data={s.by_area} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid stroke="#E3EAE6" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#8A9C93" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="area" width={88} tick={{ fontSize: 12, fill: "#5B7368" }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "#F6F8F7" }} contentStyle={{ borderRadius: 8, border: "1px solid #E3EAE6", fontSize: 13 }} />
                <Bar dataKey="count" name="Requests" fill="#B6E25A" radius={[0, 6, 6, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.6fr]">
        <Card>
          <CardHeader title="Collector workload" sub="Open pickups per collector" />
          <ul className="space-y-4 p-5">
            {s.collector_workload.map((c) => (
              <li key={c.id}>
                <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{c.full_name} <span className="text-ink-3">· {c.area}</span></span><span className="tnum text-ink-2">{c.open} open · {c.collected} done</span></div>
                <div className="h-2 rounded-full bg-bg"><div className="h-2 rounded-full bg-brand-700" style={{ width: `${(c.open / maxOpen) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Status breakdown" />
          <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-5">
            {(Object.keys(STATUS_LABEL) as Status[]).map((k) => (
              <div key={k} className="rounded-lg border border-line p-4">
                <StatusBadge status={k} />
                <p className="mt-3 font-display text-2xl font-bold tnum">{s.by_status[k]}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------- All requests ---------- */
const FILTERS: (Status | "")[] = ["", "pending", "assigned", "on_the_way", "collected", "cancelled"];

export function AdminRequests() {
  const [status, setStatus] = useState<Status | "">("pending");
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const params = new URLSearchParams({ page: String(page), ...(status && { status }), ...(search && { search }), ...(area && { area }) });
  const { data, isLoading } = useQuery({
    queryKey: ["admin-requests", params.toString()],
    queryFn: async () => (await api.get<Page<PickupRequest>>(`/admin/requests/?${params}`)).data,
  });
  const { data: stats } = useQuery({ queryKey: ["stats"], queryFn: async () => (await api.get<Stats>("/admin/stats/")).data });
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / 20));
  const reset = () => setPage(1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f || "all"} onClick={() => { setStatus(f); reset(); }}
            className={cx("h-9 rounded-full border px-4 text-[13px] font-medium transition-colors",
              status === f ? "border-brand-900 bg-brand-900 text-white" : "border-line bg-white text-ink-2 hover:text-ink")}>
            {f ? STATUS_LABEL[f] : "All"}
          </button>
        ))}
      </div>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <Input aria-label="Search" placeholder="Search by resident, collector, address or ID" className="pl-9" value={search}
              onChange={(e) => { setSearch(e.target.value); reset(); }} />
          </div>
          <Select aria-label="Area" className="sm:w-48" value={area} onChange={(e) => { setArea(e.target.value); reset(); }}>
            <option value="">All areas</option>
            {stats?.by_area.map((a) => <option key={a.area} value={a.area}>{a.area}</option>)}
          </Select>
        </div>
        {isLoading ? <div className="space-y-2 p-4">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          : !data?.results.length ? <EmptyState icon={<Inbox className="h-6 w-6" />} title="No requests found" text="Try another status, area or search term." />
          : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-sm">
                <thead><tr className="border-b border-line bg-bg text-left text-xs font-semibold uppercase tracking-wide text-ink-3">
                  {["ID", "Resident", "Area", "Type", "Pickup", "Collector", "Status", ""].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-line">
                  {data.results.map((r) => (
                    <tr key={r.id} className="hover:bg-bg/60">
                      <td className="px-4 py-3 font-medium text-ink-3 tnum">#{r.id}</td>
                      <td className="px-4 py-3 font-medium">{r.resident.full_name}</td>
                      <td className="px-4 py-3 text-ink-2">{r.area}</td>
                      <td className="px-4 py-3 text-ink-2">{WASTE_LABEL[r.waste_type]}</td>
                      <td className="px-4 py-3 text-ink-2">{fmtDate(r.preferred_date)}<span className="block text-xs capitalize text-ink-3">{r.time_slot}</span></td>
                      <td className="px-4 py-3 text-ink-2">{r.collector?.full_name ?? <span className="text-ink-3">—</span>}</td>
                      <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant={r.status === "pending" ? "dark" : "secondary"} onClick={() => setOpenId(r.id)}>
                          {r.status === "pending" ? "Assign" : "View"}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] text-ink-2">
          <span className="tnum">{data?.count ?? 0} requests</span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} icon={<ChevronLeft className="h-4 w-4" />} />
            <span className="tnum">Page {page} of {pages}</span>
            <Button size="sm" variant="secondary" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)} icon={<ChevronRight className="h-4 w-4" />} />
          </div>
        </div>
      </Card>
      <RequestDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function RequestDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [collector, setCollector] = useState("");
  const { data: r } = useQuery({ queryKey: ["admin-request", id], enabled: !!id, queryFn: async () => (await api.get<PickupRequest>(`/admin/requests/${id}/`)).data });
  const { data: collectors } = useCollectors();
  const assign = useMutation({
    mutationFn: async () => (await api.post(`/admin/requests/${id}/assign/`, { collector_id: Number(collector) })).data,
    onSuccess: () => { qc.invalidateQueries(); toast.success("Collector assigned"); setCollector(""); onClose(); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const canAssign = r && ["pending", "assigned"].includes(r.status);
  const suggested = collectors?.filter((c) => c.area === r?.area) ?? [];
  const others = collectors?.filter((c) => c.area !== r?.area) ?? [];

  return (
    <Drawer open={!!id} title={r ? `Request #${r.id}` : "Request"} onClose={onClose}>
      {!r ? <div className="space-y-3"><Skeleton className="h-6 w-32" /><Skeleton className="h-40" /></div> : (
        <div className="space-y-6">
          <StatusBadge status={r.status} />
          <dl className="grid grid-cols-2 gap-4 rounded-lg bg-bg p-4 text-sm">
            {[["Resident", `${r.resident.full_name}`], ["Phone", r.resident.phone], ["Type", WASTE_LABEL[r.waste_type]],
              ["Pickup", `${fmtDate(r.preferred_date)}`], ["Slot", SLOT_LABEL[r.time_slot]], ["Area", r.area]].map(([k, v]) => (
              <div key={k}><dt className="text-xs text-ink-3">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>))}
            <div className="col-span-2"><dt className="text-xs text-ink-3">Address</dt><dd className="mt-0.5 font-medium">{r.address}</dd></div>
            {r.notes && <div className="col-span-2"><dt className="text-xs text-ink-3">Notes</dt><dd className="mt-0.5">{r.notes}</dd></div>}
          </dl>
          {canAssign && (
            <div className="space-y-3 rounded-lg border border-line p-4">
              <Field label={r.collector ? `Reassign (now: ${r.collector.full_name})` : "Assign a collector"} hint="Collectors from the same area are listed first.">
                <Select value={collector} onChange={(e) => setCollector(e.target.value)}>
                  <option value="">Choose collector</option>
                  {suggested.length > 0 && <optgroup label={`${r.area} (suggested)`}>{suggested.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}</optgroup>}
                  {others.length > 0 && <optgroup label="Other areas">{others.map((c) => <option key={c.id} value={c.id}>{c.full_name} · {c.area}</option>)}</optgroup>}
                </Select>
              </Field>
              <Button variant="dark" className="w-full" disabled={!collector} loading={assign.isPending} onClick={() => assign.mutate()}>Assign collector</Button>
            </div>
          )}
          <div><h3 className="mb-4 text-sm font-semibold">Status history</h3><StatusTimeline logs={r.logs} /></div>
        </div>
      )}
    </Drawer>
  );
}

/* ---------- Users ---------- */
const emptyUser = { full_name: "", username: "", phone: "", area: "", address: "", password: "" };

export function AdminUsers() {
  const qc = useQueryClient();
  const [role, setRole] = useState<"collector" | "resident">("collector");
  const [search, setSearch] = useState("");
  const [edit, setEdit] = useState<Partial<User> & { password?: string } | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["users", role, search],
    queryFn: async () => (await api.get<Page<User>>(`/admin/users/?role=${role}&page_size=100&search=${encodeURIComponent(search)}`)).data,
  });
  const toggle = useMutation({
    mutationFn: async (u: User) => (await api.patch(`/admin/users/${u.id}/`, { is_active: !u.is_active })).data,
    onSuccess: () => { qc.invalidateQueries(); toast.success("Account updated"); },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const save = useMutation({
    mutationFn: async (u: typeof edit) => {
      const body = { ...u, role }; if (!body.password) delete body.password;
      return u?.id ? (await api.patch(`/admin/users/${u.id}/`, body)).data : (await api.post("/admin/users/", body)).data;
    },
    onSuccess: () => { qc.invalidateQueries(); toast.success("Saved"); setEdit(null); },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-line bg-white p-1">
          {(["collector", "resident"] as const).map((r) => (
            <button key={r} onClick={() => setRole(r)} className={cx("h-8 rounded px-4 text-[13px] font-medium capitalize", role === r ? "bg-brand-900 text-white" : "text-ink-2")}>{r}s</button>
          ))}
        </div>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ ...emptyUser })}>Add {role}</Button>
      </div>
      <Card>
        <div className="border-b border-line p-4">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <Input aria-label="Search people" placeholder="Search by name, phone or area" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        {isLoading ? <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          : !data?.results.length ? <EmptyState icon={<Users className="h-6 w-6" />} title="No people found" text="Add someone or change your search." />
          : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead><tr className="border-b border-line bg-bg text-left text-xs font-semibold uppercase tracking-wide text-ink-3">
                  {["Name", "Username", "Phone", "Area", "Status", ""].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {data.results.map((u) => (
                    <tr key={u.id} className="hover:bg-bg/60">
                      <td className="px-4 py-3"><div className="flex items-center gap-3">
                        <span className="grid h-8 w-8 place-items-center rounded-full bg-accent-soft text-xs font-bold text-brand-800">{u.full_name.split(" ").map((p) => p[0]).slice(0, 2).join("")}</span>
                        <span className="font-medium">{u.full_name}</span></div></td>
                      <td className="px-4 py-3 text-ink-2">{u.username}</td>
                      <td className="px-4 py-3 text-ink-2 tnum">{u.phone}</td>
                      <td className="px-4 py-3 text-ink-2">{u.area}</td>
                      <td className="px-4 py-3">
                        <button role="switch" aria-checked={u.is_active} aria-label={`Account active for ${u.full_name}`} onClick={() => toggle.mutate(u)}
                          className={cx("relative h-6 w-11 rounded-full transition-colors", u.is_active ? "bg-brand-700" : "bg-line")}>
                          <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", u.is_active ? "left-[22px]" : "left-0.5")} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => setEdit(u)}>Edit</Button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Card>
      <Drawer open={!!edit} title={edit?.id ? `Edit ${edit.full_name}` : `Add ${role}`} onClose={() => setEdit(null)}>
        {edit && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(edit); }}>
            {([["full_name", "Full name"], ["username", "Username"], ["phone", "Phone"], ["area", "Area"], ["address", "Address"]] as const).map(([k, l]) => (
              <Field key={k} label={l}><Input required={k !== "address"} value={(edit as any)[k] ?? ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></Field>
            ))}
            <Field label={edit.id ? "New password" : "Password"} hint={edit.id ? "Leave empty to keep the current password" : "At least 8 characters. Defaults to password123 if empty."}>
              <Input type="password" value={edit.password ?? ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
            </Field>
            <Button type="submit" className="w-full" loading={save.isPending}>Save</Button>
          </form>
        )}
      </Drawer>
    </div>
  );
}


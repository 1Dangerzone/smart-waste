/** Shapes of the data the API returns, plus labels shown in the UI. */
export type Role = "resident" | "collector" | "admin";
export type Status = "pending" | "assigned" | "on_the_way" | "collected" | "cancelled";

export interface User {
  id: number; username: string; full_name: string; email: string; phone: string;
  address: string; area: string; role: Role; is_active: boolean; date_joined: string;
}

export interface Person { id: number; full_name: string; phone: string }

export interface StatusLog {
  from_status: string; to_status: Status; changed_by: string | null; note: string; timestamp: string;
}

export interface PickupRequest {
  id: number; resident: Person; collector: Person | null;
  waste_type: "household" | "recyclable" | "organic" | "bulk";
  preferred_date: string; time_slot: "morning" | "afternoon" | "evening";
  address: string; area: string; notes: string; status: Status;
  created_at: string; updated_at: string; collected_at: string | null; logs: StatusLog[];
}

export interface Page<T> { count: number; next: string | null; previous: string | null; results: T[] }

export const STATUS_LABEL: Record<Status, string> = {
  pending: "Pending", assigned: "Assigned", on_the_way: "On the way",
  collected: "Collected", cancelled: "Cancelled",
};
export const WASTE_LABEL = { household: "Household", recyclable: "Recyclable", organic: "Organic", bulk: "Bulk items" };
export const SLOT_LABEL = { morning: "Morning · 8–11 AM", afternoon: "Afternoon · 12–3 PM", evening: "Evening · 4–7 PM" };

export const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (d: string) =>
  new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

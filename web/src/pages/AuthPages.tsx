/** Login and resident signup. Split layout: brand panel left, form right. */
import { useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { CalendarCheck, MapPin, Truck } from "lucide-react";
import { api, errorMessage } from "../api/client";
import { Button, Field, Input } from "../components/ui";
import { Logo } from "../components/layout/Logo";
import { homeFor, useAuth } from "../features/auth/AuthContext";

function AuthLayout({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  const points = [
    { icon: <CalendarCheck className="h-5 w-5" />, t: "Book a pickup in under a minute" },
    { icon: <Truck className="h-5 w-5" />, t: "Follow your collector from assigned to collected" },
    { icon: <MapPin className="h-5 w-5" />, t: "One dashboard for the whole city" },
  ];
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-12 text-white lg:flex">
        <Logo light />
        <div className="max-w-md">
          <h2 className="text-[40px] font-bold leading-[1.1]">Cleaner streets start with a pickup that shows up.</h2>
          <ul className="mt-10 space-y-4">
            {points.map((p) => (
              <li key={p.t} className="flex items-center gap-3 text-[15px] text-[#C8D9D1]">
                <span className="grid h-10 w-10 place-items-center rounded-md bg-brand-800 text-accent">{p.icon}</span>{p.t}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-[#7FA090]">BS Final Year Project · 2026</p>
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full border-[40px] border-brand-800" />
      </section>
      <section className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-10 lg:hidden"><Logo /></div>
          <h1 className="text-[28px] font-bold">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-2">{sub}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}

const loginSchema = z.object({
  username: z.string().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
});

export function LoginPage() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(loginSchema) });
  if (user) return <Navigate to={homeFor(user)} replace />;

  const onSubmit = handleSubmit(async (v) => {
    setLoading(true);
    try {
      const u = await login(v.username, v.password);
      const portalMode = import.meta.env.VITE_PORTAL_MODE || "combined";
      if (portalMode === "admin" && u.role !== "admin") {
        logout();
        toast.error("This portal is for administrators only.");
        return;
      }
      if (portalMode === "user" && u.role !== "resident") {
        logout();
        toast.error("Use the admin portal or collector app for this account.");
        return;
      }
      if (u.role === "collector") {
        toast.info("Collectors use the mobile app. Showing your account here for now.");
      }
      navigate(homeFor(u));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally { setLoading(false); }
  });

  return (
    <AuthLayout title="Welcome back" sub="Log in to request pickups or manage collection.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <Field label="Username" error={errors.username?.message}><Input autoComplete="username" {...register("username")} /></Field>
        <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="current-password" {...register("password")} /></Field>
        <Button type="submit" size="lg" loading={loading} className="w-full">Log in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-2">
        New resident? <Link to="/signup" className="font-semibold text-brand-700 underline-offset-4 hover:underline">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

const signupSchema = z.object({
  full_name: z.string().min(3, "Enter your full name"),
  username: z.string().min(3, "At least 3 characters"),
  phone: z.string().regex(/^03\d{9}$/, "Use the format 03XXXXXXXXX"),
  area: z.string().min(2, "Enter your area or sector"),
  address: z.string().min(5, "Enter your house address"),
  password: z.string().min(8, "At least 8 characters"),
});

export function SignupPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(signupSchema) });

  const onSubmit = handleSubmit(async (v) => {
    setLoading(true);
    try {
      await api.post("/auth/register/", v);
      await login(v.username, v.password);
      toast.success("Account created");
      navigate("/app");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally { setLoading(false); }
  });

  return (
    <AuthLayout title="Create your account" sub="For residents. Collectors and admins are added by the city office.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.full_name?.message}><Input {...register("full_name")} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Username" error={errors.username?.message}><Input autoComplete="username" {...register("username")} /></Field>
          <Field label="Phone" error={errors.phone?.message}><Input inputMode="tel" placeholder="03XXXXXXXXX" {...register("phone")} /></Field>
        </div>
        <Field label="Area / sector" error={errors.area?.message}><Input placeholder="e.g. Model Town" {...register("area")} /></Field>
        <Field label="House address" error={errors.address?.message}><Input {...register("address")} /></Field>
        <Field label="Password" error={errors.password?.message}><Input type="password" autoComplete="new-password" {...register("password")} /></Field>
        <Button type="submit" size="lg" loading={loading} className="w-full">Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-2">
        Already registered? <Link to="/login" className="font-semibold text-brand-700 underline-offset-4 hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  );
}

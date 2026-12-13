import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useLogin, useSignup, getGetMeQueryKey } from "@workspace/api-client-react";
import { Logo } from "@/components/brand";
import { MockBanner } from "@/components/mock-banner";
import { useMe } from "@/components/shells";
import { errMsg, roleHome } from "@/lib/format";

function AuthFrame({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  const { data: user } = useMe();
  const [, setLocation] = useLocation();
  useEffect(() => { if (user) setLocation(roleHome(user.role)); }, [user, setLocation]);
  return (
    <div className="min-h-[100dvh] bg-background">
      <MockBanner />
      <div className="h-2 bg-[#1a56db]" />
      <div className="mx-auto max-w-sm px-5 pt-8 pb-10">
        <Link href="/" data-testid="link-home"><Logo /></Link>
        <h1 className="mt-10 font-display text-3xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-1 text-slate-600">{sub}</p>
        <div className="mt-8 rf-in">{children}</div>
      </div>
    </div>
  );
}

function FormError({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" data-testid="text-form-error">{msg}</div>;
}

export function LoginPage() {
  const params = new URLSearchParams(window.location.search);
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState(params.get("pw") ?? "");
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const login = useLogin();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    login.mutate({ data: { email: email.trim(), password } }, {
      onSuccess: (res) => { qc.setQueryData(getGetMeQueryKey(), res.user); setLocation(roleHome(res.user.role)); },
      onError: (err) => setError(errMsg(err, "Email or password is incorrect.")),
    });
  };

  return (
    <AuthFrame title="Welcome back" sub="Log in to your wallet and queue.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="rf-label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" required className="rf-input" value={email} onChange={(e) => setEmail(e.target.value)} data-testid="input-email" /></div>
        <div><label className="rf-label" htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete="current-password" required className="rf-input" value={password} onChange={(e) => setPassword(e.target.value)} data-testid="input-password" /></div>
        <FormError msg={error} />
        <button className="rf-btn rf-btn-primary w-full text-base" disabled={login.isPending} data-testid="button-submit-login">{login.isPending ? "Logging in..." : "Log in"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">New here? <Link href="/signup" className="font-semibold text-[#1a56db]" data-testid="link-signup">Create a student account</Link></p>
    </AuthFrame>
  );
}

export function SignupPage() {
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const signup = useSignup();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (f.name.trim().length < 2) return setError("Please enter your full name.");
    if (f.password.length < 6) return setError("Password must be at least 6 characters.");
    signup.mutate({ data: { name: f.name.trim(), email: f.email.trim(), password: f.password, ...(f.phone.trim() ? { phone: f.phone.trim() } : {}) } }, {
      onSuccess: (res) => { qc.setQueryData(getGetMeQueryKey(), res.user); setLocation(roleHome(res.user.role)); },
      onError: (err) => setError(errMsg(err, "Could not create your account.")),
    });
  };

  return (
    <AuthFrame title="Create your account" sub="Student accounts only. Takes under a minute.">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="rf-label" htmlFor="name">Full name</label>
          <input id="name" required className="rf-input" value={f.name} onChange={set("name")} autoComplete="name" data-testid="input-name" /></div>
        <div><label className="rf-label" htmlFor="email">Email</label>
          <input id="email" type="email" required className="rf-input" value={f.email} onChange={set("email")} autoComplete="email" data-testid="input-email" /></div>
        <div><label className="rf-label" htmlFor="phone">Phone (optional)</label>
          <input id="phone" type="tel" inputMode="tel" className="rf-input" value={f.phone} onChange={set("phone")} placeholder="0803 000 0000" data-testid="input-phone" /></div>
        <div><label className="rf-label" htmlFor="pw">Password</label>
          <input id="pw" type="password" required className="rf-input" value={f.password} onChange={set("password")} autoComplete="new-password" data-testid="input-password" /></div>
        <FormError msg={error} />
        <button className="rf-btn rf-btn-primary w-full text-base" disabled={signup.isPending} data-testid="button-submit-signup">{signup.isPending ? "Creating account..." : "Create account"}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">Already registered? <Link href="/login" className="font-semibold text-[#1a56db]" data-testid="link-login">Log in</Link></p>
    </AuthFrame>
  );
}

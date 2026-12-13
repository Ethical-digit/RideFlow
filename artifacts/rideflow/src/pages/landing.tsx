import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { ChevronDown, Wallet, MapPin, QrCode, BusFront } from "lucide-react";
import { Logo } from "@/components/brand";
import { MockBanner } from "@/components/mock-banner";
import { useMe } from "@/components/shells";
import { roleHome } from "@/lib/format";

const STEPS = [
  { icon: Wallet, t: "Top up tickets", d: "Buy ride tickets once on NOVAC checkout. They sit in your wallet until you ride." },
  { icon: MapPin, t: "Join from anywhere", d: "Pick your stop and route. See honest wait ranges before you walk out of the hostel." },
  { icon: QrCode, t: "Check in at the stop", d: "Scan the stop QR. Your place in line is set the moment you arrive, not before." },
  { icon: BusFront, t: "Board when called", d: "Your boarding pass lights up amber. Show the code, the conductor scans, you ride." },
];

const DEMO = [
  { role: "Student 1", email: "student1@rideflow.test", pw: "Student123!" },
  { role: "Student 2", email: "student2@rideflow.test", pw: "Student123!" },
  { role: "Dispatcher", email: "dispatch@rideflow.test", pw: "Dispatch123!" },
  { role: "Conductor", email: "conductor@rideflow.test", pw: "Conductor123!" },
  { role: "Admin", email: "admin@rideflow.test", pw: "Admin123!" },
];

export default function Landing() {
  const { data: user } = useMe();
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (user) setLocation(roleHome(user.role)); }, [user, setLocation]);

  return (
    <div className="min-h-[100dvh] bg-background">
      <MockBanner />
      <section className="relative overflow-hidden bg-[#1a56db] text-white">
        <div className="absolute inset-0 opacity-[0.08]" style={{ backgroundImage: "repeating-linear-gradient(135deg,#fff 0 2px,transparent 2px 22px)" }} />
        <div className="relative mx-auto max-w-5xl px-5 pb-14 pt-5">
          <div className="flex items-center justify-between">
            <Logo light />
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-100 hover:text-white" data-testid="link-login-top">Log in</Link>
          </div>
          <div className="mt-12 max-w-2xl rf-in">
            <p className="mb-3 inline-block rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#3b2304]">Campus rides, Ile-Ife</p>
            <h1 className="font-display text-[40px] font-extrabold leading-[1.05] sm:text-6xl">Stop standing in the sun for a bus.</h1>
            <p className="mt-4 max-w-lg text-lg text-blue-100">Hold your place from the hostel, check in when you reach the gate, and board with a pass the conductor can scan in a second.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="rf-btn rf-btn-amber text-base" data-testid="button-signup">Create student account</Link>
              <Link href="/login" className="rf-btn bg-white/10 text-white ring-1 ring-white/30 hover:bg-white/20" data-testid="button-login">Log in</Link>
            </div>
          </div>
        </div>
        <div className="rf-route-stripe mx-5 mb-0 opacity-90" />
      </section>

      <section className="mx-auto max-w-5xl px-5 py-12">
        <h2 className="font-display text-2xl font-extrabold text-slate-900">How it works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2">
          {STEPS.map((s, i) => (
            <li key={s.t} className="rf-card flex gap-4 p-5">
              <div className="flex flex-col items-center">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-[#1a56db]"><s.icon size={22} /></span>
                <span className="mt-2 font-display text-xs font-extrabold text-slate-400 tnum">0{i + 1}</span>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-slate-900">{s.t}</p>
                <p className="mt-1 text-sm text-slate-600">{s.d}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 rounded-2xl border-l-4 border-amber-400 bg-amber-50 p-5">
          <p className="font-display font-bold text-amber-900">The fairness rule</p>
          <p className="mt-1 text-sm text-amber-900/80">Your place in line is set when you check in at the stop. Joining early lets you plan, but nobody jumps the line from their room.</p>
        </div>

        <div className="mt-8 rf-card">
          <button onClick={() => setOpen(!open)} className="flex min-h-[56px] w-full items-center justify-between px-5 text-left" data-testid="button-toggle-demo">
            <span className="font-display font-bold text-slate-900">Demo credentials for testing</span>
            <ChevronDown className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} size={20} />
          </button>
          {open && (
            <div className="grid gap-2 border-t border-slate-100 p-4 sm:grid-cols-2 rf-in">
              {DEMO.map((d) => (
                <Link key={d.role} href={`/login?email=${encodeURIComponent(d.email)}&pw=${encodeURIComponent(d.pw)}`}
                  className="rounded-xl bg-slate-50 p-3 hover:bg-blue-50" data-testid={`link-demo-${d.role.toLowerCase().replace(/\s+/g, "-")}`}>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#1a56db]">{d.role}</p>
                  <p className="mt-0.5 font-mono text-sm text-slate-800">{d.email}</p>
                  <p className="font-mono text-xs text-slate-500">{d.pw}</p>
                </Link>
              ))}
              <p className="text-xs text-slate-500 sm:col-span-2">Tap a card to prefill the login form. Demo accounts depend on seeded sample data.</p>
            </div>
          )}
        </div>
      </section>
      <footer className="border-t border-slate-200 px-5 py-6 text-center text-xs text-slate-500">
        OAU RideFlow is an independent student-built prototype. Not an official OAU or transport operator service.
      </footer>
    </div>
  );
}

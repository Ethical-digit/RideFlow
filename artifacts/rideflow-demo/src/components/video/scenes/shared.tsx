import { motion } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';

export const C = { blue: '#1a56db', amber: '#f59e0b', green: '#10b981', red: '#ef4444', surface: '#f8fafc', ink: '#0f172a' };

export const sceneExit = { opacity: 0, transition: { duration: 0.5 } };

export function Hatch({ color = 'rgba(255,255,255,0.08)' }: { color?: string }) {
  return <div className="absolute inset-0" style={{ backgroundImage: `repeating-linear-gradient(135deg, ${color} 0 1px, transparent 1px 28px)` }} />;
}

export function Phone({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ width: '22vw', height: '44vw', borderRadius: '3vw', background: C.ink, padding: '0.7vw', boxShadow: '0 3vw 6vw rgba(15,23,42,0.35)', ...style }}>
      <div className="relative w-full h-full overflow-hidden" style={{ borderRadius: '2.4vw', background: C.surface }}>
        <div className="flex items-center justify-between px-[1.4vw] pt-[1.2vw] font-body" style={{ fontSize: '0.9vw', color: C.ink }}>
          <span className="font-display font-bold" style={{ fontSize: '1.1vw' }}>OAU <span style={{ color: C.amber }}>RideFlow</span></span>
          <span style={{ opacity: 0.5 }}>9:41</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function QR({ seed, size = '10vw', fg = C.ink }: { seed: number; size?: string; fg?: string }) {
  const n = 21;
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const cells: ReactNode[] = [];
  const finder = (x: number, y: number) => x < 7 && y < 7 || x > 13 && y < 7 || x < 7 && y > 13;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let on: boolean;
    if (finder(x, y)) { const fx = x % 14, fy = y % 14; const ring = Math.max(Math.abs(fx - 3), Math.abs(fy - 3)); on = ring !== 2; }
    else on = rnd() > 0.52;
    if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={fg} />);
  }
  return <svg viewBox="0 0 21 21" style={{ width: size, height: size }} shapeRendering="crispEdges">{cells}</svg>;
}

export function Chip({ label, color }: { label: string; color: string }) {
  return (
    <motion.span key={label} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className="inline-block font-mono font-bold rounded-full" style={{ background: color, color: '#fff', fontSize: '0.95vw', padding: '0.35vw 0.9vw', letterSpacing: '0.05em' }}>
      {label}
    </motion.span>
  );
}

export function Kicker({ n, text, dark }: { n: string; text: string; dark?: boolean }) {
  return (
    <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2, duration: 0.5 }}
      className="font-mono font-bold uppercase" style={{ fontSize: '1.3vw', letterSpacing: '0.18em', color: dark ? C.amber : C.blue }}>
      {n} · {text}
    </motion.div>
  );
}

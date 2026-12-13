import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { C, Hatch, Kicker } from './shared';

const BARS = [22, 41, 67, 88, 54, 73, 96, 61];

function Panel({ i, title, children }: { i: number; title: string; children: React.ReactNode }) {
  return (
    <motion.div className="rounded-[1.4vw] p-[1.6vw] font-body flex flex-col" style={{ background: '#1e293b', border: '1px solid #334155', width: '27vw', height: '30vw' }}
      initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 + i * 0.2, type: 'spring', stiffness: 110, damping: 16 }}>
      <div className="font-mono font-bold" style={{ fontSize: '1vw', color: C.amber, letterSpacing: '0.18em' }}>{title}</div>
      {children}
    </motion.div>
  );
}

export function StaffScene() {
  const [called, setCalled] = useState(false);
  const [scan, setScan] = useState<'idle' | 'ok' | 'bad'>('idle');
  const [stats, setStats] = useState(0);
  useSceneTimer([
    { time: 1500, callback: () => setCalled(true) },
    { time: 2300, callback: () => setScan('ok') },
    { time: 3900, callback: () => setScan('bad') },
    { time: 1800, callback: () => setStats(1) },
  ]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ background: C.ink, clipPath: 'circle(150% at 50% 50%)' }}
      initial={{ clipPath: 'circle(0% at 70% 40%)' }} animate={{ clipPath: 'circle(150% at 70% 40%)' }} transition={{ duration: 0.8, ease: [0.7, 0, 0.3, 1] }}
      exit={{ x: '-100%', transition: { duration: 0.6, ease: [0.7, 0, 0.3, 1] } }}>
      <Hatch color="rgba(255,255,255,0.03)" />
      <div className="absolute left-[6vw] top-[7vh] flex items-end justify-between w-[88vw]">
        <div>
          <Kicker n="04" text="Staff & operators" dark />
          <motion.h2 className="font-display font-extrabold text-white mt-[0.6vw]" style={{ fontSize: '4.6vw', letterSpacing: '-0.03em', lineHeight: 1 }}
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}>Gate staff see the same truth.</motion.h2>
        </div>
      </div>
      <div className="absolute left-[6vw] top-[33vh] flex gap-[3.5vw]">
        <Panel i={0} title="DISPATCHER">
          <motion.div className="mt-[2vw] rounded-[0.8vw] text-center font-display font-extrabold" animate={{ scale: called ? [1, 0.92, 1] : 1, background: called ? C.green : C.blue }}
            style={{ color: '#fff', padding: '1.4vw', fontSize: '1.8vw' }}>Vehicle Arrived</motion.div>
          <motion.div className="mt-[2vw] text-white" initial={{ opacity: 0 }} animate={{ opacity: called ? 1 : 0 }}>
            <div className="font-display font-extrabold" style={{ fontSize: '4.5vw', lineHeight: 1 }}>18</div>
            <div style={{ fontSize: '1.2vw', color: '#94a3b8' }}>checked-in riders called atomically · no double-calls</div>
          </motion.div>
        </Panel>
        <Panel i={1} title="CONDUCTOR">
          <motion.div className="mt-[1.5vw] flex-1 rounded-[1vw] flex flex-col items-center justify-center text-white"
            animate={{ background: scan === 'ok' ? C.green : scan === 'bad' ? C.red : '#0f172a' }} transition={{ duration: 0.2 }}>
            <motion.div key={scan} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              className="font-display font-extrabold text-center" style={{ fontSize: '3vw' }}>
              {scan === 'idle' ? 'Scanning…' : scan === 'ok' ? 'BOARDED' : 'REJECTED'}
              <div className="font-mono" style={{ fontSize: '1.2vw', fontWeight: 600 }}>{scan === 'ok' ? 'K7Q4XM · −2 tickets' : scan === 'bad' ? 'Code already used' : 'Hold pass to camera'}</div>
            </motion.div>
          </motion.div>
        </Panel>
        <Panel i={2} title="ADMIN">
          <div className="mt-[1.2vw] grid grid-cols-2 gap-[1vw] text-white">
            <div><div className="font-display font-extrabold" style={{ fontSize: '2.4vw' }}>{stats ? '1,284' : '—'}</div><div style={{ fontSize: '1vw', color: '#94a3b8' }}>tickets sold</div></div>
            <div><div className="font-display font-extrabold" style={{ fontSize: '2.4vw', color: C.amber }}>{stats ? '₦128,400' : '—'}</div><div style={{ fontSize: '1vw', color: '#94a3b8' }}>revenue</div></div>
          </div>
          <div className="mt-auto flex items-end gap-[0.6vw]" style={{ height: '11vw' }}>
            {BARS.map((h, i) => (
              <motion.div key={i} className="flex-1 rounded-t-[0.3vw]" style={{ height: `${h}%`, background: i === 6 ? C.amber : C.blue, transformOrigin: 'bottom' }}
                initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 1.6 + i * 0.08, duration: 0.5 }} />
            ))}
          </div>
          <div style={{ fontSize: '1vw', color: '#94a3b8', marginTop: '0.5vw' }}>hourly boardings · audit log on</div>
        </Panel>
      </div>
    </motion.div>
  );
}

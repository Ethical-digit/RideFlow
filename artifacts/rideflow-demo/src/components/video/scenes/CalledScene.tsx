import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { C, Chip, Kicker, QR } from './shared';

export function CalledScene() {
  const [s, setS] = useState(119);
  useSceneTimer([1, 2, 3, 4, 5].map((n) => ({ time: 600 + n * 1000, callback: () => setS(119 - n) })));
  const mm = `0${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ background: C.amber }}
      initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ duration: 0.6, ease: [0.7, 0, 0.3, 1] }}
      exit={{ clipPath: 'circle(0% at 50% 50%)', transition: { duration: 0.6 } }}>
      <div className="absolute left-[6vw] top-[12vh]">
        <Kicker n="03" text="You're called" dark={false} />
        <div className="mt-[1vw]"><Chip label="CALLED" color={C.ink} /></div>
        <motion.div className="font-mono font-extrabold tabular-nums" style={{ fontSize: '15vw', color: C.ink, lineHeight: 1, letterSpacing: '-0.04em' }}
          initial={{ scale: 1.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 200, damping: 18 }}>{mm}</motion.div>
        <motion.p className="font-display font-bold" style={{ fontSize: '3vw', color: C.ink }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
          Your bus is at the bay. Walk up, board.
        </motion.p>
      </div>
      <motion.div className="absolute right-[7vw] top-[10vh] font-body" style={{ width: '26vw', color: C.ink }}
        initial={{ y: '90vh', rotate: 8 }} animate={{ y: 0, rotate: 3 }} transition={{ delay: 1.2, type: 'spring', stiffness: 70, damping: 14 }}>
        <div className="rounded-t-[1.2vw] p-[1.6vw] text-white" style={{ background: C.blue }}>
          <div className="font-mono" style={{ fontSize: '0.9vw', letterSpacing: '0.2em', opacity: 0.8 }}>BOARDING PASS</div>
          <div className="font-display font-extrabold" style={{ fontSize: '2vw' }}>Main Gate → SUB</div>
          <div style={{ fontSize: '1vw', opacity: 0.85 }}>CNG Bus · 2 tickets</div>
        </div>
        <div style={{ height: 0, borderTop: `0.3vw dashed ${C.amber}`, background: '#fff' }} />
        <div className="rounded-b-[1.2vw] p-[1.6vw] flex flex-col items-center" style={{ background: '#fff' }}>
          <QR seed={42} size="15vw" />
          <div className="font-mono font-extrabold mt-[1vw]" style={{ fontSize: '3vw', letterSpacing: '0.25em' }}>K7Q4XM</div>
        </div>
      </motion.div>
    </motion.div>
  );
}

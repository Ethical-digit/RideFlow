import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { C } from './shared';

const DOTS = Array.from({ length: 64 }, (_, i) => i);

export function HookScene() {
  const [p, setP] = useState(0);
  useSceneTimer([{ time: 3500, callback: () => setP(1) }]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ background: C.surface }}
      exit={{ clipPath: 'inset(0 0 0 100%)', transition: { duration: 0.6, ease: [0.7, 0, 0.3, 1] } }} initial={{ clipPath: 'inset(0 0 0 0%)' }}>
      <div className="absolute left-[6vw] top-[9vh]">
        <motion.div className="font-mono font-bold" style={{ color: C.blue, fontSize: '1.3vw', letterSpacing: '0.2em' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>OBAFEMI AWOLOWO UNIVERSITY · ILE-IFE</motion.div>
        <motion.h1 className="font-display font-extrabold leading-[0.95]" style={{ fontSize: '7vw', color: C.ink, letterSpacing: '-0.03em' }}
          initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}>
          The queue at the gate
        </motion.h1>
        <div className="relative" style={{ height: '8vw' }}>
          <motion.h1 className="font-display font-extrabold absolute" style={{ fontSize: '7vw', color: C.ink, letterSpacing: '-0.03em' }}
            animate={{ opacity: p ? 0 : 1, y: p ? -40 : 0 }} initial={{ opacity: 0 }} transition={{ duration: 0.4 }}>is long.</motion.h1>
          <motion.h1 className="font-display font-extrabold absolute whitespace-nowrap" style={{ fontSize: '7vw', color: C.ink, letterSpacing: '-0.03em' }}
            initial={{ opacity: 0, y: 40 }} animate={{ opacity: p ? 1 : 0, y: p ? 0 : 40 }} transition={{ duration: 0.45 }}>
            stretches to <span style={{ color: C.blue, borderBottom: `0.6vw solid ${C.amber}` }}>Mayfair.</span>
          </motion.h1>
        </div>
      </div>
      {DOTS.map((i) => {
        const x = 5 + i * 1.42; const y = 74 + Math.sin(i * 0.45) * 5;
        return <motion.div key={i} className="absolute rounded-full" style={{ left: `${x}vw`, top: `${y}vh`, width: '1vw', height: '1vw', background: i % 9 === 0 ? C.amber : C.ink }}
          initial={{ x: '-90vw', opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.8 + i * 0.022, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />;
      })}
      <motion.div className="absolute font-mono font-bold text-white rounded" style={{ right: '3vw', top: '62vh', background: C.red, padding: '0.4vw 1vw', fontSize: '1.2vw' }}
        initial={{ y: -80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 2.0, type: 'spring', stiffness: 300, damping: 14 }}>MAYFAIR ▼</motion.div>
      {[0, 1, 2].map((i) => (
        <motion.div key={i} className="absolute font-mono font-bold" style={{ left: `${58 + i * 11}vw`, top: '10vh', background: '#fff7e6', border: `2px dashed ${C.amber}`, color: C.ink, padding: '1vw 1.4vw', fontSize: '1.6vw' }}
          initial={{ y: '-30vh', rotate: -20 + i * 15, opacity: 0 }} animate={{ y: `${i * 6}vh`, rotate: -8 + i * 9, opacity: 1 }} transition={{ delay: 2.4 + i * 0.25, duration: 0.9, ease: 'easeOut' }}>
          NGN 100<div style={{ fontSize: '0.8vw', opacity: 0.6 }}>PAPER TICKET</div>
        </motion.div>
      ))}
    </motion.div>
  );
}

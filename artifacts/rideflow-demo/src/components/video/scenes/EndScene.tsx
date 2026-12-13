import { motion } from 'framer-motion';
import { C, Hatch } from './shared';

export function EndScene() {
  return (
    <motion.div className="absolute inset-0 overflow-hidden flex flex-col items-center justify-center" style={{ background: C.blue }}
      initial={{ x: '100%' }} animate={{ x: 0 }} transition={{ duration: 0.6, ease: [0.7, 0, 0.3, 1] }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      <Hatch />
      <motion.div className="font-display font-extrabold text-white relative" style={{ fontSize: '10vw', letterSpacing: '-0.04em', lineHeight: 1 }}
        initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.4, type: 'spring', stiffness: 120, damping: 14 }}>
        OAU <span style={{ color: C.amber }}>RideFlow</span>
      </motion.div>
      <motion.p className="font-body text-white relative mt-[1.5vw]" style={{ fontSize: '2.4vw' }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1 }}>
        Stop standing in the sun for a bus.
      </motion.p>
      <motion.div className="relative mt-[2.5vw]" style={{ width: '50vw', borderTop: `0.4vw dashed ${C.amber}`, transformOrigin: 'left' }}
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 1.4, duration: 0.8 }} />
      <motion.div className="font-mono font-bold text-white relative mt-[2.5vw]" style={{ fontSize: '2.6vw' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9 }}>
        rideflow.replit.app
      </motion.div>
      <motion.div className="font-mono relative mt-[1vw]" style={{ fontSize: '1.2vw', color: 'rgba(255,255,255,0.75)', letterSpacing: '0.2em' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.3 }}>
        GDG OAU × NOVAC BUILDERS JAM 2026
      </motion.div>
    </motion.div>
  );
}

import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { C, Chip, Kicker, Phone, QR } from './shared';

export function QueueScene() {
  const [present, setPresent] = useState(false);
  const [seed, setSeed] = useState(3);
  const [pos, setPos] = useState(23);
  useSceneTimer([
    { time: 2600, callback: () => setPresent(true) },
    { time: 3800, callback: () => { setSeed(7); setPos(14); } },
    { time: 5000, callback: () => { setSeed(11); setPos(7); } },
  ]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ background: C.surface }}
      initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ duration: 0.6, ease: [0.7, 0, 0.3, 1] }}
      exit={{ y: '-100%', transition: { duration: 0.6, ease: [0.7, 0, 0.3, 1] } }}>
      <motion.div className="absolute left-[10vw] top-[6vh]" initial={{ x: '30vw', rotate: 6 }} animate={{ x: 0, rotate: -3 }} transition={{ delay: 0.2, type: 'spring', stiffness: 80, damping: 15 }}>
        <Phone>
          <div className="px-[1.4vw] pt-[2vw] font-body" style={{ color: C.ink }}>
            <div style={{ fontSize: '0.9vw', opacity: 0.6 }}>Route · Main Gate → Campus</div>
            <div className="mt-[0.8vw]"><Chip label={present ? 'PRESENT' : 'WAITING_REMOTE'} color={present ? C.green : C.blue} /></div>
            <div className="mt-[1.4vw] flex items-end gap-[0.6vw]">
              <motion.span key={pos} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="font-display font-extrabold" style={{ fontSize: '5.5vw', lineHeight: 1 }}>#{pos}</motion.span>
              <span style={{ fontSize: '1vw', opacity: 0.6, paddingBottom: '0.6vw' }}>in line</span>
            </div>
            <div style={{ fontSize: '1.1vw' }}>Est. wait <b>8–14 min</b></div>
            <motion.div className="mt-[1.4vw] rounded-[1vw] flex flex-col items-center p-[1vw]" style={{ background: '#fff', border: '1px solid #e2e8f0' }}
              animate={{ opacity: present ? 1 : 0.25 }}>
              <motion.div key={seed} initial={{ rotateY: 90 }} animate={{ rotateY: 0 }} transition={{ duration: 0.35 }}><QR seed={seed} size="13vw" /></motion.div>
              <div className="font-mono" style={{ fontSize: '0.8vw', opacity: 0.6, marginTop: '0.5vw' }}>HMAC · rotates every few seconds</div>
            </motion.div>
          </div>
        </Phone>
      </motion.div>
      <div className="absolute left-[42vw] top-[22vh] w-[50vw]">
        <Kicker n="02" text="Queue remotely" />
        <motion.h2 className="font-display font-extrabold leading-[0.98] mt-[1.5vw]" style={{ fontSize: '5.6vw', color: C.ink, letterSpacing: '-0.03em' }}
          initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}>Hold your place<br />from the hostel.</motion.h2>
        <motion.p className="font-body mt-[2vw]" style={{ fontSize: '1.8vw', color: '#334155' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
          Honest wait ranges. Check in at the stop with a signed QR —
        </motion.p>
        <motion.p className="font-display font-bold mt-[0.5vw]" style={{ fontSize: '2.2vw', color: C.blue }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: present ? 1 : 0, x: present ? 0 : -20 }}>
          order set by server timestamp.
        </motion.p>
      </div>
    </motion.div>
  );
}

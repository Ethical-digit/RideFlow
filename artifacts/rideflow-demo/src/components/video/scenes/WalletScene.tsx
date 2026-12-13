import { motion } from 'framer-motion';
import { useState } from 'react';
import { useSceneTimer } from '@/lib/video';
import { C, Hatch, Kicker, Phone } from './shared';

export function WalletScene() {
  const [step, setStep] = useState(0);
  const [count, setCount] = useState(0);
  useSceneTimer([
    { time: 1700, callback: () => setStep(1) },
    { time: 2500, callback: () => setStep(2) },
    ...[1, 2, 3, 4, 5].map((n) => ({ time: 2700 + n * 220, callback: () => setCount(n) })),
  ]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden" style={{ background: C.blue }}
      initial={{ clipPath: 'inset(0 0 0 100%)' }} animate={{ clipPath: 'inset(0 0 0 0%)' }} transition={{ duration: 0.6, ease: [0.7, 0, 0.3, 1] }}
      exit={{ opacity: 0, transition: { duration: 0.4, delay: 0.3 } }}>
      <Hatch />
      <div className="absolute left-[7vw] top-[24vh] w-[52vw]">
        <Kicker n="01" text="Top up" dark />
        <motion.h2 className="font-display font-extrabold text-white leading-[0.98] mt-[1.5vw]" style={{ fontSize: '6vw', letterSpacing: '-0.03em' }}
          initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 0.6 }}>Buy once.<br />Ride all week.</motion.h2>
        <motion.p className="font-body mt-[2vw]" style={{ fontSize: '1.8vw', color: 'rgba(255,255,255,0.85)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
          1–20 tickets via NOVAC checkout, straight into your digital wallet.
        </motion.p>
      </div>
      <motion.div className="absolute right-[10vw] top-[6vh]" initial={{ x: '40vw', rotate: -10 }} animate={{ x: 0, rotate: 0 }} exit={{ x: '-60vw', transition: { duration: 0.6, ease: [0.7, 0, 0.3, 1] } }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 90, damping: 16 }}>
        <Phone>
          <div className="px-[1.4vw] pt-[2vw] font-body" style={{ color: C.ink }}>
            {step === 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-[1vw] p-[1.2vw]" style={{ background: '#fff', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.9vw', opacity: 0.6 }}>NOVAC Payment</div>
                <div className="font-display font-bold" style={{ fontSize: '1.6vw' }}>5 tickets × ₦100</div>
                <div className="mt-[1vw] rounded-[0.6vw] text-center font-bold text-white" style={{ background: C.blue, padding: '0.8vw', fontSize: '1.1vw' }}>Pay ₦500</div>
              </motion.div>
            )}
            {step >= 1 && (
              <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-[0.6vw] font-bold" style={{ color: C.green, fontSize: '1.2vw' }}>
                <span className="rounded-full text-white flex items-center justify-center" style={{ background: C.green, width: '1.8vw', height: '1.8vw' }}>✓</span> Paid ₦500
              </motion.div>
            )}
            {step >= 2 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-[2vw]">
                <div style={{ fontSize: '0.9vw', opacity: 0.6 }}>Ticket wallet</div>
                <div className="font-display font-extrabold" style={{ fontSize: '7vw', color: C.blue, lineHeight: 1 }}>{count}</div>
                <div className="relative mt-[1vw]" style={{ height: '12vw' }}>
                  {Array.from({ length: count }, (_, i) => (
                    <motion.div key={i} className="absolute left-0 right-0 font-mono font-bold flex justify-between" initial={{ y: 60, opacity: 0 }} animate={{ y: i * 2.1 + 'vw', opacity: 1 }}
                      style={{ background: '#fff7e6', border: `2px dashed ${C.amber}`, padding: '0.5vw 0.8vw', fontSize: '0.9vw', borderRadius: '0.4vw' }}>
                      <span>RIDE TICKET</span><span>₦100</span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </Phone>
      </motion.div>
    </motion.div>
  );
}

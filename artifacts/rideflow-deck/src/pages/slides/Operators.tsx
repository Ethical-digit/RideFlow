export default function Operators() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute left-[6vw] right-[6vw] top-[8vh]"><h2 className="font-display font-bold text-[4.5vw] leading-tight tracking-tight">Race-safe Dispatcher and Conductor tools</h2></div>
      <div className="absolute left-[6vw] w-[40vw] top-[30vh] flex flex-col gap-[4vh]">
        <div><p className="font-display font-bold text-[2.4vw] text-primary">Vehicle Arrived</p><p className="mt-[1vh] text-[2vw] leading-snug">Atomically calls the next N checked-in riders using row locks (no double-calls)</p></div>
        <div><p className="font-display font-bold text-[2.4vw] text-primary">Audit by default</p><p className="mt-[1vh] text-[2vw] leading-snug">Every manual check-in, walk-up, and removal requires a reason in the audit log</p></div>
      </div>
      <div className="absolute left-[50vw] right-[6vw] top-[28vh] bottom-[12vh] flex flex-col gap-[2vh]">
        <p className="text-[2vw] leading-snug">Conductors scan boarding QRs or type 6-character codes</p>
        <div className="flex-1 rounded-[1.2vw] bg-[#16a34a] text-white flex items-center px-[2.4vw]"><span className="font-display font-extrabold text-[4vw] tracking-tight">BOARDED</span></div>
        <div className="flex-1 rounded-[1.2vw] bg-[#dc2626] text-white flex flex-col justify-center px-[2.4vw]"><span className="font-display font-extrabold text-[4vw] tracking-tight leading-none">REJECTED</span><span className="mt-[1vh] text-[1.8vw] text-white/90">Already-used, expired, wrong-route, or insufficient-ticket passes</span></div>
      </div>
      <div className="absolute bottom-[4vh] left-[6vw] right-[6vw] flex justify-between text-[1.5vw] text-muted"><span className="font-display font-bold text-primary">OAU RideFlow</span><span>06 / 08</span></div>
    </div>
  );
}
export default function Fairness() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute left-[6vw] top-[8vh] w-[34vw] bottom-[12vh] flex flex-col justify-between">
        <h2 className="font-display font-bold text-[4.5vw] leading-[1.05] tracking-tight [text-wrap:balance]">Designed for fairness and inclusion</h2>
        <div className="border-l-[0.6vw] border-accent pl-[1.6vw]"><p className="font-display font-extrabold text-[3vw] text-primary leading-tight">No line-jumping from hostels.</p></div>
      </div>
      <div className="absolute left-[44vw] right-[6vw] top-[8vh] bottom-[12vh] grid grid-cols-2 gap-[2vw]">
        <div className="bg-primary/8 rounded-[1.2vw] p-[2vw] flex flex-col justify-end"><p className="font-display font-bold text-[1.8vw] text-primary uppercase tracking-[0.08em]">Locked order</p><p className="mt-[1vh] text-[2vw] leading-snug">Queue order is locked to server timestamp at physical check-in</p></div>
        <div className="bg-primary/8 rounded-[1.2vw] p-[2vw] flex flex-col justify-end"><p className="font-display font-bold text-[1.8vw] text-primary uppercase tracking-[0.08em]">Pay on boarding</p><p className="mt-[1vh] text-[2vw] leading-snug">Joining reserves nothing; tickets are deducted only upon boarding</p></div>
        <div className="bg-primary/8 rounded-[1.2vw] p-[2vw] flex flex-col justify-end"><p className="font-display font-bold text-[1.8vw] text-primary uppercase tracking-[0.08em]">Honest waits</p><p className="mt-[1vh] text-[2vw] leading-snug">Honest wait ranges, or 'Estimate unavailable' with fewer than 3 recent departures</p></div>
        <div className="bg-accent rounded-[1.2vw] p-[2vw] flex flex-col justify-end"><p className="font-display font-bold text-[1.8vw] uppercase tracking-[0.08em]">Walk-up access</p><p className="mt-[1vh] text-[2vw] leading-snug">Dispatcher registration keeps students without smartphones in the same queue</p></div>
      </div>
      <div className="absolute bottom-[4vh] left-[6vw] right-[6vw] flex justify-between text-[1.5vw] text-muted"><span className="font-display font-bold text-primary">OAU RideFlow</span><span>04 / 08</span></div>
    </div>
  );
}
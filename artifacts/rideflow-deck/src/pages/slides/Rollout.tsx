export default function Rollout() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute left-0 right-0 top-0 h-[46vh] bg-primary text-white px-[6vw] pt-[8vh]">
        <h2 className="font-display font-extrabold text-[5vw] leading-tight tracking-tight">Verified MVP and rollout path</h2>
        <p className="mt-[2vh] text-[2.2vw] text-white/85">Built, tested, and ready for the campus operator.</p>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[54vh] bottom-[12vh] grid grid-cols-2 gap-[6vw]">
        <div><p className="font-display font-bold text-[1.8vw] uppercase tracking-[0.1em] text-primary">Done</p><p className="mt-[1.6vh] text-[2vw] leading-snug">Live NOVAC test checkout, role guards, and concurrent dispatch/boarding tests all passing</p><p className="mt-[1.6vh] text-[2vw] leading-snug">Sample OAU stops, routes, and vehicles pre-seeded and labelled for demo</p></div>
        <div><p className="font-display font-bold text-[1.8vw] uppercase tracking-[0.1em] text-accent">Next</p><p className="mt-[1.6vh] text-[2vw] leading-snug">Publish to a stable HTTPS URL for live NOVAC webhooks and mobile camera scanning</p><p className="mt-[1.6vh] text-[2vw] leading-snug">Validate real stop names, fares, and fleet counts with the campus operator</p></div>
      </div>
      <div className="absolute bottom-[4vh] left-[6vw] right-[6vw] flex justify-between text-[1.5vw] text-muted"><span className="font-display font-bold text-primary">OAU RideFlow</span><span>08 / 08</span></div>
    </div>
  );
}
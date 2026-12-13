const base = import.meta.env.BASE_URL;
export default function Cover() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-text font-body">
      <img src={`${base}hero-transit.png`} crossOrigin="anonymous" alt="Campus transit stop with mobile boarding pass" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0f172a] via-[#0f172a]/85 to-transparent" />
      <div className="absolute left-[6vw] top-[10vh] bottom-[10vh] w-[52vw] flex flex-col justify-between">
        <div className="flex items-center gap-[1vw]"><div className="w-[2.4vw] h-[2.4vw] rounded-[0.6vw] bg-accent" /><span className="text-[1.6vw] font-semibold text-white/80 tracking-[0.1em] uppercase">GDG OAU x NOVAC Builders Jam Challenge 2026</span></div>
        <div>
          <h1 className="font-display font-extrabold text-[7vw] leading-[0.95] tracking-tight text-white">OAU <span className="text-accent">RideFlow</span></h1>
          <p className="mt-[3vh] text-[2.4vw] leading-snug text-white/85 [text-wrap:pretty]">Digital campus ticketing and fair virtual queues for Obafemi Awolowo University.</p>
        </div>
        <div className="inline-flex self-start items-center gap-[1vw] bg-primary text-white rounded-full px-[2vw] py-[1.4vh] text-[1.8vw] font-medium">Mobile-first web app powered by NOVAC Payment</div>
      </div>
    </div>
  );
}
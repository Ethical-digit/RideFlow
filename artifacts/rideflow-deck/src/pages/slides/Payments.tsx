export default function Payments() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-text font-body text-white">
      <div className="absolute left-[6vw] right-[6vw] top-[8vh] flex items-end justify-between">
        <h2 className="font-display font-bold text-[4.5vw] leading-tight tracking-tight">Bank-grade NOVAC Payment safety</h2>
      </div>
      <div className="absolute left-[6vw] top-[30vh] w-[34vw]">
        <p className="font-display font-extrabold text-[11vw] leading-none text-accent tracking-tight">1×</p>
        <p className="mt-[2vh] text-[2.2vw] text-white/80 leading-snug">Every payment credits exactly once, via unique payment_id</p>
      </div>
      <div className="absolute left-[44vw] right-[6vw] top-[30vh] flex flex-col">
        <p className="py-[2.2vh] border-t border-white/20 text-[2.1vw] leading-snug">Server-side verification on every callback, status poll, and IP-allowlisted webhook</p>
        <p className="py-[2.2vh] border-t border-white/20 text-[2.1vw] leading-snug">Append-only ticket ledger with row-level locks and unique payment_id</p>
        <p className="py-[2.2vh] border-t border-white/20 text-[2.1vw] leading-snug">Strict amount-match check flags mismatches and logs them to the audit trail</p>
        <p className="py-[2.2vh] border-t border-b border-white/20 text-[2.1vw] leading-snug">Hosted checkout keeps all card data off campus servers</p>
      </div>
      <div className="absolute bottom-[4vh] left-[6vw] right-[6vw] flex justify-between text-[1.5vw] text-white/60"><span className="font-display font-bold text-accent">OAU RideFlow</span><span>05 / 08</span></div>
    </div>
  );
}
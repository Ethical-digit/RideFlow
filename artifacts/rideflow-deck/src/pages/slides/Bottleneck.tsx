export default function Bottleneck() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute left-0 top-0 bottom-0 w-[38vw] bg-primary text-white px-[6vw] py-[10vh] flex flex-col justify-between">
        <p className="text-[1.8vw] font-semibold text-accent uppercase tracking-[0.1em]">The problem</p>
        <div><p className="font-display font-extrabold text-[14vw] leading-none tracking-tight">~50</p><p className="text-[2.2vw] mt-[2vh] text-white/85">CNG buses and campus tricycles with zero wait-time visibility</p></div>
      </div>
      <div className="absolute left-[44vw] right-[6vw] top-[10vh] bottom-[12vh] flex flex-col">
        <h2 className="font-display font-bold text-[4vw] leading-tight tracking-tight [text-wrap:balance]">The campus transport bottleneck</h2>
        <div className="mt-[6vh] flex flex-col">
          <div className="py-[2.4vh] border-t border-text/15 flex gap-[2vw]"><span className="font-display font-bold text-[2.2vw] text-accent w-[4vw]">01</span><p className="text-[2.2vw] leading-snug">Gate queues at OAU grow long enough to stretch as far as Mayfair</p></div>
          <div className="py-[2.4vh] border-t border-text/15 flex gap-[2vw]"><span className="font-display font-bold text-[2.2vw] text-accent w-[4vw]">02</span><p className="text-[2.2vw] leading-snug">Paper tickets (NGN 100 each) are sold at fragmented stands across campus</p></div>
          <div className="py-[2.4vh] border-t border-b border-text/15 flex gap-[2vw]"><span className="font-display font-bold text-[2.2vw] text-accent w-[4vw]">03</span><p className="text-[2.2vw] leading-snug">Trips require 1, 2, or 3+ tickets depending on destination</p></div>
        </div>
      </div>
      <div className="absolute bottom-[4vh] left-[44vw] right-[6vw] flex justify-between text-[1.5vw] text-muted"><span className="font-display font-bold text-primary">OAU RideFlow</span><span>02 / 08</span></div>
    </div>
  );
}
export default function Journey() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute left-[6vw] right-[6vw] top-[8vh]">
        <h2 className="font-display font-bold text-[4.5vw] leading-tight tracking-tight">One seamless student journey</h2>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[34vh] h-[0.5vh] bg-primary/20" />
      <div className="absolute left-[6vw] right-[6vw] top-[30vh] grid grid-cols-4 gap-[2.4vw]">
        <div><div className="w-[8vh] h-[8vh] rounded-full bg-primary text-white font-display font-bold text-[2.4vw] flex items-center justify-center">1</div><p className="mt-[1.6vw] font-display font-bold text-[2.4vw] text-primary">Buy</p><p className="mt-[0.8vw] text-[2vw] leading-snug">Buy 1–20 tickets into a digital wallet via NOVAC hosted checkout</p></div>
        <div><div className="w-[8vh] h-[8vh] rounded-full bg-primary text-white font-display font-bold text-[2.4vw] flex items-center justify-center">2</div><p className="mt-[1.6vw] font-display font-bold text-[2.4vw] text-primary">Join</p><p className="mt-[0.8vw] text-[2vw] leading-snug">Join a route queue remotely and see honest wait-time ranges</p></div>
        <div><div className="w-[8vh] h-[8vh] rounded-full bg-primary text-white font-display font-bold text-[2.4vw] flex items-center justify-center">3</div><p className="mt-[1.6vw] font-display font-bold text-[2.4vw] text-primary">Check in</p><p className="mt-[0.8vw] text-[2vw] leading-snug">Check in physically at the stop by scanning a rotating signed QR code</p></div>
        <div><div className="w-[8vh] h-[8vh] rounded-full bg-accent text-text font-display font-bold text-[2.4vw] flex items-center justify-center">4</div><p className="mt-[1.6vw] font-display font-bold text-[2.4vw] text-text">Board</p><p className="mt-[0.8vw] text-[2vw] leading-snug">Receive a live countdown alert and board with a scannable Boarding Pass</p></div>
      </div>
      <div className="absolute bottom-[4vh] left-[6vw] right-[6vw] flex justify-between text-[1.5vw] text-muted"><span className="font-display font-bold text-primary">OAU RideFlow</span><span>03 / 08</span></div>
    </div>
  );
}
export default function Dashboard() {
  return (
    <div className="w-screen h-screen overflow-hidden relative bg-bg font-body text-text">
      <div className="absolute left-[6vw] right-[6vw] top-[8vh]"><h2 className="font-display font-bold text-[4.5vw] leading-tight tracking-tight">Live operator dashboard and control</h2></div>
      <div className="absolute left-[6vw] right-[6vw] top-[27vh] grid grid-cols-4 bg-primary text-white rounded-[1.2vw]">
        <div className="p-[2vw] border-r border-white/20"><p className="font-display font-extrabold text-[3vw]">Waiting</p><p className="text-[1.6vw] text-white/75">live count</p></div>
        <div className="p-[2vw] border-r border-white/20"><p className="font-display font-extrabold text-[3vw]">Checked-In</p><p className="text-[1.6vw] text-white/75">live count</p></div>
        <div className="p-[2vw] border-r border-white/20"><p className="font-display font-extrabold text-[3vw]">Called</p><p className="text-[1.6vw] text-white/75">live count</p></div>
        <div className="p-[2vw]"><p className="font-display font-extrabold text-[3vw] text-accent">Boarded</p><p className="text-[1.6vw] text-white/75">today</p></div>
      </div>
      <div className="absolute left-[6vw] right-[6vw] top-[52vh] grid grid-cols-3 gap-[2.4vw]">
        <div className="border-t-[0.4vh] border-accent pt-[2vh]"><p className="font-display font-bold text-[2.2vw]">Revenue view</p><p className="mt-[1vh] text-[2vw] leading-snug">NOVAC tickets sold, daily NGN revenue, average wait, hourly boardings chart</p></div>
        <div className="border-t-[0.4vh] border-accent pt-[2vh]"><p className="font-display font-bold text-[2.2vw]">Admin CRUD</p><p className="mt-[1vh] text-[2vw] leading-snug">Stops with printable rotating QRs, routes, fares, vehicles, settings</p></div>
        <div className="border-t-[0.4vh] border-accent pt-[2vh]"><p className="font-display font-bold text-[2.2vw]">Exports and logs</p><p className="mt-[1vh] text-[2vw] leading-snug">One-click CSV boardings export; searchable Payments and Audit logs</p></div>
      </div>
      <div className="absolute bottom-[4vh] left-[6vw] right-[6vw] flex justify-between text-[1.5vw] text-muted"><span className="font-display font-bold text-primary">OAU RideFlow</span><span>07 / 08</span></div>
    </div>
  );
}
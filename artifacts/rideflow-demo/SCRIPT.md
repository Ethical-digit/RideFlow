# OAU RideFlow — Demo Film (16:9, 36.0 s)

Treatment
- Promise: the campus bus queue moves into your pocket — fair, timestamped, scannable.
- Identity: deep blue #1a56db field with diagonal hatch (from the live app), amber #f59e0b for "called", green #10b981 boarded, red #ef4444 rejected, ink #0f172a, surface #f8fafc. Plus Jakarta Sans display, Inter body, JetBrains Mono for codes.
- Hero: the RideFlow phone + the paper-ticket-style Boarding Pass.
- Motion: (1) queue-line of rider dots that collapses into a phone, (2) status-chip state machine morphs WAITING_REMOTE → PRESENT → CALLED → BOARDED, (3) colour-field wipes carrying the phone across cuts.
- Arc: frustration (sun, Mayfair line) → calm control (wallet, queue) → urgency (amber countdown) → operator power (dispatch/scan/admin) → lockup.
- Payoff: final lockup on blue hatch with amber dashed "ticket tear" rule, live URL.

## Shots (cuts snapped to measured onsets: 5.10, 11.55, 18.05, 24.45, 31.05)
1. hook 0–5.10. Surface bg. 0.2s "The queue at the gate" types in huge; 0.9s 60 rider dots stream left→right across the frame into a long snaking line; 1.8s label pin "MAYFAIR" drops at far end; 2.6s paper tickets "NGN 100" flutter down x3; 3.6s headline swaps to "stretches to Mayfair." in amber underline. Exit: blue field wipes from right carrying dots into it.
2. wallet 5.10–11.55. Blue hatch bg. Phone slides in right, rotated -8° settling to 0. Left: kicker "01 · Top up", headline "Buy once. Ride all week." Phone: NOVAC checkout card → 1.6s "Paid ₦500" green check → 2.4s wallet odometer 0→5 tickets, ticket stubs stack. Exit: phone pushes left as next scene's surface wipes in.
3. queue 11.55–18.05. Surface bg. Phone center-left; right copy "02 · Join from the hostel". Chip WAITING_REMOTE, wait range "8–14 min", position 23. 2.6s chip morphs to PRESENT, rotating HMAC QR redraws twice (every 1.2s), caption "Order set by server timestamp". Position drops 23→7.
4. called 18.05–24.45. Amber flood from top. Huge countdown 01:59→01:54 ticking each second; chip CALLED; boarding pass (ticket with perforation) slides up with code K7Q4XM and QR. Copy "03 · You're called. Walk up, board."
5. staff 24.45–31.05. Ink bg, three panels slide in staggered: Dispatcher "Vehicle Arrived" → "Called next 18" (atomic, no double-calls); Conductor scanner flashes green BOARDED −2 tickets at 1.6s, red REJECTED at 3.4s; Admin stats count up (tickets 1,284, ₦128,400, boardings bar chart grows). Headline "Gate staff see the same truth."
6. end 31.05–36.0. Blue hatch, logo "OAU RideFlow" scales in, tagline "Stop standing in the sun for a bus.", amber dashed rule draws, URL rideflow.replit.app, footer "GDG OAU × NOVAC Builders Jam 2026". Holds; loops to scene 1 surface.

## Audio spec
- Runtime: 36 s
- Music: afro-house electronic, 118 BPM, onsets every ~0.5 s; cuts placed on onsets above.
- Playback file: bg_music.mp3 (no VO/SFX requested)

import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { CameraOff } from "lucide-react";

export function QrScanner({ onResult, id = "qr-reader" }: { onResult: (text: string) => void; id?: string }) {
  const cbRef = useRef(onResult);
  cbRef.current = onResult;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const scanner = new Html5Qrcode(id, { verbose: false } as never);
    let running = false;
    let done = false;
    scanner
      .start(
        { facingMode: "environment" },
        { fps: 8, qrbox: { width: 230, height: 230 } },
        (text) => {
          if (done) return;
          done = true;
          cbRef.current(text);
        },
        () => {},
      )
      .then(() => { running = true; })
      .catch(() => setError("Camera unavailable. Allow camera access or use the code entry below."));
    return () => {
      if (running) scanner.stop().then(() => scanner.clear()).catch(() => {});
    };
  }, [id]);

  return (
    <div className="overflow-hidden rounded-2xl bg-slate-900">
      {error ? (
        <div className="flex flex-col items-center gap-2 p-8 text-center text-slate-200" data-testid="text-camera-error">
          <CameraOff size={28} />
          <p className="text-sm">{error}</p>
        </div>
      ) : null}
      <div id={id} className={error ? "hidden" : "min-h-[260px]"} />
    </div>
  );
}

import { useEffect } from 'react';
import { GestryEyes } from './GestryEyes';

interface PeekGuardCurtainProps {
  open: boolean;
  faceCount: number;
  peekDirection: number;
  isSimulation: boolean;
  onDismiss: () => void;
  onDisablePeekGuard: () => void;
}

export function PeekGuardCurtain({
  open,
  faceCount,
  peekDirection,
  isSimulation,
  onDismiss,
  onDisablePeekGuard,
}: PeekGuardCurtainProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onDismiss]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="peek-guard-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0B0A]/96 p-6"
    >
      <div className="w-full max-w-md rounded-[4px] border-2 border-[#FF4D2E] bg-[#141412] shadow-[8px_8px_0px_#000000] p-8 text-center text-[#F5F2EB]">
        <div className="flex justify-center mb-5">
          <GestryEyes mood="peek_alert" peekDirection={peekDirection} size="lg" />
        </div>

        <p className="font-mono-num text-xs font-bold text-[#FF4D2E] tracking-wider">
          PEEK GUARD // PRIVACY LOCK
        </p>
        <h2 id="peek-guard-title" className="mt-2 text-2xl font-extrabold tracking-tight">
          {isSimulation ? 'Simulasi Peek Guard Aktif' : 'Ada Orang Mengintip di Belakangmu'}
        </h2>
        <p className="mt-2.5 text-sm text-[#B5B0A4] leading-relaxed">
          {isSimulation
            ? 'Begitulah cara Gestry mengunci tampilan saat wajah kedua terdeteksi di belakang bahumu.'
            : `Kamera mendeteksi ${faceCount} wajah di depan layar. Konten kerjamu disembunyikan sementara sampai area kembali aman.`}
        </p>

        <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={onDismiss}
            className="brutal-btn-accent min-h-[44px] px-5 py-2.5 rounded-[4px] text-sm font-extrabold cursor-pointer"
          >
            Buka Layar (Esc)
          </button>
          <button
            type="button"
            onClick={onDisablePeekGuard}
            className="brutal-btn min-h-[44px] px-5 py-2.5 rounded-[4px] bg-[#1E1E1B] text-sm font-bold text-[#F5F2EB] cursor-pointer"
          >
            Matikan Peek Guard
          </button>
        </div>
      </div>
    </div>
  );
}

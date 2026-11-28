import { useEffect, useRef } from 'react';
import SignaturePad from 'signature_pad';
import { useLanguage } from '@/context/LanguageContext';
import type { DualSignatures } from '@/types/passport';

export interface SignaturePadOverlayProps {
  readonly isOpen: boolean;
  readonly currentSignatures: DualSignatures;
  readonly onConfirm: (sigs: DualSignatures) => void;
  readonly onClearAllison: () => void;
  readonly onClose: () => void;
}

function initPad(canvas: HTMLCanvasElement | null): SignaturePad | null {
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;

  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  canvas.width = Math.max(1, Math.floor(rect.width * ratio));
  canvas.height = Math.max(1, Math.floor(rect.height * ratio));
  const ctx = canvas.getContext('2d');
  ctx?.scale(ratio, ratio);

  return new SignaturePad(canvas, {
    penColor: '#142642',
    minWidth: 1.5,
    maxWidth: 3.2,
    throttle: 8,
  });
}

export function SignaturePadOverlay({
  isOpen,
  currentSignatures,
  onConfirm,
  onClearAllison,
  onClose,
}: SignaturePadOverlayProps) {
  const { t } = useLanguage();
  const sm = t.signatureModal;

  const allisonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const allisonPadRef = useRef<SignaturePad | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(() => {
      if (!allisonPadRef.current) {
        allisonPadRef.current = initPad(allisonCanvasRef.current);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      allisonPadRef.current?.off();
      allisonPadRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const aPad = allisonPadRef.current;
    const allison =
      aPad && !aPad.isEmpty() ? aPad.toDataURL('image/png') : currentSignatures.allison;
    onConfirm({ marcos: currentSignatures.marcos, allison });
  };

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-0 sm:bottom-16 z-30 mx-auto w-full sm:w-[92%] max-w-xl border-t sm:border border-[#1A1714]/18 bg-[#F7F3E8]/98 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl backdrop-blur-md">
      <div className="mb-4 flex items-start justify-between border-b border-[#1A1714]/12 pb-3">
        <div>
          <p className="font-serif text-xl font-semibold italic text-[#1A1714]">{sm.title}</p>
          <p className="mt-0.5 font-mono text-[10px] tracking-[0.12em] text-[#6B645B] uppercase">
            {sm.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[36px] min-w-[36px] font-mono text-xs text-[#6B645B] hover:text-[#1A1714] cursor-pointer"
        >
          ✕
        </button>
      </div>

      {/* Two-Column Preview: Marcos (Pre-Signed Left) + Allison (Live Interactive Right) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
        {/* Left: Marcos Pre-Signed Preview */}
        <div className="hidden sm:flex sm:col-span-2 flex-col justify-between border border-[#1A1714]/15 bg-[#EFE9DC]/70 p-3">
          <span className="font-mono text-[9px] tracking-[0.14em] text-[#6B645B] uppercase">
            01 · {sm.marcosSignedLabel}
          </span>
          <div className="my-auto py-3 text-center">
            <p className="font-hand text-3xl text-[#142642]">Marcos Xavier</p>
            <div className="mx-4 mt-1 h-px bg-[#142642]/30" />
          </div>
          <span className="font-mono text-[9px] tracking-[0.12em] text-[#5E1B29] uppercase">
            ✓ Tinta registrada
          </span>
        </div>

        {/* Right: Allison Live Touch/Mouse Signature Pad */}
        <div className="sm:col-span-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.14em] text-[#1A1714] uppercase">
              02 · {sm.allisonPromptLabel}
            </span>
            <button
              type="button"
              onClick={() => {
                allisonPadRef.current?.clear();
                onClearAllison();
              }}
              className="font-mono text-[10px] tracking-[0.14em] text-[#E86F2C] uppercase hover:underline cursor-pointer"
            >
              {sm.clear}
            </button>
          </div>
          <div className="relative overflow-hidden border border-[#1A1714]/25 bg-[#FAF7F0]">
            <canvas
              ref={allisonCanvasRef}
              className="h-40 sm:h-32 w-full touch-none cursor-crosshair block"
            />
            <div className="pointer-events-none absolute inset-x-4 bottom-6 border-b border-[#1A1714]/25" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-3 border-t border-[#1A1714]/12 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] px-4 py-1.5 font-mono text-[10px] tracking-[0.18em] text-[#6B645B] uppercase transition hover:text-[#1A1714] cursor-pointer"
        >
          {sm.cancel}
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          className="min-h-[40px] border border-[#5E1B29] bg-[#5E1B29] px-5 py-1.5 font-mono text-[10px] tracking-[0.18em] text-[#F7F3E8] uppercase transition hover:bg-[#7A2336] cursor-pointer"
        >
          {sm.apply}
        </button>
      </div>
    </div>
  );
}

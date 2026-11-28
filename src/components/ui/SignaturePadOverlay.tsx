import { useEffect, useRef, useState } from 'react';
import SignaturePad from 'signature_pad';
import { I18N, type Language } from '@/constants/i18n';
import type { DualSignatures } from '@/types/passport';

export interface SignaturePadOverlayProps {
  readonly language: Language;
  readonly isOpen: boolean;
  readonly currentSignatures: DualSignatures;
  readonly onSave: (sigs: DualSignatures) => void;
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
    penColor: '#102A4C',
    minWidth: 1.4,
    maxWidth: 3.1,
    throttle: 8,
  });
}

export function SignaturePadOverlay({
  language,
  isOpen,
  currentSignatures,
  onSave,
  onClose,
}: SignaturePadOverlayProps) {
  const t = I18N[language].signatureModal;
  const [mobileTab, setMobileTab] = useState<'marcos' | 'allison'>('marcos');

  const marcosCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const allisonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const marcosPadRef = useRef<SignaturePad | null>(null);
  const allisonPadRef = useRef<SignaturePad | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const raf = requestAnimationFrame(() => {
      if (!marcosPadRef.current) {
        marcosPadRef.current = initPad(marcosCanvasRef.current);
      }
      if (!allisonPadRef.current) {
        allisonPadRef.current = initPad(allisonCanvasRef.current);
      }
    });

    return () => cancelAnimationFrame(raf);
  }, [isOpen, mobileTab]);

  useEffect(() => {
    if (!isOpen) {
      marcosPadRef.current?.off();
      allisonPadRef.current?.off();
      marcosPadRef.current = null;
      allisonPadRef.current = null;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApply = () => {
    const mPad = marcosPadRef.current;
    const aPad = allisonPadRef.current;

    const marcos = mPad && !mPad.isEmpty() ? mPad.toDataURL('image/png') : currentSignatures.marcos;
    const allison =
      aPad && !aPad.isEmpty() ? aPad.toDataURL('image/png') : currentSignatures.allison;

    onSave({ marcos, allison });
    onClose();
  };

  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-0 sm:bottom-20 z-30 mx-auto w-full sm:w-[92%] max-w-2xl border-t sm:border border-[#1A1714]/15 bg-[#F4EFE6]/98 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 shadow-2xl backdrop-blur-md">
      <div className="mb-4 flex items-start justify-between border-b border-[#1A1714]/12 pb-3">
        <div>
          <p className="font-serif text-lg font-semibold text-[#1A1714]">{t.title}</p>
          <p className="mt-0.5 font-mono text-[10px] tracking-[0.14em] text-[#6B645B] uppercase">
            {t.subtitle}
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

      {/* Mobile Hairline Tabs */}
      <div className="mb-4 flex gap-5 border-b border-[#1A1714]/12 sm:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('marcos')}
          className={`pb-2 font-mono text-[11px] tracking-[0.16em] uppercase cursor-pointer ${
            mobileTab === 'marcos'
              ? 'border-b border-[#1A1714] text-[#1A1714] font-medium'
              : 'text-[#6B645B]'
          }`}
        >
          01 · Marcos
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('allison')}
          className={`pb-2 font-mono text-[11px] tracking-[0.16em] uppercase cursor-pointer ${
            mobileTab === 'allison'
              ? 'border-b border-[#1A1714] text-[#1A1714] font-medium'
              : 'text-[#6B645B]'
          }`}
        >
          02 · Allison
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Marcos Signature Field */}
        <div className={mobileTab === 'marcos' ? 'block' : 'hidden sm:block'}>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#1A1714] uppercase">
              01 · Marcos da Silva Xavier
            </span>
            <button
              type="button"
              onClick={() => {
                marcosPadRef.current?.clear();
                onSave({ ...currentSignatures, marcos: null });
              }}
              className="font-mono text-[10px] tracking-[0.14em] text-[#E86F2C] uppercase hover:underline cursor-pointer"
            >
              {t.clear}
            </button>
          </div>
          <div className="relative overflow-hidden border border-[#1A1714]/20 bg-[#FAF7F0]">
            <canvas
              ref={marcosCanvasRef}
              className="h-40 sm:h-28 w-full touch-none cursor-crosshair block"
            />
            <div className="pointer-events-none absolute inset-x-4 bottom-6 border-b border-[#1A1714]/25" />
          </div>
        </div>

        {/* Allison Signature Field */}
        <div className={mobileTab === 'allison' ? 'block' : 'hidden sm:block'}>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#1A1714] uppercase">
              02 · Allison Pamela Ardon Segura
            </span>
            <button
              type="button"
              onClick={() => {
                allisonPadRef.current?.clear();
                onSave({ ...currentSignatures, allison: null });
              }}
              className="font-mono text-[10px] tracking-[0.14em] text-[#E86F2C] uppercase hover:underline cursor-pointer"
            >
              {t.clear}
            </button>
          </div>
          <div className="relative overflow-hidden border border-[#1A1714]/20 bg-[#FAF7F0]">
            <canvas
              ref={allisonCanvasRef}
              className="h-40 sm:h-28 w-full touch-none cursor-crosshair block"
            />
            <div className="pointer-events-none absolute inset-x-4 bottom-6 border-b border-[#1A1714]/25" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-3 border-t border-[#1A1714]/12 pt-4">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] px-4 py-1.5 font-mono text-[10px] tracking-[0.2em] text-[#6B645B] uppercase transition hover:text-[#1A1714] cursor-pointer"
        >
          {t.cancel}
        </button>
        <button
          type="button"
          onClick={handleApply}
          className="min-h-[40px] border border-[#1A1714] bg-[#1A1714] px-5 py-1.5 font-mono text-[10px] tracking-[0.2em] text-[#F4EFE6] uppercase transition hover:bg-[#102A4C] hover:border-[#102A4C] cursor-pointer"
        >
          {t.apply}
        </button>
      </div>
    </div>
  );
}

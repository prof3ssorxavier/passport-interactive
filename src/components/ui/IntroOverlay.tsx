import { useEffect } from 'react';
import { useProgress } from '@react-three/drei';
import { preloadDeskModels } from '@/components/canvas/CustomGlbProp';
import type { Language } from '@/constants/i18n';
import { assetUrl } from '@/utils/assetUrl';

export interface IntroOverlayProps {
  readonly isVisible: boolean;
  readonly isReady: boolean;
  readonly onSelectLanguage: (lang: Language) => void;
}

export function IntroOverlay({ isVisible, isReady, onSelectLanguage }: IntroOverlayProps) {
  const { progress, active } = useProgress();

  useEffect(() => {
    preloadDeskModels();
  }, []);

  const canEnter = isReady && !active;
  const pct = canEnter ? 100 : Math.min(96, Math.max(12, Math.round(progress)));

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#151210]/96 p-6 backdrop-blur-md transition-opacity duration-700 ${
        isVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="w-full max-w-md border border-[#C9A84C]/25 bg-[#1B1815] p-8 sm:p-11 text-center shadow-2xl">
        <img
          src={assetUrl('assets/coat-of-arms-gold.png')}
          alt="Republic of Tangerines"
          className="mx-auto mb-6 h-24 w-24 object-contain opacity-95"
        />

        <p className="font-mono text-[10px] tracking-[0.32em] text-[#C9A84C]/85 uppercase">
          ARCHIVE NO. MA060826 · 06.08.2026
        </p>

        <h1 className="mt-4 font-serif text-3xl sm:text-4xl font-normal italic tracking-wide text-[#F4EFE6]">
          Welcome to our pass of life
        </h1>

        <div className="mx-auto my-6 h-px w-12 bg-[#C9A84C]/40" />

        <p className="font-mono text-[10px] tracking-[0.22em] text-[#F4EFE6]/55 uppercase">
          Selecione o idioma · Elige tu idioma
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!canEnter}
            onClick={() => onSelectLanguage('pt')}
            className="group flex min-h-[72px] flex-col items-center justify-center gap-1 border border-[#F4EFE6]/20 bg-transparent px-4 py-3 text-[#F4EFE6] transition hover:border-[#C9A84C] hover:bg-[#C9A84C]/10 cursor-pointer disabled:opacity-40 disabled:cursor-wait"
          >
            <span className="font-serif text-lg tracking-wide text-[#F4EFE6] group-hover:text-[#F5DF89]">
              Português
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] text-[#F4EFE6]/50 uppercase">
              Brasil
            </span>
          </button>

          <button
            type="button"
            disabled={!canEnter}
            onClick={() => onSelectLanguage('es')}
            className="group flex min-h-[72px] flex-col items-center justify-center gap-1 border border-[#F4EFE6]/20 bg-transparent px-4 py-3 text-[#F4EFE6] transition hover:border-[#C9A84C] hover:bg-[#C9A84C]/10 cursor-pointer disabled:opacity-40 disabled:cursor-wait"
          >
            <span className="font-serif text-lg tracking-wide text-[#F4EFE6] group-hover:text-[#F5DF89]">
              Español
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] text-[#F4EFE6]/50 uppercase">
              Honduras
            </span>
          </button>
        </div>

        {/* Hairline Progress Rule */}
        <div className="mt-7">
          <div className="h-px w-full overflow-hidden bg-[#F4EFE6]/12">
            <div
              className="h-full bg-[#C9A84C] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2.5 font-mono text-[10px] tracking-[0.2em] text-[#F4EFE6]/45 uppercase">
            {canEnter ? 'Ready · Pronto · Listo' : `Loading ${pct}%`}
          </p>
        </div>
      </div>
    </div>
  );
}

import type { CrestStoryTopic } from '@/constants/i18n';
import { useLanguage } from '@/context/LanguageContext';
import type { PageIndex } from '@/types/passport';

export interface HudControlsProps {
  readonly currentPage: PageIndex;
  readonly isSigning: boolean;
  readonly isValidated: boolean;
  readonly isRadioPlaying: boolean;
  readonly activePolaroid: 1 | 2 | null;
  readonly stampBlockedNotice: boolean;
  readonly hasInteracted: boolean;
  readonly canGoPrev: boolean;
  readonly canGoNext: boolean;
  readonly onGoToPage: (page: PageIndex) => void;
  readonly onPrevPage: () => void;
  readonly onNextPage: () => void;
  readonly onToggleRadio: () => void;
  readonly onClosePolaroid: () => void;
  readonly onOpenCrestStory: (topic: CrestStoryTopic) => void;
}

export function HudControls({
  currentPage,
  isSigning,
  isValidated,
  isRadioPlaying,
  activePolaroid,
  stampBlockedNotice,
  hasInteracted,
  canGoPrev,
  canGoNext,
  onGoToPage,
  onPrevPage,
  onNextPage,
  onToggleRadio,
  onClosePolaroid,
  onOpenCrestStory,
}: HudControlsProps) {
  const { language, setLanguage, t } = useLanguage();
  const activeMeta = t.pages[currentPage] ?? t.pages[0];

  // Contextual low-opacity italic serif / handwritten whisper
  let whisperHint: string | null = null;
  if (stampBlockedNotice) {
    whisperHint = t.diegeticHints.stampLockedHint;
  } else if (activePolaroid !== null) {
    whisperHint = `${t.diegeticHints.polaroidFlip} · ${t.diegeticHints.polaroidClose}`;
  } else if (currentPage === 1 && !isSigning && !isValidated) {
    whisperHint = t.diegeticHints.signPrompt;
  } else if (!hasInteracted) {
    whisperHint = t.diegeticHints.openCover;
  }

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-7">
      {/* Whisper-Quiet Top Bar: Country Title, Optional Radio Status & Discreet PT/ES Switch */}
      <header className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex flex-col">
          <span className="font-serif text-sm sm:text-base italic tracking-[0.06em] text-[#F4EFE6]/70">
            {t.countryName}
          </span>
          {isRadioPlaying ? (
            <button
              type="button"
              onClick={onToggleRadio}
              className="mt-1 flex items-center gap-1.5 text-left font-hand text-base text-[#FFB36B]/85 transition hover:text-[#FFD6A5] cursor-pointer"
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#FFB36B] animate-pulse" />
              <span>{t.diegeticHints.radioPlaying}</span>
            </button>
          ) : null}
        </div>

        <nav className="pointer-events-auto flex items-center gap-4 sm:gap-5">
          {currentPage === 0 && activePolaroid === null ? (
            <button
              type="button"
              onClick={() => onOpenCrestStory('colibri')}
              className="min-h-[34px] font-serif text-sm italic text-[#F4EFE6]/60 transition hover:text-[#F4EFE6] cursor-pointer"
            >
              {t.crestStoryButton}
            </button>
          ) : null}

          {activePolaroid !== null ? (
            <button
              type="button"
              onClick={onClosePolaroid}
              className="min-h-[34px] font-serif text-sm italic text-[#F4EFE6]/80 transition hover:text-white cursor-pointer"
            >
              ✕ {t.crestStory.close}
            </button>
          ) : null}

          {/* Discreet Corner PT / ES Toggle */}
          <div className="flex items-center gap-1.5 border-l border-[#F4EFE6]/15 pl-3.5 font-mono text-[10px] tracking-[0.2em]">
            <button
              type="button"
              onClick={() => setLanguage('pt')}
              className={`min-h-[32px] transition cursor-pointer ${
                language === 'pt' ? 'text-[#D4AF37]' : 'text-[#F4EFE6]/40 hover:text-[#F4EFE6]/80'
              }`}
            >
              PT
            </button>
            <span className="text-[#F4EFE6]/20">/</span>
            <button
              type="button"
              onClick={() => setLanguage('es')}
              className={`min-h-[32px] transition cursor-pointer ${
                language === 'es' ? 'text-[#D4AF37]' : 'text-[#F4EFE6]/40 hover:text-[#F4EFE6]/80'
              }`}
            >
              ES
            </button>
          </div>
        </nav>
      </header>

      {/* Whisper-Quiet Bottom Diegetic Prompts & Minimal Page Dots */}
      <footer className="flex flex-col items-center gap-2.5">
        {whisperHint ? (
          <p
            className={`max-w-md text-center font-serif text-sm sm:text-base italic transition-opacity duration-500 ${
              stampBlockedNotice ? 'text-[#FFB36B]' : 'text-[#F4EFE6]/70'
            }`}
          >
            {whisperHint}
          </p>
        ) : null}

        {activePolaroid === null && !isSigning ? (
          <div className="pointer-events-auto flex items-center gap-4">
            <button
              type="button"
              onClick={onPrevPage}
              disabled={!canGoPrev}
              aria-label={t.prevButton}
              className="min-h-[40px] min-w-[36px] font-serif text-base text-[#F4EFE6]/55 transition hover:text-[#D4AF37] disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer"
            >
              ←
            </button>

            <div className="flex items-center gap-3">
              {t.pages.map((page) => {
                const isActive = page.index === currentPage;
                return (
                  <button
                    key={page.index}
                    type="button"
                    onClick={() => onGoToPage(page.index)}
                    aria-label={page.label}
                    className={`group flex min-h-[36px] items-center gap-1.5 px-1 transition cursor-pointer ${
                      isActive ? 'text-[#F4EFE6]/90' : 'text-[#F4EFE6]/35 hover:text-[#F4EFE6]/70'
                    }`}
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        isActive ? 'w-5 bg-[#D4AF37]' : 'w-1.5 bg-[#F4EFE6]/35 group-hover:bg-[#F4EFE6]/65'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {canGoNext ? (
              <button
                type="button"
                onClick={onNextPage}
                aria-label={t.nextButton}
                className="min-h-[40px] min-w-[36px] font-serif text-base text-[#F4EFE6]/55 transition hover:text-[#D4AF37] cursor-pointer"
              >
                →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onGoToPage(0)}
                aria-label={t.closePassportButton}
                className="min-h-[36px] rounded-full border border-[#D4AF37]/45 bg-[#1B1612]/65 px-3.5 py-1 font-serif text-xs sm:text-sm italic text-[#F4EFE6]/90 backdrop-blur-sm transition hover:border-[#D4AF37] hover:text-[#D4AF37] cursor-pointer"
              >
                {t.closePassportButton} ↺
              </button>
            )}
          </div>
        ) : null}

        {activeMeta && activePolaroid === null && !isSigning ? (
          <span className="font-hand text-sm tracking-[0.04em] text-[#F4EFE6]/45">
            {activeMeta.label}
          </span>
        ) : null}
      </footer>
    </div>
  );
}

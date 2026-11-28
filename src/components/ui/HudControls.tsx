import { I18N, type CrestStoryTopic, type Language } from '@/constants/i18n';
import { PASSPORT_ID } from '@/constants/tokens';
import type { PageIndex } from '@/types/passport';

export interface HudControlsProps {
  readonly language: Language;
  readonly currentPage: PageIndex;
  readonly isSigning: boolean;
  readonly isInspecting: boolean;
  readonly canGoPrev: boolean;
  readonly canGoNext: boolean;
  readonly onChangeLanguage: (lang: Language) => void;
  readonly onGoToPage: (page: PageIndex) => void;
  readonly onPrevPage: () => void;
  readonly onNextPage: () => void;
  readonly onToggleSigning: () => void;
  readonly onToggleInspecting: () => void;
  readonly onOpenCrestStory: (topic: CrestStoryTopic) => void;
}

export function HudControls({
  language,
  currentPage,
  isSigning,
  isInspecting,
  canGoPrev,
  canGoNext,
  onChangeLanguage,
  onGoToPage,
  onPrevPage,
  onNextPage,
  onToggleSigning,
  onToggleInspecting,
  onOpenCrestStory,
}: HudControlsProps) {
  const t = I18N[language];
  const activeMeta = t.pages[currentPage] ?? t.pages[0];

  return (
    <div className="pointer-events-none fixed inset-0 flex flex-col justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-7">
      {/* Whisper-Quiet Editorial Top Masthead */}
      <header className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto">
          <p className="font-serif text-base sm:text-lg font-medium tracking-[0.14em] text-[#F4EFE6]/95 uppercase leading-none">
            <span className="hidden sm:inline">{t.countryName}</span>
            <span className="sm:hidden">Tangerinas</span>
          </p>
          <p className="mt-1 font-mono text-[10px] tracking-[0.22em] text-[#C9A84C]/85 uppercase">
            NO. {PASSPORT_ID}
          </p>
        </div>

        <nav className="pointer-events-auto flex flex-wrap items-center justify-end gap-4 sm:gap-6">
          {currentPage === 0 ? (
            <button
              type="button"
              onClick={() => onOpenCrestStory('colibri')}
              className="min-h-[36px] border-b border-transparent pb-0.5 font-mono text-[10px] sm:text-[11px] tracking-[0.18em] text-[#F4EFE6]/80 uppercase transition hover:border-[#C9A84C] hover:text-[#F4EFE6] cursor-pointer"
            >
              {language === 'pt' ? 'Brasão' : 'Escudo'}
            </button>
          ) : null}

          {currentPage === 1 ? (
            <button
              type="button"
              onClick={onToggleSigning}
              className={`min-h-[36px] border-b pb-0.5 font-mono text-[10px] sm:text-[11px] tracking-[0.18em] uppercase transition cursor-pointer ${
                isSigning
                  ? 'border-[#E86F2C] text-[#E86F2C]'
                  : 'border-[#C9A84C]/60 text-[#F4EFE6]/90 hover:border-[#C9A84C] hover:text-white'
              }`}
            >
              {isSigning ? t.signingActiveButton : t.signButton}
            </button>
          ) : null}

          <button
            type="button"
            disabled={isSigning}
            onClick={onToggleInspecting}
            className={`min-h-[36px] border-b pb-0.5 font-mono text-[10px] sm:text-[11px] tracking-[0.18em] uppercase transition cursor-pointer disabled:opacity-35 ${
              isInspecting
                ? 'border-[#C9A84C] text-[#C9A84C]'
                : 'border-transparent text-[#F4EFE6]/80 hover:border-[#F4EFE6]/60 hover:text-white'
            }`}
          >
            {isInspecting ? t.restOnDeskButton : t.inspectButton}
          </button>

          {/* Minimalist Language Divider Toggle */}
          <div className="flex items-center gap-1.5 border-l border-[#F4EFE6]/20 pl-4 font-mono text-[10px] tracking-[0.2em]">
            <button
              type="button"
              onClick={() => onChangeLanguage('pt')}
              className={`min-h-[32px] transition cursor-pointer ${
                language === 'pt' ? 'text-[#C9A84C]' : 'text-[#F4EFE6]/45 hover:text-[#F4EFE6]'
              }`}
            >
              PT
            </button>
            <span className="text-[#F4EFE6]/25">/</span>
            <button
              type="button"
              onClick={() => onChangeLanguage('es')}
              className={`min-h-[32px] transition cursor-pointer ${
                language === 'es' ? 'text-[#C9A84C]' : 'text-[#F4EFE6]/45 hover:text-[#F4EFE6]'
              }`}
            >
              ES
            </button>
          </div>
        </nav>
      </header>

      {/* Architectural Editorial Bottom Page Ruler */}
      <footer className="flex flex-col items-center gap-3">
        {activeMeta ? (
          <div className="flex items-center gap-3 font-mono text-[10px] tracking-[0.22em] text-[#F4EFE6]/70 uppercase">
            <span className="text-[#C9A84C]">0{currentPage} / 03</span>
            <span className="h-px w-5 bg-[#F4EFE6]/25" />
            <span className="text-[#F4EFE6]/90">{activeMeta.label}</span>
          </div>
        ) : null}

        <div className="pointer-events-auto flex w-full max-w-md items-center justify-between border-t border-[#F4EFE6]/18 pt-2.5">
          <button
            type="button"
            onClick={onPrevPage}
            disabled={!canGoPrev || isSigning}
            aria-label={t.prevButton}
            className="min-h-[44px] px-2 font-mono text-[11px] tracking-[0.16em] text-[#F4EFE6]/75 uppercase transition hover:text-[#C9A84C] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
          >
            ←
          </button>

          <div className="flex flex-1 items-center justify-around px-2">
            {t.pages.map((page) => {
              const isActive = page.index === currentPage;
              return (
                <button
                  key={page.index}
                  type="button"
                  disabled={isSigning}
                  onClick={() => onGoToPage(page.index)}
                  className={`relative flex min-h-[44px] flex-col items-center justify-center px-2 font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase transition cursor-pointer disabled:opacity-35 ${
                    isActive ? 'text-[#F4EFE6]' : 'text-[#F4EFE6]/45 hover:text-[#F4EFE6]/80'
                  }`}
                >
                  <span>{page.shortLabel}</span>
                  <span
                    className={`mt-1.5 h-px transition-all duration-300 ${
                      isActive ? 'w-full bg-[#C9A84C]' : 'w-0 bg-transparent'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onNextPage}
            disabled={!canGoNext || isSigning}
            aria-label={t.nextButton}
            className="min-h-[44px] px-2 font-mono text-[11px] tracking-[0.16em] text-[#F4EFE6]/75 uppercase transition hover:text-[#C9A84C] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
          >
            →
          </button>
        </div>
      </footer>
    </div>
  );
}

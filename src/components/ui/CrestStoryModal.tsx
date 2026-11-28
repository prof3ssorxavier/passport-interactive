import { I18N, type CrestStoryTopic, type Language } from '@/constants/i18n';
import { assetUrl } from '@/utils/assetUrl';

export interface CrestStoryModalProps {
  readonly language: Language;
  readonly activeTopic: CrestStoryTopic | null;
  readonly onSelectTopic: (topic: CrestStoryTopic) => void;
  readonly onClose: () => void;
}

export function CrestStoryModal({
  language,
  activeTopic,
  onSelectTopic,
  onClose,
}: CrestStoryModalProps) {
  if (!activeTopic) return null;

  const t = I18N[language].crestStory;
  const content = activeTopic === 'colibri' ? t.colibri : t.tangerine;

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#12100E]/65 p-5 backdrop-blur-sm">
      <div className="w-full max-w-lg border border-[#1A1714]/15 bg-[#F4EFE6] p-7 sm:p-9 text-[#1A1714] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#1A1714]/12 pb-5">
          <div className="flex items-center gap-3.5">
            <img
              src={assetUrl('assets/coat-of-arms-color.png')}
              alt="Coat of Arms"
              className="h-12 w-12 object-contain"
            />
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1A1714]">{t.title}</h2>
              <p className="mt-0.5 font-mono text-[10px] tracking-[0.18em] text-[#6B645B] uppercase">
                {t.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] font-mono text-xs text-[#6B645B] hover:text-[#1A1714] cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Hairline Archival Tabs */}
        <div className="mt-5 flex gap-6 border-b border-[#1A1714]/12">
          <button
            type="button"
            onClick={() => onSelectTopic('colibri')}
            className={`pb-2.5 font-mono text-[11px] tracking-[0.18em] uppercase transition cursor-pointer ${
              activeTopic === 'colibri'
                ? 'border-b border-[#102A4C] text-[#102A4C] font-medium'
                : 'text-[#6B645B] hover:text-[#1A1714]'
            }`}
          >
            01 · {t.colibri.tab}
          </button>
          <button
            type="button"
            onClick={() => onSelectTopic('tangerine')}
            className={`pb-2.5 font-mono text-[11px] tracking-[0.18em] uppercase transition cursor-pointer ${
              activeTopic === 'tangerine'
                ? 'border-b border-[#E86F2C] text-[#E86F2C] font-medium'
                : 'text-[#6B645B] hover:text-[#1A1714]'
            }`}
          >
            02 · {t.tangerine.tab}
          </button>
        </div>

        {/* Story Body */}
        <div className="py-6">
          <h3 className="font-serif text-2xl font-normal italic text-[#1A1714]">
            {content.heading}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-[#3A352F]">{content.body}</p>
        </div>

        <div className="flex items-center justify-between border-t border-[#1A1714]/12 pt-4">
          <span className="font-mono text-[10px] tracking-[0.16em] text-[#6B645B] uppercase">
            {t.dateCaption}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="border border-[#1A1714] px-5 py-2 font-mono text-[10px] tracking-[0.2em] text-[#1A1714] uppercase transition hover:bg-[#1A1714] hover:text-[#F4EFE6] cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}

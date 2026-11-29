import { useCallback, useState } from 'react';
import { PassportScene } from '@/components/canvas/PassportScene';
import { CrestStoryModal } from '@/components/ui/CrestStoryModal';
import { HudControls } from '@/components/ui/HudControls';
import { IntroOverlay } from '@/components/ui/IntroOverlay';
import { SignaturePadOverlay } from '@/components/ui/SignaturePadOverlay';
import type { CrestStoryTopic, Language } from '@/constants/i18n';
import { useLanguage } from '@/context/LanguageContext';
import { useDeviceProfile } from '@/hooks/useDeviceProfile';
import { usePassportState } from '@/hooks/usePassportState';

export function App() {
  const { language, setLanguage } = useLanguage();
  const [hasEntered, setHasEntered] = useState<boolean>(false);
  const [isSceneReady, setIsSceneReady] = useState<boolean>(false);
  const [storyTopic, setStoryTopic] = useState<CrestStoryTopic | null>(null);
  const device = useDeviceProfile();

  const {
    currentPage,
    isSigning,
    isInspecting,
    isValidated,
    isRadioPlaying,
    activePolaroid,
    stampPressCount,
    stampShakeCount,
    stampBlockedNotice,
    hasInteracted,
    signatures,
    setIsSigning,
    setIsInspecting,
    setActivePolaroid,
    clearAllisonSignature,
    confirmSignatureAndStamp,
    triggerWoodenStamp,
    toggleRadio,
    goToPage,
    nextPage,
    prevPage,
    canGoPrev,
    canGoNext,
  } = usePassportState();

  const handleSceneReady = useCallback(() => {
    setIsSceneReady(true);
  }, []);

  const handleSelectIntroLanguage = (lang: Language) => {
    setLanguage(lang);
    setHasEntered(true);
  };

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#1B1612]">
      <PassportScene
        language={language}
        currentPage={currentPage}
        isSigning={isSigning || storyTopic !== null}
        isInspecting={isInspecting}
        isValidated={isValidated}
        isRadioPlaying={isRadioPlaying}
        activePolaroid={activePolaroid}
        stampPressCount={stampPressCount}
        stampShakeCount={stampShakeCount}
        showHotspots={hasEntered && currentPage === 0 && storyTopic === null && activePolaroid === null}
        showDiegeticBadges={hasEntered && storyTopic === null && activePolaroid === null}
        device={device}
        signatures={signatures}
        onGoToPage={goToPage}
        onNextPage={nextPage}
        onPrevPage={prevPage}
        onOpenSigning={() => setIsSigning(true)}
        onToggleInspecting={() => setIsInspecting(!isInspecting)}
        onOpenCrestStory={setStoryTopic}
        onTriggerStamp={triggerWoodenStamp}
        onToggleRadio={toggleRadio}
        onSelectPolaroid={setActivePolaroid}
        onReady={handleSceneReady}
      />

      {hasEntered ? (
        <HudControls
          currentPage={currentPage}
          isSigning={isSigning}
          isValidated={isValidated}
          isRadioPlaying={isRadioPlaying}
          activePolaroid={activePolaroid}
          stampBlockedNotice={stampBlockedNotice}
          hasInteracted={hasInteracted}
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
          onGoToPage={goToPage}
          onPrevPage={prevPage}
          onNextPage={nextPage}
          onToggleRadio={toggleRadio}
          onClosePolaroid={() => setActivePolaroid(null)}
          onOpenCrestStory={setStoryTopic}
        />
      ) : null}

      <SignaturePadOverlay
        isOpen={hasEntered && isSigning && currentPage === 1}
        currentSignatures={signatures}
        onConfirm={confirmSignatureAndStamp}
        onClearAllison={clearAllisonSignature}
        onClose={() => setIsSigning(false)}
      />

      <CrestStoryModal
        language={language}
        activeTopic={storyTopic}
        onSelectTopic={setStoryTopic}
        onClose={() => setStoryTopic(null)}
      />

      <IntroOverlay
        isVisible={!hasEntered}
        isReady={isSceneReady}
        onSelectLanguage={handleSelectIntroLanguage}
      />
    </main>
  );
}

export default App;

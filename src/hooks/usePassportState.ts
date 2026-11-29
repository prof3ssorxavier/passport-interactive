import { useCallback, useEffect, useState } from 'react';
import type { DualSignatures, PageIndex } from '@/types/passport';
import {
  playCoverFlipSound,
  playPageFlipSound,
  playStampSound,
  setTangerinaPlaying,
} from '@/utils/sound';

const MIN_PAGE: PageIndex = 0;
const MAX_PAGE: PageIndex = 3;
const SIGNATURE_STORAGE_KEY = 'passport-interactive:signature:v1';

interface PersistedSignatureState {
  readonly signatures: DualSignatures;
  readonly isValidated: boolean;
}

function loadPersistedSignatureState(): PersistedSignatureState {
  const empty: PersistedSignatureState = {
    signatures: { marcos: null, allison: null },
    isValidated: false,
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(SIGNATURE_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<PersistedSignatureState>;
    const marcos =
      typeof parsed.signatures?.marcos === 'string' ? parsed.signatures.marcos : null;
    const allison =
      typeof parsed.signatures?.allison === 'string' ? parsed.signatures.allison : null;
    const isValidated = Boolean(parsed.isValidated && allison);
    return {
      signatures: { marcos, allison },
      isValidated,
    };
  } catch {
    return empty;
  }
}

function savePersistedSignatureState(state: PersistedSignatureState): void {
  if (typeof window === 'undefined') return;
  try {
    if (!state.signatures.allison && !state.signatures.marcos) {
      window.localStorage.removeItem(SIGNATURE_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(SIGNATURE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export interface UsePassportStateReturn {
  readonly currentPage: PageIndex;
  readonly isSigning: boolean;
  readonly isInspecting: boolean;
  readonly isValidated: boolean;
  readonly isRadioPlaying: boolean;
  readonly activePolaroid: 1 | 2 | null;
  readonly stampPressCount: number;
  readonly stampShakeCount: number;
  readonly stampBlockedNotice: boolean;
  readonly hasInteracted: boolean;
  readonly signatures: DualSignatures;
  readonly setIsSigning: (signing: boolean) => void;
  readonly setIsInspecting: (inspecting: boolean) => void;
  readonly setActivePolaroid: (id: 1 | 2 | null) => void;
  readonly setSignatures: (sigs: DualSignatures) => void;
  readonly clearAllisonSignature: () => void;
  readonly confirmSignatureAndStamp: (sigs: DualSignatures) => void;
  readonly triggerWoodenStamp: () => void;
  readonly toggleRadio: () => void;
  readonly goToPage: (page: PageIndex) => void;
  readonly nextPage: () => void;
  readonly prevPage: () => void;
  readonly canGoPrev: boolean;
  readonly canGoNext: boolean;
}

function triggerTurnSound(from: PageIndex, to: PageIndex): void {
  if (from === to) return;
  if (from === 0 || to === 0) {
    playCoverFlipSound();
  } else {
    playPageFlipSound();
  }
}

export function usePassportState(): UsePassportStateReturn {
  const [initialPersisted] = useState<PersistedSignatureState>(() =>
    loadPersistedSignatureState(),
  );
  const [currentPage, setCurrentPage] = useState<PageIndex>(0);
  const [isSigning, setIsSigning] = useState<boolean>(false);
  const [isInspecting, setIsInspecting] = useState<boolean>(false);
  const [isValidated, setIsValidated] = useState<boolean>(initialPersisted.isValidated);
  const [isRadioPlaying, setIsRadioPlaying] = useState<boolean>(false);
  const [activePolaroid, setActivePolaroidState] = useState<1 | 2 | null>(null);
  const [stampPressCount, setStampPressCount] = useState<number>(0);
  const [stampShakeCount, setStampShakeCount] = useState<number>(0);
  const [stampBlockedNotice, setStampBlockedNotice] = useState<boolean>(false);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [signatures, setSignatures] = useState<DualSignatures>(initialPersisted.signatures);

  useEffect(() => {
    savePersistedSignatureState({ signatures, isValidated });
  }, [signatures, isValidated]);

  const markInteracted = useCallback(() => {
    setHasInteracted(true);
  }, []);

  const goToPage = useCallback(
    (page: PageIndex) => {
      markInteracted();
      setActivePolaroidState(null);
      setCurrentPage((prev) => {
        triggerTurnSound(prev, page);
        return page;
      });
      if (page !== 1) {
        setIsSigning(false);
      }
    },
    [markInteracted],
  );

  const nextPage = useCallback(() => {
    markInteracted();
    setActivePolaroidState(null);
    setCurrentPage((prev) => {
      const next = Math.min(MAX_PAGE, prev + 1) as PageIndex;
      triggerTurnSound(prev, next);
      if (next !== 1) {
        setIsSigning(false);
      }
      return next;
    });
  }, [markInteracted]);

  const prevPage = useCallback(() => {
    markInteracted();
    setActivePolaroidState(null);
    setCurrentPage((prev) => {
      const next = Math.max(MIN_PAGE, prev - 1) as PageIndex;
      triggerTurnSound(prev, next);
      if (next !== 1) {
        setIsSigning(false);
      }
      return next;
    });
  }, [markInteracted]);

  const clearAllisonSignature = useCallback(() => {
    markInteracted();
    setSignatures((prev) => ({ marcos: prev.marcos, allison: null }));
    setIsValidated(false);
  }, [markInteracted]);

  const triggerWoodenStamp = useCallback(() => {
    markInteracted();
    setActivePolaroidState(null);
    // Gate the wooden stamp: only allowed once Allison has signed Page 01
    if (!signatures.allison) {
      setStampShakeCount((c) => c + 1);
      setStampBlockedNotice(true);
      window.setTimeout(() => {
        setStampBlockedNotice(false);
      }, 2800);
      return;
    }
    setCurrentPage((prev) => (prev === 0 ? 1 : prev));
    const delayBeforeStamp = isInspecting ? 460 : 0;
    if (isInspecting) {
      setIsInspecting(false);
    }
    window.setTimeout(() => {
      setStampPressCount((c) => c + 1);
      window.setTimeout(() => {
        playStampSound();
        setIsValidated(true);
      }, 320);
    }, delayBeforeStamp);
  }, [markInteracted, signatures.allison, isInspecting]);

  const confirmSignatureAndStamp = useCallback(
    (sigs: DualSignatures) => {
      markInteracted();
      setSignatures(sigs);
      setIsSigning(false);
      if (sigs.allison) {
        setStampBlockedNotice(false);
        // If passport is lifted in Inspect mode, gently lower it onto the desk before stamping
        const delayBeforeStamp = isInspecting ? 460 : 0;
        if (isInspecting) {
          setIsInspecting(false);
        }
        window.setTimeout(() => {
          setStampPressCount((c) => c + 1);
          window.setTimeout(() => {
            playStampSound();
            setIsValidated(true);
          }, 320);
        }, delayBeforeStamp);
      } else {
        setIsValidated(false);
      }
    },
    [markInteracted, isInspecting],
  );

  const toggleRadio = useCallback(() => {
    markInteracted();
    setIsRadioPlaying((prev) => {
      const next = !prev;
      setTangerinaPlaying(next);
      return next;
    });
  }, [markInteracted]);

  const setActivePolaroid = useCallback(
    (id: 1 | 2 | null) => {
      markInteracted();
      setActivePolaroidState(id);
    },
    [markInteracted],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isSigning) return;
      if (event.key === 'Escape' && activePolaroid !== null) {
        setActivePolaroidState(null);
        return;
      }
      if (event.key === 'ArrowRight') {
        nextPage();
      } else if (event.key === 'ArrowLeft') {
        prevPage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSigning, activePolaroid, nextPage, prevPage]);

  useEffect(() => {
    return () => {
      setTangerinaPlaying(false);
    };
  }, []);

  return {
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
    setIsSigning: (signing: boolean) => {
      markInteracted();
      setActivePolaroidState(null);
      setIsSigning(signing);
    },
    setIsInspecting: (inspecting: boolean) => {
      markInteracted();
      setActivePolaroidState(null);
      setIsInspecting(inspecting);
    },
    setActivePolaroid,
    setSignatures,
    clearAllisonSignature,
    confirmSignatureAndStamp,
    triggerWoodenStamp,
    toggleRadio,
    goToPage,
    nextPage,
    prevPage,
    canGoPrev: currentPage > MIN_PAGE,
    canGoNext: currentPage < MAX_PAGE,
  };
}

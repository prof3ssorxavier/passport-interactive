import { Suspense, useEffect, useRef } from 'react';
import { ContactShadows, Environment, OrbitControls, Sparkles } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CrestStoryTopic, Language } from '@/constants/i18n';
import type { DeviceProfile } from '@/hooks/useDeviceProfile';
import type { DualSignatures, PageIndex } from '@/types/passport';
import { DeskEnvironment } from './DeskEnvironment';
import { PassportBook } from './PassportBook';

export interface PassportSceneProps {
  readonly language: Language;
  readonly currentPage: PageIndex;
  readonly isSigning: boolean;
  readonly isInspecting: boolean;
  readonly isValidated: boolean;
  readonly isRadioPlaying: boolean;
  readonly activePolaroid: 1 | 2 | null;
  readonly stampPressCount: number;
  readonly stampShakeCount: number;
  readonly showHotspots: boolean;
  readonly showDiegeticBadges: boolean;
  readonly device: DeviceProfile;
  readonly signatures: DualSignatures;
  readonly onGoToPage: (page: PageIndex) => void;
  readonly onNextPage: () => void;
  readonly onPrevPage: () => void;
  readonly onOpenSigning: () => void;
  readonly onToggleInspecting: () => void;
  readonly onOpenCrestStory: (topic: CrestStoryTopic) => void;
  readonly onTriggerStamp: () => void;
  readonly onToggleRadio: () => void;
  readonly onSelectPolaroid: (id: 1 | 2 | null) => void;
  readonly onReady: () => void;
}

const DESK_CAM_CLOSED = new THREE.Vector3(0.28, 4.45, 2.25);
const DESK_CAM_OPEN = new THREE.Vector3(0, 3.85, 1.48);
const DESK_TARGET = new THREE.Vector3(0, 0.06, 0.22);

const SIGN_CAM_CLOSEUP = new THREE.Vector3(0.75, 3.25, 1.85);
const SIGN_TARGET = new THREE.Vector3(0.82, 0.08, 0.55);

const INSPECT_CAM_CLOSED = new THREE.Vector3(0.45, 2.15, 5.05);
const INSPECT_CAM_OPEN = new THREE.Vector3(0, 2.15, 5.55);
const INSPECT_TARGET = new THREE.Vector3(0, 2.05, 0.65);

/**
 * Computes aspect-aware camera positions so both closed covers, wide two-page spreads,
 * and signature close-ups frame cleanly inside portrait smartphone screens.
 */
function getResponsiveCamPos(
  baseCam: THREE.Vector3,
  target: THREE.Vector3,
  aspect: number,
  isOpen: boolean,
  isSigningCloseup: boolean,
): THREE.Vector3 {
  if (aspect >= 0.95) {
    return baseCam;
  }
  const safeAspect = Math.max(0.42, aspect);
  const scale = isSigningCloseup
    ? Math.max(1, 0.92 / safeAspect)
    : isOpen
      ? Math.max(1, 1.12 / safeAspect)
      : Math.max(1, 0.88 / safeAspect);

  return baseCam.clone().sub(target).multiplyScalar(scale).add(target);
}

function CameraRig({
  currentPage,
  isInspecting,
  isSigning,
  aspect,
  controlsRef,
  userInteractingRef,
}: {
  readonly currentPage: PageIndex;
  readonly isInspecting: boolean;
  readonly isSigning: boolean;
  readonly aspect: number;
  readonly controlsRef: React.RefObject<OrbitControlsImpl | null>;
  readonly userInteractingRef: React.MutableRefObject<boolean>;
}) {
  const { camera } = useThree();
  const isTransitioningRef = useRef(true);
  const prevStateRef = useRef({
    open: currentPage > 0,
    inspecting: isInspecting,
    signing: isSigning,
    aspect,
  });

  useEffect(() => {
    const open = currentPage > 0;
    if (
      open !== prevStateRef.current.open ||
      isInspecting !== prevStateRef.current.inspecting ||
      isSigning !== prevStateRef.current.signing ||
      Math.abs(aspect - prevStateRef.current.aspect) > 0.05
    ) {
      prevStateRef.current = { open, inspecting: isInspecting, signing: isSigning, aspect };
      isTransitioningRef.current = true;
    }
  }, [currentPage, isInspecting, isSigning, aspect]);

  useFrame(() => {
    if (!isTransitioningRef.current || userInteractingRef.current) return;

    const isOpen = currentPage > 0;
    const isSigningCloseup = isSigning && currentPage === 1 && !isInspecting;

    const baseCam = isSigningCloseup
      ? SIGN_CAM_CLOSEUP
      : isInspecting
        ? isOpen
          ? INSPECT_CAM_OPEN
          : INSPECT_CAM_CLOSED
        : isOpen
          ? DESK_CAM_OPEN
          : DESK_CAM_CLOSED;

    const targetLook = isSigningCloseup
      ? SIGN_TARGET
      : isInspecting
        ? INSPECT_TARGET
        : DESK_TARGET;

    const targetCam = getResponsiveCamPos(baseCam, targetLook, aspect, isOpen, isSigningCloseup);

    camera.position.lerp(targetCam, 0.08);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(targetLook, 0.09);
      controlsRef.current.update();
    }

    const camClose = camera.position.distanceTo(targetCam) < 0.025;
    const lookClose =
      !controlsRef.current || controlsRef.current.target.distanceTo(targetLook) < 0.025;
    if (camClose && lookClose) {
      isTransitioningRef.current = false;
    }
  });

  return null;
}

export function PassportScene({
  language,
  currentPage,
  isSigning,
  isInspecting,
  isValidated,
  isRadioPlaying,
  activePolaroid,
  stampPressCount,
  stampShakeCount,
  showHotspots,
  showDiegeticBadges,
  device,
  signatures,
  onGoToPage,
  onNextPage,
  onPrevPage,
  onOpenSigning,
  onToggleInspecting,
  onOpenCrestStory,
  onTriggerStamp,
  onToggleRadio,
  onSelectPolaroid,
  onReady,
}: PassportSceneProps) {
  const userInteractingRef = useRef(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const touchSwipeRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    isMultiTouch: boolean;
  } | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!device.isMobile || isSigning || activePolaroid !== null) return;
    if (e.touches.length > 1) {
      if (touchSwipeRef.current) {
        touchSwipeRef.current.isMultiTouch = true;
      }
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;
    touchSwipeRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: performance.now(),
      isMultiTouch: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 1 && touchSwipeRef.current) {
      touchSwipeRef.current.isMultiTouch = true;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchSwipeRef.current;
    touchSwipeRef.current = null;
    if (!start || start.isMultiTouch || !device.isMobile || isSigning || activePolaroid !== null) {
      return;
    }
    const touch = e.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - start.startX;
    const dy = touch.clientY - start.startY;
    const dt = performance.now() - start.startTime;

    if (dt > 900 || Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.25) {
      return;
    }

    if (dx < 0) {
      if (currentPage < 3) {
        onNextPage();
      } else {
        onGoToPage(0);
      }
    } else if (currentPage > 0) {
      onPrevPage();
    }
  };

  const initialCam = getResponsiveCamPos(DESK_CAM_CLOSED, DESK_TARGET, device.aspect, false, false);

  return (
    <div
      className="h-full w-full touch-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <Canvas
        shadows
        dpr={[device.dpr[0], device.dpr[1]]}
        camera={{
          position: [initialCam.x, initialCam.y, initialCam.z],
          fov: device.isPortrait ? 42 : 38,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.96,
        }}
        onPointerMissed={() => {
          if (activePolaroid !== null) {
            onSelectPolaroid(null);
          }
        }}
      >
        {/* Warm editorial golden-hour studio atmosphere */}
        <color attach="background" args={['#1B1612']} />
        <fog attach="fog" args={['#1B1612', 8.0, 17.0]} />

        <ambientLight intensity={0.28} color="#FFF4E6" />

        {/* Raking late-afternoon golden-hour sunlight (#FFB878) — skims across walnut grain & gold foil without blowing out flat paper */}
        <directionalLight
          position={[4.6, 4.4, -3.2]}
          intensity={1.25}
          color="#FFB878"
          castShadow
          shadow-mapSize={[device.shadowMapSize, device.shadowMapSize]}
          shadow-camera-near={1}
          shadow-camera-far={20}
          shadow-camera-left={-6.5}
          shadow-camera-right={6.5}
          shadow-camera-top={6.5}
          shadow-camera-bottom={-6.5}
          shadow-bias={-0.0004}
          shadow-radius={4}
        />

        {/* Gentle front-angled fill so both flat and lifted pages stay evenly legible without glare */}
        <directionalLight position={[1.2, 3.6, 4.8]} intensity={0.44} color="#FFFBF4" />
        <pointLight position={[-3.2, 2.8, 3.2]} intensity={0.45} color="#FFD7A3" />

        {/* Subtle golden-hour floating dust motes catching afternoon sunlight */}
        <Sparkles
          count={device.isMobile ? 24 : 44}
          scale={[9.5, 4.0, 7.5]}
          position={[0, 1.9, 0.2]}
          size={1.6}
          speed={0.2}
          opacity={0.15}
          color="#FFE1B8"
        />

        <CameraRig
          currentPage={currentPage}
          isInspecting={isInspecting}
          isSigning={isSigning}
          aspect={device.aspect}
          controlsRef={controlsRef}
          userInteractingRef={userInteractingRef}
        />

        <Suspense fallback={null}>
          <Environment preset="studio" environmentIntensity={0.42} />

          <DeskEnvironment
            isRadioPlaying={isRadioPlaying}
            activePolaroid={activePolaroid}
            stampPressCount={stampPressCount}
            stampShakeCount={stampShakeCount}
            onTriggerStamp={onTriggerStamp}
            onToggleRadio={onToggleRadio}
            onSelectPolaroid={onSelectPolaroid}
          />

          <PassportBook
            language={language}
            currentPage={currentPage}
            isSigning={isSigning}
            isInspecting={isInspecting}
            isValidated={isValidated}
            showHotspots={showHotspots}
            showDiegeticBadges={showDiegeticBadges}
            segmentsX={device.leafSegmentsX}
            segmentsY={device.leafSegmentsY}
            signatures={signatures}
            onNextPage={onNextPage}
            onPrevPage={onPrevPage}
            onOpenSigning={onOpenSigning}
            onToggleInspecting={onToggleInspecting}
            onOpenCrestStory={onOpenCrestStory}
            onReady={onReady}
          />

          <ContactShadows
            frames={1}
            position={[0, 0.004, 0.25]}
            opacity={0.42}
            scale={10.5}
            blur={1.8}
            far={3.5}
            color="#211208"
          />
        </Suspense>

        {/* Touch Isolation Rule: OrbitControls is locked whenever isSigning or a Polaroid is zoomed */}
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enabled={!isSigning && activePolaroid === null}
          target={[0, 0.06, 0.25]}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={2.3}
          maxDistance={device.isPortrait ? 18 : 9.2}
          minPolarAngle={0.08}
          maxPolarAngle={isInspecting ? Math.PI * 0.56 : Math.PI * 0.47}
          minAzimuthAngle={isInspecting ? -Math.PI * 0.32 : -Math.PI * 0.45}
          maxAzimuthAngle={isInspecting ? Math.PI * 0.32 : Math.PI * 0.45}
          touches={{
            ONE: device.isMobile ? undefined : THREE.TOUCH.ROTATE,
            TWO: THREE.TOUCH.DOLLY_ROTATE,
          }}
          onStart={() => {
            userInteractingRef.current = true;
          }}
          onEnd={() => {
            userInteractingRef.current = false;
          }}
        />
      </Canvas>
    </div>
  );
}

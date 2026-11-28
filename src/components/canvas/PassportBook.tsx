import { useEffect, useMemo, useRef, useState } from 'react';
import { animated, useSpring } from '@react-spring/three';
import { Html, useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { I18N, type CrestStoryTopic, type Language } from '@/constants/i18n';
import { COLORS, PASSPORT_DIMS, PBR, SPRING_CONFIGS } from '@/constants/tokens';
import type { DualSignatures, PageIndex, PassportTextures } from '@/types/passport';
import { assetUrl } from '@/utils/assetUrl';
import { createRoundedCoverGeometry } from '@/utils/geometry';
import { createPassportTextures, disposePassportTextures } from '@/utils/textures';
import { PassportLeaf } from './PassportLeaf';

export interface PassportBookProps {
  readonly language: Language;
  readonly currentPage: PageIndex;
  readonly isSigning: boolean;
  readonly isInspecting: boolean;
  readonly isValidated: boolean;
  readonly showHotspots: boolean;
  readonly showDiegeticBadges: boolean;
  readonly segmentsX?: number;
  readonly segmentsY?: number;
  readonly signatures: DualSignatures;
  readonly onNextPage: () => void;
  readonly onPrevPage: () => void;
  readonly onOpenSigning: () => void;
  readonly onToggleInspecting: () => void;
  readonly onOpenCrestStory: (topic: CrestStoryTopic) => void;
  readonly onReady?: () => void;
}

const TOTAL_ROTATABLE_LEAVES = 3;

function createPageEdgeStriationTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = COLORS.paperWarmEdge;
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 3) {
      ctx.fillStyle = i % 6 === 0 ? 'rgba(92, 74, 52, 0.28)' : 'rgba(255, 250, 238, 0.35)';
      ctx.fillRect(0, i, 128, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tex;
}

export function PassportBook({
  language,
  currentPage,
  isSigning,
  isInspecting,
  isValidated,
  showHotspots,
  showDiegeticBadges,
  segmentsX = 28,
  segmentsY = 6,
  signatures,
  onNextPage,
  onPrevPage,
  onOpenSigning,
  onToggleInspecting,
  onOpenCrestStory,
  onReady,
}: PassportBookProps) {
  const [textures, setTextures] = useState<PassportTextures | null>(null);
  const postureGroupRef = useRef<THREE.Group>(null);
  const t = I18N[language];

  const { leatherNor, leatherRough } = useTexture({
    leatherNor: assetUrl('textures/leather/nor.jpg'),
    leatherRough: assetUrl('textures/leather/rough.jpg'),
  });

  useMemo(() => {
    [leatherNor, leatherRough].forEach((tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 3);
    });
  }, [leatherNor, leatherRough]);

  const pageEdgeTex = useMemo(() => createPageEdgeStriationTexture(), []);
  useEffect(() => {
    return () => pageEdgeTex.dispose();
  }, [pageEdgeTex]);

  useEffect(() => {
    let active = true;
    let loaded: PassportTextures | null = null;

    void createPassportTextures(language).then((result) => {
      if (!active) {
        disposePassportTextures(result);
        return;
      }
      loaded = result;
      setTextures(result);
      onReady?.();
    });

    return () => {
      active = false;
      if (loaded) {
        disposePassportTextures(loaded);
      }
    };
  }, [language, onReady]);

  // Sync Marcos (pre-populated) + Allison (live) signatures & VALIDADO stamp onto Page 01
  useEffect(() => {
    if (!textures) return;
    void textures.setDualSignatures(signatures, isValidated);
  }, [textures, signatures, isValidated]);

  const { width, height, coverThickness, cornerRadius, spinePivotX } = PASSPORT_DIMS;

  const backCoverGeom = useMemo(
    () => createRoundedCoverGeometry(width, height, coverThickness, cornerRadius, false),
    [width, height, coverThickness, cornerRadius],
  );

  const pageBlockGeom = useMemo(
    () => createRoundedCoverGeometry(width - 0.06, height - 0.07, 0.012, cornerRadius * 0.85, false),
    [width, height, cornerRadius],
  );

  useEffect(() => {
    return () => {
      backCoverGeom.dispose();
      pageBlockGeom.dispose();
    };
  }, [backCoverGeom, pageBlockGeom]);

  const { bookOffsetX } = useSpring({
    bookOffsetX: currentPage === 0 ? 0 : width / 2,
    config: SPRING_CONFIGS.bookShift,
  });

  // Smooth flat desk rest (rotation.x = -π/2 flush on y=0) vs. lifted eye-level inspection
  useFrame(({ clock }) => {
    const g = postureGroupRef.current;
    if (!g) return;
    const elapsed = clock.getElapsedTime();

    const targetY = isInspecting ? 2.05 + Math.sin(elapsed * 1.2) * 0.02 : 0.058;
    const targetZ = isInspecting ? 0.65 : 0.25;
    const targetRotX = isInspecting ? -0.06 : -Math.PI / 2;
    const targetRotY = isInspecting
      ? currentPage === 0
        ? -0.1 + Math.sin(elapsed * 0.7) * 0.02
        : 0
      : 0;
    const targetRotZ = !isInspecting && currentPage === 0 ? -0.04 : 0;

    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, 0.08);
    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, 0.08);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, 0.08);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetRotY, 0.08);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, targetRotZ, 0.08);
  });

  const handleFrontClick = () => {
    if (!isSigning) onNextPage();
  };

  const handleBackClick = () => {
    if (!isSigning) onPrevPage();
  };

  const backCoverZ = -(coverThickness / 2) - 0.014;
  const spineRadius = (coverThickness * 2 + 0.022) / 2;

  return (
    <group ref={postureGroupRef}>
      <animated.group position-x={bookOffsetX}>
        {/* Beveled Rounded Back Cover with Real Photographed Leather PBR */}
        <mesh geometry={backCoverGeom} position={[0, 0, backCoverZ]} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={COLORS.leatherNavy}
            normalMap={leatherNor}
            normalScale={new THREE.Vector2(0.55, 0.55)}
            roughnessMap={leatherRough}
            roughness={PBR.leather.roughness}
            metalness={PBR.leather.metalness}
            sheen={0.22}
            sheenRoughness={0.74}
            sheenColor="#7D293A"
          />
        </mesh>

        {/* Visible Stacked Cream Paper-Block Edge with Fine Sheet Striations */}
        <mesh geometry={pageBlockGeom} position={[0, 0, -0.008]} castShadow receiveShadow>
          <meshStandardMaterial map={pageEdgeTex} roughness={0.94} metalness={0} />
        </mesh>

        {/* Rounded Burgundy Leather Spine Cylinder with Real Leather PBR */}
        <mesh position={[spinePivotX - 0.004, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry
            args={[spineRadius, spineRadius, height - 0.006, 20, 1, false, Math.PI, Math.PI]}
          />
          <meshStandardMaterial
            color={COLORS.leatherNavy}
            normalMap={leatherNor}
            normalScale={new THREE.Vector2(0.5, 0.5)}
            roughnessMap={leatherRough}
            roughness={PBR.spine.roughness}
            metalness={PBR.spine.metalness}
          />
        </mesh>

        {/* Subtle Burgundy Silk Bookmark Ribbon peeking from the bottom spine */}
        <mesh position={[spinePivotX + 0.16, -(height / 2 + 0.16), -0.004]} rotation={[0, 0, 0.08]}>
          <planeGeometry args={[0.075, 0.36]} />
          <meshStandardMaterial color="#7D2235" roughness={0.65} side={THREE.DoubleSide} />
        </mesh>

        {textures ? (
          <>
            {/* Static Base Page (Page 04 — Diplomatic Love Letter) */}
            <mesh position={[0, 0, 0]} receiveShadow>
              <planeGeometry args={[width - 0.05, height - 0.06]} />
              <meshPhysicalMaterial
                map={textures.page3Recto}
                normalMap={textures.paperNormal}
                normalScale={new THREE.Vector2(0.28, 0.28)}
                alphaMap={textures.pageAlphaRecto}
                transparent
                alphaTest={0.5}
                roughness={0.96}
                metalness={0.0}
                envMapIntensity={0.18}
                sheen={0.04}
                sheenRoughness={0.95}
                sheenColor="#F7F3E8"
                side={THREE.FrontSide}
              />
            </mesh>

            {/* Leaf 2: Santo Domingo Visa (Recto) / Full-Color Coat of Arms (Verso) */}
            <PassportLeaf
              index={2}
              totalLeaves={TOTAL_ROTATABLE_LEAVES}
              isFlipped={currentPage >= 3}
              segmentsX={segmentsX}
              segmentsY={segmentsY}
              frontTexture={textures.page2Recto}
              backTexture={textures.page2Verso}
              paperNormalMap={textures.paperNormal}
              alphaRecto={textures.pageAlphaRecto}
              alphaVerso={textures.pageAlphaVerso}
              onFrontClick={handleFrontClick}
              onBackClick={handleBackClick}
            />

            {/* Leaf 1: Bio & Dual Signature Page (Recto) / Guatemala Visa & Stamps (Verso) */}
            <PassportLeaf
              index={1}
              totalLeaves={TOTAL_ROTATABLE_LEAVES}
              isFlipped={currentPage >= 2}
              segmentsX={segmentsX}
              segmentsY={segmentsY}
              frontTexture={textures.page1Recto}
              backTexture={textures.page1Verso}
              paperNormalMap={textures.paperNormal}
              alphaRecto={textures.pageAlphaRecto}
              alphaVerso={textures.pageAlphaVerso}
              onFrontClick={handleFrontClick}
              onBackClick={handleBackClick}
            />

            {/* Leaf 0: Burgundy Leather Cover + Gold Foil (Front) / Official Flag Endpaper (Inner) */}
            <PassportLeaf
              index={0}
              totalLeaves={TOTAL_ROTATABLE_LEAVES}
              isFlipped={currentPage >= 1}
              isCover
              language={language}
              showHotspots={showHotspots}
              frontTexture={textures.coverFront}
              frontMetalnessMap={textures.coverMetalness}
              frontRoughnessMap={textures.coverRoughness}
              frontNormalMap={textures.coverNormal}
              frontClearcoatMap={textures.coverClearcoat}
              backTexture={textures.coverInner}
              alphaRecto={textures.pageAlphaRecto}
              alphaVerso={textures.pageAlphaVerso}
              onFrontClick={handleFrontClick}
              onBackClick={handleBackClick}
              onOpenCrestStory={onOpenCrestStory}
            />

            {/* On-Passport Diegetic Hotspot:
                - Before signing: pulses directly inside Allison's right signature box
                - After signing: moves neatly below Page 01's bottom edge onto the blotter so her signature stays 100% visible */}
            {showDiegeticBadges && currentPage === 1 && !isSigning ? (
              <Html
                position={isValidated ? [0.46, -(height * 0.56), 0.05] : [0.46, -0.34, 0.05]}
                center
                distanceFactor={5.2}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenSigning();
                  }}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 font-serif text-xs italic whitespace-nowrap shadow-lg backdrop-blur-sm transition cursor-pointer ${
                    isValidated
                      ? 'border-[#D4AF37]/45 bg-[#1B1612]/80 text-[#F4EFE6]/85 hover:border-[#D4AF37] hover:bg-[#1B1612]'
                      : 'border-[#D4AF37]/80 bg-[#5E1B29]/92 text-[#F7F3E8] hover:bg-[#7A2336]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isValidated ? 'bg-[#D4AF37]/80' : 'bg-[#FCE595] animate-pulse'
                    }`}
                  />
                  <span>
                    {isValidated ? t.diegeticHints.redoSignatureBadge : t.diegeticHints.signHereBadge}
                  </span>
                </button>
              </Html>
            ) : null}

            {/* On-Passport Diegetic Pill: Lift to Inspect / Rest on Desk anchored beside the passport */}
            {showDiegeticBadges && !isSigning ? (
              <Html
                position={[width * 0.56, height * 0.44, 0.05]}
                center
                distanceFactor={5.8}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleInspecting();
                  }}
                  className="flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#1B1612]/78 px-3 py-1 font-serif text-xs italic whitespace-nowrap text-[#F4EFE6]/90 shadow-md backdrop-blur-sm transition hover:border-[#D4AF37] hover:bg-[#1B1612] cursor-pointer"
                >
                  <span className="text-[#D4AF37]">{isInspecting ? '↓' : '↑'}</span>
                  <span>{isInspecting ? t.restOnDeskButton : t.inspectButton}</span>
                </button>
              </Html>
            ) : null}
          </>
        ) : null}
      </animated.group>
    </group>
  );
}

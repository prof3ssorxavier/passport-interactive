import { useEffect, useMemo, useRef, useState } from 'react';
import { useCursor, useTexture } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { PolaroidNote } from '@/constants/i18n';
import { useLanguage } from '@/context/LanguageContext';
import { assetUrl } from '@/utils/assetUrl';

export interface DiegeticPropsProps {
  readonly isRadioPlaying: boolean;
  readonly activePolaroid: 1 | 2 | null;
  readonly stampPressCount: number;
  readonly stampShakeCount: number;
  readonly onTriggerStamp: () => void;
  readonly onToggleRadio: () => void;
  readonly onSelectPolaroid: (id: 1 | 2 | null) => void;
}

function createVinylGrooveRoughnessTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, size, size);

    // Fine concentric micro-grooves + glossy run-out ring
    for (let r = 82; r < 248; r += 2.2) {
      const shade = r % 6 < 3 ? 42 : 76;
      ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle anisotropic bowtie sheen bands
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.14)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.08)');
    grad.addColorStop(1, 'rgba(255,255,255,0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

const STAMP_HOME_POS = new THREE.Vector3(3.08, 0.14, 1.38);
const STAMP_TARGET_POS = new THREE.Vector3(0.95, 0.14, 0.65);

function loadImageWithFallback(primaryUrl: string, fallbackUrl: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      const fb = new Image();
      fb.crossOrigin = 'anonymous';
      fb.onload = () => resolve(fb);
      fb.onerror = () => resolve(null);
      fb.src = fallbackUrl;
    };
    img.src = primaryUrl;
  });
}

function drawCoverFit(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function createPolaroidFrontTexture(
  img: HTMLImageElement | null,
  note: PolaroidNote,
): THREE.CanvasTexture {
  const w = 512;
  const h = 620;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Classic warm matte Polaroid border
    ctx.fillStyle = '#F8F5EE';
    ctx.fillRect(0, 0, w, h);

    // Subtle paper grain border shadow
    ctx.strokeStyle = 'rgba(40, 32, 24, 0.12)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // Photo window
    const px = 30;
    const py = 30;
    const pw = w - 60;
    const ph = 452;

    ctx.fillStyle = '#241E1A';
    ctx.fillRect(px, py, pw, ph);

    if (img) {
      drawCoverFit(ctx, img, px, py, pw, ph);
      // Warm analog film tint
      const grad = ctx.createRadialGradient(
        px + pw / 2,
        py + ph / 2,
        pw * 0.25,
        px + pw / 2,
        py + ph / 2,
        pw * 0.78,
      );
      grad.addColorStop(0, 'rgba(255, 232, 196, 0.04)');
      grad.addColorStop(1, 'rgba(26, 16, 10, 0.26)');
      ctx.fillStyle = grad;
      ctx.fillRect(px, py, pw, ph);
    }

    // Inner photo bevel
    ctx.strokeStyle = 'rgba(30, 22, 16, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, py, pw, ph);

    // Handwritten caption & date
    ctx.fillStyle = '#232C42';
    ctx.textAlign = 'center';
    ctx.font = '600 34px "Caveat", cursive';
    ctx.fillText(note.caption, w / 2, 542);

    ctx.fillStyle = '#6B5D50';
    ctx.font = '500 22px "Caveat", cursive';
    ctx.fillText(note.date, w / 2, 578);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPolaroidBackTexture(note: PolaroidNote): THREE.CanvasTexture {
  const w = 512;
  const h = 620;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#F3EDE0';
    ctx.fillRect(0, 0, w, h);

    // Faint authentic Polaroid back framing
    ctx.strokeStyle = 'rgba(84, 72, 58, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    // Subtle top stamp mark
    ctx.fillStyle = 'rgba(94, 27, 41, 0.42)';
    ctx.textAlign = 'center';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('REPÚBLICA DAS TANGERINAS · ARCHIVE', w / 2, 68);

    // Thin divider rule
    ctx.strokeStyle = 'rgba(140, 118, 92, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(86, 86);
    ctx.lineTo(w - 86, 86);
    ctx.stroke();

    // Handwritten fountain-pen back note
    ctx.fillStyle = '#1B2E4E';
    ctx.textAlign = 'center';
    ctx.font = '500 34px "Caveat", cursive';

    const startY = 185;
    const lineHeight = 52;
    note.backNote.forEach((line, idx) => {
      ctx.fillText(line, w / 2, startY + idx * lineHeight);
    });

    // Bottom date & hearts
    ctx.fillStyle = '#5E1B29';
    ctx.font = '600 24px "Caveat", cursive';
    ctx.fillText(`${note.date}  —  M & A`, w / 2, h - 74);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Interactive Wooden Stamp & Brass Ink Pad resting to the right of the passport.
 * Clicking it (or confirming Allison's signature) triggers a 3-phase spring press arc onto Page 01.
 */
function WoodenStampProp({
  stampPressCount,
  stampShakeCount,
  walnutMap,
  walnutNor,
  walnutRough,
  onTriggerStamp,
}: {
  readonly stampPressCount: number;
  readonly stampShakeCount: number;
  readonly walnutMap: THREE.Texture;
  readonly walnutNor: THREE.Texture;
  readonly walnutRough: THREE.Texture;
  readonly onTriggerStamp: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  const stampRef = useRef<THREE.Group>(null);
  const animTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const lastCountRef = useRef<number>(stampPressCount);
  const lastShakeRef = useRef<number>(stampShakeCount);

  useEffect(() => {
    if (stampPressCount > lastCountRef.current) {
      lastCountRef.current = stampPressCount;
      animTimerRef.current = 0;
    }
  }, [stampPressCount]);

  useEffect(() => {
    if (stampShakeCount > lastShakeRef.current) {
      lastShakeRef.current = stampShakeCount;
      shakeTimerRef.current = 0;
    }
  }, [stampShakeCount]);

  // Turned wooden handle lathe geometry
  const handleGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.11, 0.0),
      new THREE.Vector2(0.105, 0.08),
      new THREE.Vector2(0.075, 0.22),
      new THREE.Vector2(0.068, 0.34),
      new THREE.Vector2(0.135, 0.44),
      new THREE.Vector2(0.155, 0.54),
      new THREE.Vector2(0.12, 0.62),
      new THREE.Vector2(0.0, 0.65),
    ];
    return new THREE.LatheGeometry(pts, 24);
  }, []);

  useEffect(() => {
    return () => handleGeom.dispose();
  }, [handleGeom]);

  useFrame((_, delta) => {
    const stamp = stampRef.current;
    if (!stamp) return;

    if (animTimerRef.current === null) {
      // Locked shake feedback if clicked before Allison signs
      let shakeRotZ = 0;
      if (shakeTimerRef.current !== null) {
        shakeTimerRef.current += delta;
        const st = shakeTimerRef.current;
        if (st < 0.45) {
          shakeRotZ = Math.sin(st * 42) * Math.exp(-st * 6) * 0.16;
        } else {
          shakeTimerRef.current = null;
        }
      }
      // Gentle hover lift
      const restY = hovered ? STAMP_HOME_POS.y + 0.05 : STAMP_HOME_POS.y;
      stamp.position.x = THREE.MathUtils.lerp(stamp.position.x, STAMP_HOME_POS.x, 0.14);
      stamp.position.y = THREE.MathUtils.lerp(stamp.position.y, restY, 0.14);
      stamp.position.z = THREE.MathUtils.lerp(stamp.position.z, STAMP_HOME_POS.z, 0.14);
      stamp.rotation.z =
        shakeTimerRef.current !== null
          ? shakeRotZ
          : THREE.MathUtils.lerp(stamp.rotation.z, 0, 0.14);
      return;
    }

    animTimerRef.current += delta;
    const t = animTimerRef.current;

    if (t < 0.26) {
      // Lift and arc over toward Page 01
      const p = t / 0.26;
      const ease = 1 - Math.pow(1 - p, 3);
      stamp.position.x = THREE.MathUtils.lerp(STAMP_HOME_POS.x, STAMP_TARGET_POS.x, ease);
      stamp.position.z = THREE.MathUtils.lerp(STAMP_HOME_POS.z, STAMP_TARGET_POS.z, ease);
      stamp.position.y = STAMP_HOME_POS.y + Math.sin(p * Math.PI * 0.65) * 0.72;
      stamp.rotation.z = Math.sin(p * Math.PI) * 0.14;
    } else if (t < 0.38) {
      // Firm press down onto paper
      const p = (t - 0.26) / 0.12;
      const ease = p * p;
      stamp.position.x = STAMP_TARGET_POS.x;
      stamp.position.z = STAMP_TARGET_POS.z;
      stamp.position.y = THREE.MathUtils.lerp(0.75, 0.11, ease);
      stamp.rotation.z = 0;
    } else if (t < 0.54) {
      // Tactile hold
      stamp.position.set(STAMP_TARGET_POS.x, 0.11, STAMP_TARGET_POS.z);
      stamp.rotation.z = 0;
    } else if (t < 1.05) {
      // Lift and return to ink pad
      const p = (t - 0.54) / 0.51;
      const ease = 1 - Math.pow(1 - p, 2);
      stamp.position.x = THREE.MathUtils.lerp(STAMP_TARGET_POS.x, STAMP_HOME_POS.x, ease);
      stamp.position.z = THREE.MathUtils.lerp(STAMP_TARGET_POS.z, STAMP_HOME_POS.z, ease);
      stamp.position.y = STAMP_HOME_POS.y + Math.sin(p * Math.PI) * 0.58;
      stamp.rotation.z = -Math.sin(p * Math.PI) * 0.1;
    } else {
      animTimerRef.current = null;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onTriggerStamp();
  };

  return (
    <group>
      {/* Brass & Burgundy Ink Pad resting on desk */}
      <group
        position={[STAMP_HOME_POS.x, 0, STAMP_HOME_POS.z]}
        rotation={[0, -0.18, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Outer brushed brass tin */}
        <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.09, 0.62]} />
          <meshStandardMaterial color="#B99246" roughness={0.32} metalness={0.78} />
        </mesh>
        {/* Recessed crimson-burgundy felt ink cushion */}
        <mesh position={[0, 0.092, 0]} receiveShadow>
          <boxGeometry args={[0.78, 0.024, 0.48]} />
          <meshStandardMaterial color="#4A101E" roughness={0.96} metalness={0.0} />
        </mesh>
        {/* Hinged open tin lid tilted back */}
        <mesh position={[0, 0.24, -0.44]} rotation={[-1.12, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.025, 0.62]} />
          <meshStandardMaterial color="#C8A252" roughness={0.3} metalness={0.8} />
        </mesh>
      </group>

      {/* Turned Walnut & Brass Hand Stamp */}
      <group
        ref={stampRef}
        position={[STAMP_HOME_POS.x, STAMP_HOME_POS.y, STAMP_HOME_POS.z]}
        rotation={[0, -0.18, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Rubber die */}
        <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.03, 0.34]} />
          <meshStandardMaterial color="#36141C" roughness={0.92} />
        </mesh>
        {/* Walnut rectangular mount with real photographed wood PBR */}
        <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.085, 0.38]} />
          <meshStandardMaterial
            map={walnutMap}
            normalMap={walnutNor}
            roughnessMap={walnutRough}
            color="#9C7A5C"
            roughness={0.58}
            metalness={0.04}
          />
        </mesh>
        {/* Brass collar ring */}
        <mesh position={[0, 0.135, 0]} castShadow>
          <cylinderGeometry args={[0.115, 0.125, 0.05, 24]} />
          <meshStandardMaterial color="#D6B156" roughness={0.22} metalness={0.88} />
        </mesh>
        {/* Turned walnut handle with real photographed wood grain */}
        <mesh geometry={handleGeom} position={[0, 0.15, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={walnutMap}
            normalMap={walnutNor}
            roughnessMap={walnutRough}
            color="#8A6648"
            roughness={0.44}
            metalness={0.04}
            clearcoat={0.38}
            clearcoatRoughness={0.28}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Interactive Vintage Vinyl Mini-Turntable / Radio resting on the left side of the desk.
 * Clicking it toggles "Tangerina" background audio, spins the vinyl disc, swings the brass tonearm,
 * and illuminates a warm amber tube indicator.
 */
function VintageRadioProp({
  isPlaying,
  walnutMap,
  walnutNor,
  walnutRough,
  onToggleRadio,
}: {
  readonly isPlaying: boolean;
  readonly walnutMap: THREE.Texture;
  readonly walnutNor: THREE.Texture;
  readonly walnutRough: THREE.Texture;
  readonly onToggleRadio: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  const discRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);
  const grooveRoughTex = useMemo(() => createVinylGrooveRoughnessTexture(), []);

  useEffect(() => {
    return () => grooveRoughTex.dispose();
  }, [grooveRoughTex]);

  useFrame((_, delta) => {
    if (discRef.current && isPlaying) {
      discRef.current.rotation.y -= delta * 2.2;
    }
    if (armRef.current) {
      // Parked OFF the vinyl on the right brass rest (+0.28) when paused;
      // swings INWARD onto the spinning vinyl grooves (-0.28) when playing!
      const targetRot = isPlaying ? -0.28 : 0.28;
      armRef.current.rotation.y = THREE.MathUtils.lerp(armRef.current.rotation.y, targetRot, 0.09);
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onToggleRadio();
  };

  return (
    <group
      position={[-3.38, 0, 0.68]}
      rotation={[0, 0.24, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Walnut Plinth Cabinet with real photographed wood PBR */}
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.38, 0.26, 1.08]} />
        <meshPhysicalMaterial
          map={walnutMap}
          normalMap={walnutNor}
          roughnessMap={walnutRough}
          color="#8D6B4E"
          roughness={0.5}
          metalness={0.04}
          clearcoat={0.28}
          clearcoatRoughness={0.34}
        />
      </mesh>

      {/* Brushed Dark Metallic Top Plate */}
      <mesh position={[0, 0.265, 0]} receiveShadow>
        <boxGeometry args={[1.28, 0.015, 0.98]} />
        <meshStandardMaterial color="#231F1C" roughness={0.56} metalness={0.42} />
      </mesh>

      {/* Brass Tonearm Rest Post (parks tonearm cleanly off the vinyl) */}
      <mesh position={[0.45, 0.295, 0.22]} castShadow>
        <cylinderGeometry args={[0.018, 0.022, 0.06, 12]} />
        <meshStandardMaterial color="#D4AF4C" roughness={0.24} metalness={0.86} />
      </mesh>

      {/* Woven Cream Front Speaker Grille */}
      <mesh position={[-0.14, 0.125, 0.542]}>
        <planeGeometry args={[0.72, 0.15]} />
        <meshStandardMaterial color="#D9CEB8" roughness={0.95} />
      </mesh>

      {/* Brass Volume Dial Knob */}
      <mesh position={[0.42, 0.125, 0.555]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.06, 0.045, 20]} />
        <meshStandardMaterial color="#D4AF4C" roughness={0.25} metalness={0.85} />
      </mesh>

      {/* Warm Amber Power / Playing Jewel Light */}
      <mesh position={[0.56, 0.125, 0.548]}>
        <sphereGeometry args={[0.022, 12, 12]} />
        <meshStandardMaterial
          color={isPlaying ? '#FFB84D' : '#574838'}
          emissive={isPlaying ? '#FF9824' : '#000000'}
          emissiveIntensity={isPlaying ? 2.4 : 0}
          roughness={0.25}
        />
      </mesh>

      {isPlaying ? (
        <pointLight position={[0.56, 0.2, 0.65]} intensity={0.45} distance={2.0} color="#FFA940" />
      ) : null}

      {/* Spinning Vinyl Platter & Concentric Grooved Record */}
      <group ref={discRef} position={[-0.12, 0.285, -0.02]}>
        {/* Aluminum platter */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.43, 0.022, 36]} />
          <meshStandardMaterial color="#9A948A" roughness={0.35} metalness={0.75} />
        </mesh>
        {/* Glossy vinyl record with concentric micro-groove sheen */}
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <cylinderGeometry args={[0.4, 0.4, 0.008, 40]} />
          <meshPhysicalMaterial
            color="#100F10"
            roughnessMap={grooveRoughTex}
            roughness={0.85}
            metalness={0.22}
            clearcoat={0.82}
            clearcoatRoughness={0.18}
          />
        </mesh>
        {/* Tangerine record label */}
        <mesh position={[0, 0.021, 0]}>
          <cylinderGeometry args={[0.145, 0.145, 0.004, 24]} />
          <meshStandardMaterial color="#E86F2C" roughness={0.62} />
        </mesh>
        {/* Brass spindle */}
        <mesh position={[0, 0.036, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.032, 12]} />
          <meshStandardMaterial color="#DFBD63" roughness={0.2} metalness={0.9} />
        </mesh>
      </group>

      {/* Pivoting Brass Tonearm (initial rotation = +0.28 parked on rest) */}
      <group ref={armRef} position={[0.46, 0.31, -0.32]} rotation={[0, 0.28, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.06, 0.07, 0.06, 16]} />
          <meshStandardMaterial color="#D4AF4C" roughness={0.24} metalness={0.86} />
        </mesh>
        <mesh position={[-0.06, 0.03, 0.28]} rotation={[Math.PI / 2, 0, 0.2]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.58, 12]} />
          <meshStandardMaterial color="#E0BE66" roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh position={[-0.12, 0.015, 0.55]} rotation={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.058, 0.034, 0.095]} />
          <meshStandardMaterial color="#231F1D" roughness={0.5} metalness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Interactive Desk Polaroid Photo that glides smoothly toward the camera on click
 * and flips 180° on a second click to reveal the localized PT/ES handwritten back note.
 */
function PolaroidCard({
  id,
  primaryPhotoUrl,
  fallbackPhotoUrl,
  note,
  restPosition,
  restRotationY,
  isActive,
  onSelect,
}: {
  readonly id: 1 | 2;
  readonly primaryPhotoUrl: string;
  readonly fallbackPhotoUrl: string;
  readonly note: PolaroidNote;
  readonly restPosition: readonly [number, number, number];
  readonly restRotationY: number;
  readonly isActive: boolean;
  readonly onSelect: (id: 1 | 2 | null) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null);
  useCursor(hovered);

  const cardRef = useRef<THREE.Group>(null);
  const flipRef = useRef<THREE.Group>(null);
  const { camera } = useThree();

  const tmpDir = useMemo(() => new THREE.Vector3(), []);
  const tmpTargetPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLookMat = useMemo(() => new THREE.Matrix4(), []);
  const tmpTargetQuat = useMemo(() => new THREE.Quaternion(), []);
  const restQuat = useMemo(() => {
    const euler = new THREE.Euler(-Math.PI / 2, 0, restRotationY, 'XYZ');
    return new THREE.Quaternion().setFromEuler(euler);
  }, [restRotationY]);

  useEffect(() => {
    let mounted = true;
    void loadImageWithFallback(primaryPhotoUrl, fallbackPhotoUrl).then((img) => {
      if (mounted) setPhotoImg(img);
    });
    return () => {
      mounted = false;
    };
  }, [primaryPhotoUrl, fallbackPhotoUrl]);

  useEffect(() => {
    if (!isActive) {
      setIsFlipped(false);
    }
  }, [isActive]);

  const frontTex = useMemo(() => createPolaroidFrontTexture(photoImg, note), [photoImg, note]);
  const backTex = useMemo(() => createPolaroidBackTexture(note), [note]);

  useEffect(() => {
    return () => {
      frontTex.dispose();
      backTex.dispose();
    };
  }, [frontTex, backTex]);

  useFrame(() => {
    const card = cardRef.current;
    const flipper = flipRef.current;
    if (!card || !flipper) return;

    if (isActive) {
      // Float directly in front of the active camera
      camera.getWorldDirection(tmpDir);
      tmpTargetPos.copy(camera.position).addScaledVector(tmpDir, 2.35);

      tmpLookMat.lookAt(tmpTargetPos, camera.position, camera.up);
      tmpTargetQuat.setFromRotationMatrix(tmpLookMat);

      card.position.lerp(tmpTargetPos, 0.12);
      card.quaternion.slerp(tmpTargetQuat, 0.12);
    } else {
      const hoverLift = hovered ? 0.04 : 0;
      tmpTargetPos.set(restPosition[0], restPosition[1] + hoverLift, restPosition[2]);
      card.position.lerp(tmpTargetPos, 0.12);
      card.quaternion.slerp(restQuat, 0.12);
    }

    const targetFlipY = isActive && isFlipped ? Math.PI : 0;
    flipper.rotation.y = THREE.MathUtils.lerp(flipper.rotation.y, targetFlipY, 0.12);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!isActive) {
      onSelect(id);
    } else {
      setIsFlipped((prev) => !prev);
    }
  };

  const cardW = 1.04;
  const cardH = 1.26;

  return (
    <group
      ref={cardRef}
      position={[restPosition[0], restPosition[1], restPosition[2]]}
      quaternion={restQuat}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <group ref={flipRef}>
        {/* Cardstock body */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[cardW, cardH, 0.012]} />
          <meshStandardMaterial color="#F5F0E4" roughness={0.88} />
        </mesh>
        {/* Front Polaroid face */}
        <mesh position={[0, 0, 0.007]}>
          <planeGeometry args={[cardW, cardH]} />
          <meshStandardMaterial map={frontTex} roughness={0.62} metalness={0.02} />
        </mesh>
        {/* Back handwritten note face */}
        <mesh position={[0, 0, -0.007]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[cardW, cardH]} />
          <meshStandardMaterial map={backTex} roughness={0.9} metalness={0} />
        </mesh>
      </group>
    </group>
  );
}

export function DiegeticProps({
  isRadioPlaying,
  activePolaroid,
  stampPressCount,
  stampShakeCount,
  onTriggerStamp,
  onToggleRadio,
  onSelectPolaroid,
}: DiegeticPropsProps) {
  const { t } = useLanguage();
  const { walnutDiff, walnutNor, walnutRough } = useTexture({
    walnutDiff: assetUrl('textures/walnut/diff.jpg'),
    walnutNor: assetUrl('textures/walnut/nor.jpg'),
    walnutRough: assetUrl('textures/walnut/rough.jpg'),
  });

  useMemo(() => {
    walnutDiff.colorSpace = THREE.SRGBColorSpace;
  }, [walnutDiff]);

  return (
    <group>
      {/* 1. Wooden Stamp & Brass Ink Pad */}
      <WoodenStampProp
        stampPressCount={stampPressCount}
        stampShakeCount={stampShakeCount}
        walnutMap={walnutDiff}
        walnutNor={walnutNor}
        walnutRough={walnutRough}
        onTriggerStamp={onTriggerStamp}
      />

      {/* 2. Vintage Vinyl Mini-Turntable / Radio */}
      <VintageRadioProp
        isPlaying={isRadioPlaying}
        walnutMap={walnutDiff}
        walnutNor={walnutNor}
        walnutRough={walnutRough}
        onToggleRadio={onToggleRadio}
      />

      {/* 3. Two Clickable Desk Polaroids (auto-upgrades when polaroid-1.jpg / polaroid-2.jpg are added) */}
      <PolaroidCard
        id={1}
        primaryPhotoUrl={assetUrl('assets/polaroid-1.jpg')}
        fallbackPhotoUrl={assetUrl('assets/profile-photo.jpg')}
        note={t.polaroids[0]}
        restPosition={[-3.25, 0.015, 2.08]}
        restRotationY={0.28}
        isActive={activePolaroid === 1}
        onSelect={onSelectPolaroid}
      />

      <PolaroidCard
        id={2}
        primaryPhotoUrl={assetUrl('assets/polaroid-2.jpg')}
        fallbackPhotoUrl={assetUrl('assets/antigua-photo.jpg')}
        note={t.polaroids[1]}
        restPosition={[3.05, 0.015, 2.34]}
        restRotationY={-0.34}
        isActive={activePolaroid === 2}
        onSelect={onSelectPolaroid}
      />
    </group>
  );
}

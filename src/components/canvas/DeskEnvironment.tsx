import { useEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS } from '@/constants/tokens';
import { assetUrl } from '@/utils/assetUrl';
import { CustomGlbProp } from './CustomGlbProp';
import { DiegeticProps, type DiegeticPropsProps } from './DiegeticProps';

function createStonewareTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE4D8';
    ctx.fillRect(0, 0, 256, 256);

    let seed = 2026;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 650; i += 1) {
      ctx.fillStyle = rand() > 0.3 ? 'rgba(92, 74, 56, 0.25)' : 'rgba(176, 152, 122, 0.22)';
      ctx.beginPath();
      ctx.arc(rand() * 256, rand() * 256, 0.7 + rand() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTangerinePeelTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = w;
  b.height = h;
  const bCtx = b.getContext('2d');

  if (ctx && bCtx) {
    ctx.fillStyle = '#EB7024';
    ctx.fillRect(0, 0, w, h);
    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, w, h);

    let seed = 60826;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 1600; i += 1) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 1 + rand() * 2;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 160, 68, 0.22)' : 'rgba(182, 68, 12, 0.18)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      bCtx.fillStyle = 'rgba(40, 40, 40, 0.45)';
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  return { map, bumpMap };
}

/**
 * Generates an organic botanical tangerine-branch shadow gobo mask.
 * Positioned above the key sunlight (out of camera view) and animated gently in `useFrame`,
 * it projects real, living dappled afternoon sunlight & swaying citrus-leaf shadows across the walnut desk!
 */
function createLeafGoboAlphaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    ctx.fillStyle = '#000000';

    // Window mullion cross-bar silhouette (soft photographic light framing)
    ctx.fillRect(244, 0, 18, 512);
    ctx.fillRect(0, 248, 512, 16);

    // Organic tangerine branches & leaves casting dappled shadow across the corner
    let seed = 71126;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    ctx.lineWidth = 10;
    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(0, 110);
    ctx.quadraticCurveTo(130, 150, 250, 120);
    ctx.moveTo(512, 380);
    ctx.quadraticCurveTo(390, 340, 290, 390);
    ctx.stroke();

    for (let i = 0; i < 24; i += 1) {
      const clusterLeft = i < 14;
      const cx = clusterLeft ? 40 + rand() * 210 : 300 + rand() * 190;
      const cy = clusterLeft ? 50 + rand() * 170 : 300 + rand() * 170;
      const len = 46 + rand() * 42;
      const wid = 18 + rand() * 14;
      const rot = rand() * Math.PI;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.quadraticCurveTo(0, -wid, len / 2, 0);
      ctx.quadraticCurveTo(0, wid, -len / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Keep center sunlit clear so the passport pages stay bright & razor-sharp,
    // while projecting organic swaying tangerine-leaf shadows around the outer desk
    ctx.globalCompositeOperation = 'destination-out';
    const clearCenter = ctx.createRadialGradient(256, 256, 55, 256, 256, 170);
    clearCenter.addColorStop(0, 'rgba(0,0,0,1)');
    clearCenter.addColorStop(0.68, 'rgba(0,0,0,0.85)');
    clearCenter.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = clearCenter;
    ctx.beginPath();
    ctx.arc(256, 256, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Off-camera animated botanical shadow caster ("cucoloris / gobo") that sways gently in the wind,
 * projecting lifelike dappled window-and-tangerine-leaf shadows onto the walnut desk.
 */
function AnimatedSunlightGobo() {
  const goboRef = useRef<THREE.Mesh>(null);
  const goboTex = useMemo(() => createLeafGoboAlphaTexture(), []);

  useEffect(() => {
    return () => goboTex.dispose();
  }, [goboTex]);

  useFrame(({ clock }) => {
    const m = goboRef.current;
    if (!m) return;
    const t = clock.getElapsedTime();
    m.rotation.z = Math.sin(t * 0.65) * 0.045 + Math.sin(t * 1.4) * 0.012;
    m.position.x = 1.15 + Math.cos(t * 0.5) * 0.12;
  });

  return (
    <mesh
      ref={goboRef}
      position={[1.15, 4.3, -1.65]}
      rotation={[Math.PI * 0.36, 0.25, 0]}
      castShadow
    >
      <planeGeometry args={[7.5, 7.5]} />
      {/* Invisible to camera (colorWrite=false) while casting crisp dappled sunlight shadows */}
      <meshBasicMaterial
        alphaMap={goboTex}
        alphaTest={0.5}
        colorWrite={false}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/**
 * Curated Luxury Tabletop Props resting flush on y = 0 around the leather blotter:
 * - Real Poly Haven Porcelain Teacup & Saucer on cork coaster (upper-left)
 * - Real Poly Haven Articulated Desk Lamp (back-left) casting warm tungsten pool light
 * - Real Poly Haven Ceramic Potted Plant (back-right) catching soft rim light
 * - Lacquered Navy & Gold Fountain Pen + Artisanal Stoneware Dish with 3 Dimpled Tangerines
 */
function DeskProps({
  stonewareMap,
  peelMap,
  peelBump,
  leatherNor,
  leatherRough,
}: {
  readonly stonewareMap: THREE.CanvasTexture;
  readonly peelMap: THREE.CanvasTexture;
  readonly peelBump: THREE.CanvasTexture;
  readonly leatherNor: THREE.Texture;
  readonly leatherRough: THREE.Texture;
}) {
  const steamRef = useRef<THREE.Group>(null);

  const bowlGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.62, 0.09),
      new THREE.Vector2(0.7, 0.2),
      new THREE.Vector2(0.66, 0.21),
      new THREE.Vector2(0.56, 0.11),
      new THREE.Vector2(0.38, 0.045),
      new THREE.Vector2(0.0, 0.045),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  useEffect(() => {
    return () => {
      bowlGeom.dispose();
    };
  }, [bowlGeom]);

  useFrame(({ clock }) => {
    const g = steamRef.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    g.children.forEach((child, i) => {
      const cycle = (t * 0.32 + i * 0.33) % 1;
      child.position.y = 0.42 + cycle * 0.46;
      child.position.x = Math.sin(t * 1.1 + i * 2) * 0.035;
      const scale = 0.48 + cycle * 0.78;
      child.scale.set(scale, scale, scale);
    });
  });

  return (
    <group>
      {/* Real Photographed Espresso Leather Desk Blotter framing the Passport */}
      <mesh position={[0, 0.004, 0.25]} receiveShadow>
        <boxGeometry args={[5.45, 0.008, 3.88]} />
        <meshStandardMaterial
          color="#231D1A"
          normalMap={leatherNor}
          normalScale={new THREE.Vector2(0.45, 0.45)}
          roughnessMap={leatherRough}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>

      {/* 1. Real Poly Haven Porcelain Teacup & Saucer on Cork Coaster */}
      <group position={[-3.38, 0, -1.12]}>
        <mesh position={[0, 0.018, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.56, 0.58, 0.036, 32]} />
          <meshStandardMaterial color="#8E6A46" roughness={0.94} />
        </mesh>
        <CustomGlbProp
          url="models/tea-set/tea_set_01_1k.gltf"
          onlyNodes={['tea_set_01_saucer_circular_04']}
          position={[0, 0.036, 0]}
          scale={5.2}
          centerXZ
          groundToZero
        />
        <CustomGlbProp
          url="models/tea-set/tea_set_01_1k.gltf"
          onlyNodes={['tea_set_01_cup_small_01']}
          position={[0, 0.09, 0]}
          rotation={[0, -0.6, 0]}
          scale={5.2}
          centerXZ
          groundToZero
        />
        <mesh position={[0, 0.36, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.19, 20]} />
          <meshPhysicalMaterial color="#3E2412" roughness={0.18} clearcoat={0.72} />
        </mesh>
        <group ref={steamRef}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0.48 + i * 0.14, 0]}>
              <sphereGeometry args={[0.06, 10, 10]} />
              <meshStandardMaterial color="#FFF8EC" transparent opacity={0.1} depthWrite={false} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 2. Real Poly Haven Articulated Desk Lamp + Warm Tungsten Pool Light */}
      <group position={[-4.6, 0, -2.1]}>
        <CustomGlbProp
          url="models/desk-lamp/desk_lamp_arm_01_1k.gltf"
          position={[0, 0, 0]}
          rotation={[0, 0.62, 0]}
          scale={3.1}
          groundToZero
        />
        <pointLight position={[0.75, 1.55, 0.58]} intensity={1.15} distance={7.5} color="#FFD89A" />
      </group>

      {/* 3. Real Poly Haven Ceramic Potted Plant (Back-Right) */}
      <CustomGlbProp
        url="models/plant/potted_plant_01_1k.gltf"
        position={[4.65, 0, -2.2]}
        rotation={[0, -0.45, 0]}
        scale={1.45}
        groundToZero
      />

      {/* 4. Lacquered Navy & Gold Fountain Pen */}
      <group position={[3.06, 0.055, 0.42]} rotation={[0, -0.22, Math.PI / 2]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.046, 0.052, 1.32, 20]} />
          <meshPhysicalMaterial
            color={COLORS.leatherNavy}
            roughness={0.16}
            metalness={0.12}
            clearcoat={0.95}
            clearcoatRoughness={0.1}
          />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.054, 0.054, 0.08, 20]} />
          <meshStandardMaterial color="#E9C65A" roughness={0.2} metalness={0.88} />
        </mesh>
        <mesh position={[0, 0.67, 0]}>
          <sphereGeometry args={[0.046, 14, 14]} />
          <meshStandardMaterial color="#E9C65A" roughness={0.2} metalness={0.88} />
        </mesh>
        <mesh position={[0.056, 0.38, 0]}>
          <boxGeometry args={[0.015, 0.42, 0.024]} />
          <meshStandardMaterial color="#E9C65A" roughness={0.2} metalness={0.88} />
        </mesh>
        <mesh position={[0, -0.77, 0]} rotation={[Math.PI, 0, 0]} castShadow>
          <coneGeometry args={[0.044, 0.24, 16]} />
          <meshStandardMaterial color="#E9C65A" roughness={0.18} metalness={0.92} />
        </mesh>
      </group>

      {/* 5. Artisanal Curved Stoneware Dish with 3 Dimpled Fresh Tangerines */}
      <group position={[3.45, 0, -1.12]}>
        <mesh geometry={bowlGeom} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={stonewareMap}
            roughness={0.42}
            clearcoat={0.35}
            clearcoatRoughness={0.3}
          />
        </mesh>
        {[
          { pos: [-0.2, 0.24, 0.11] as const, r: 0.23 },
          { pos: [0.22, 0.23, 0.07] as const, r: 0.21 },
          { pos: [0.02, 0.25, -0.21] as const, r: 0.22 },
        ].map((fruit, idx) => (
          <group key={idx} position={[fruit.pos[0], fruit.pos[1], fruit.pos[2]]}>
            <mesh scale={[1, 0.86, 1]} castShadow receiveShadow>
              <sphereGeometry args={[fruit.r, 20, 20]} />
              <meshPhysicalMaterial
                map={peelMap}
                bumpMap={peelBump}
                bumpScale={0.018}
                roughness={0.44}
                clearcoat={0.28}
                clearcoatRoughness={0.38}
              />
            </mesh>
            <mesh position={[0, fruit.r * 0.85, 0]}>
              <cylinderGeometry args={[0.015, 0.028, 0.028, 6]} />
              <meshStandardMaterial color="#436A34" roughness={0.85} />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.08, 0.44, 0.14]} rotation={[0.32, 0.45, -0.42]}>
          <planeGeometry args={[0.24, 0.11]} />
          <meshStandardMaterial color="#487C3D" roughness={0.68} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Intimate Luxury Tabletop Vignette:
 * Seamless photographed Poly Haven Walnut surface dissolving smoothly into warm studio fog
 * (zero boxy walls, zero broken plaster UVs), bathed in animated dappled tangerine-leaf sunlight.
 */
export function DeskEnvironment({
  isRadioPlaying,
  activePolaroid,
  stampPressCount,
  stampShakeCount,
  onTriggerStamp,
  onToggleRadio,
  onSelectPolaroid,
}: DiegeticPropsProps) {
  const { walnutDiff, walnutNor, walnutRough, leatherNor, leatherRough } = useTexture({
    walnutDiff: assetUrl('textures/walnut/diff.jpg'),
    walnutNor: assetUrl('textures/walnut/nor.jpg'),
    walnutRough: assetUrl('textures/walnut/rough.jpg'),
    leatherNor: assetUrl('textures/leather/nor.jpg'),
    leatherRough: assetUrl('textures/leather/rough.jpg'),
  });

  const walnutProps = useMemo(() => {
    walnutDiff.colorSpace = THREE.SRGBColorSpace;
    [walnutDiff, walnutNor, walnutRough].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 5);
      t.anisotropy = 8;
    });
    [leatherNor, leatherRough].forEach((t) => {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(4, 3);
      t.anisotropy = 8;
    });
    return {
      map: walnutDiff,
      normalMap: walnutNor,
      roughnessMap: walnutRough,
    };
  }, [walnutDiff, walnutNor, walnutRough, leatherNor, leatherRough]);

  const stonewareMap = useMemo(() => createStonewareTexture(), []);
  const peelTextures = useMemo(() => createTangerinePeelTextures(), []);

  useEffect(() => {
    return () => {
      stonewareMap.dispose();
      peelTextures.map.dispose();
      peelTextures.bumpMap.dispose();
    };
  }, [stonewareMap, peelTextures]);

  return (
    <group>
      {/* Expansive Seamless Photographed Walnut Tabletop dissolving into studio fog */}
      <mesh
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        onClick={() => {
          if (activePolaroid !== null) {
            onSelectPolaroid(null);
          }
        }}
      >
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial {...walnutProps} roughness={0.76} metalness={0.04} />
      </mesh>

      {/* Animated Off-Camera Botanical Sunlight Gobo projecting dappled leaf shadows */}
      <AnimatedSunlightGobo />

      {/* Curated Poly Haven .gltf & Bespoke Props */}
      <DeskProps
        stonewareMap={stonewareMap}
        peelMap={peelTextures.map}
        peelBump={peelTextures.bumpMap}
        leatherNor={leatherNor}
        leatherRough={leatherRough}
      />

      {/* Interactive Diegetic Desk Props: Wooden Stamp, Vintage Vinyl Radio & 2 Polaroids */}
      <DiegeticProps
        isRadioPlaying={isRadioPlaying}
        activePolaroid={activePolaroid}
        stampPressCount={stampPressCount}
        stampShakeCount={stampShakeCount}
        onTriggerStamp={onTriggerStamp}
        onToggleRadio={onToggleRadio}
        onSelectPolaroid={onSelectPolaroid}
      />
    </group>
  );
}

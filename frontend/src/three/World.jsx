import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Stars } from "@react-three/drei";
import { world } from "@/lib/world";
import { glowTexture, nightFactor, tcol } from "./palette";
import { Fiber, Lamps, PlayerCar, PublicWifi, Road, Sidewalk } from "./Street";
import { Billboard, Buildings, Fireworks, FerrisWheel, Heli } from "./City";
import {
  AssetNature,
  AssetTraffic,
  SeaHighlights,
  SEA_CENTER_X,
  SEA_CENTER_Z,
  SEA_WIDTH,
} from "./AssetModels";

const KEYS = [
  { p: 0, pos: [0, 2.8, 14], look: [-2, 2, -10] },
  { p: 0.17, pos: [5, 7, -30], look: [19, 11, -72] },
  { p: 0.36, pos: [-2, 30, -70], look: [6, 0, -135] },
  { p: 0.55, pos: [6, 12, -118], look: [30, 22, -170] },
  { p: 0.74, pos: [-8, 8, -165], look: [-34, 18, -205] },
  { p: 1, pos: [2, 16, -215], look: [40, 30, -290] },
];
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const L1 = new THREE.Vector3();
const L2 = new THREE.Vector3();
const look = new THREE.Vector3();

function sample(p, outPos, outLook) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const k0 = KEYS[i];
  const k1 = KEYS[i + 1];
  const f = THREE.MathUtils.smoothstep(p, k0.p, k1.p);
  outPos.copy(A.fromArray(k0.pos)).lerp(B.fromArray(k1.pos), f);
  outLook.copy(L1.fromArray(k0.look)).lerp(L2.fromArray(k1.look), f);
}

function CameraRig() {
  const { camera, scene } = useThree();
  const s = useRef({ p: 0, tod: 1 });
  const pos = useMemo(() => new THREE.Vector3(), []);
  const aim = useMemo(() => new THREE.Vector3(-2, 2, -10), []);
  const fogColor = useMemo(() => new THREE.Color(), []);
  useMemo(() => { scene.fog = new THREE.Fog("#ff6b8a", 80, 720); }, [scene]);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 3);
    s.current.p += (world.progress - s.current.p) * k;
    const autoTod = 1 + THREE.MathUtils.smoothstep(world.progress, 0.05, 0.85);
    const target = world.todOverride ?? autoTod;
    s.current.tod += (target - s.current.tod) * (1 - Math.exp(-dt * 2));
    world.tod = s.current.tod;
    sample(s.current.p, pos, look);
    pos.x += world.mouse.x * 1.4;
    pos.y += world.mouse.y * 0.7;
    const cameraEase = 1 - Math.exp(-dt * 8);
    camera.position.lerp(pos, cameraEase);
    aim.lerp(look, cameraEase);
    camera.lookAt(aim);
    tcol("fog", world.tod, fogColor);
    scene.fog.color.copy(fogColor);
    scene.background = fogColor;
  });
  return null;
}

const SKY_VERT = "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }";
const SKY_FRAG = `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP;
void main(){ float h = vP.y; vec3 c = h > 0.06 ? mix(mid, top, smoothstep(0.06, 0.5, h)) : mix(bot, mid, smoothstep(-0.04, 0.06, h)); gl_FragColor = vec4(c, 1.0); }`;

function Sky() {
  const uniforms = useMemo(() => ({ top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() } }), []);
  const ref = useRef();
  useFrame(({ camera }) => {
    tcol("skyTop", world.tod, uniforms.top.value);
    tcol("skyMid", world.tod, uniforms.mid.value);
    tcol("skyBot", world.tod, uniforms.bot.value);
    ref.current.position.copy(camera.position);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[900, 32, 16]} />
      <shaderMaterial uniforms={uniforms} vertexShader={SKY_VERT} fragmentShader={SKY_FRAG} side={THREE.BackSide} depthWrite={false} fog={false} />
    </mesh>
  );
}

function Sun() {
  const group = useRef();
  const core = useRef();
  const glow = useRef();
  const flares = useRef([]);
  const tex = useMemo(glowTexture, []);
  const c = useMemo(() => new THREE.Color(), []);
  const tmpV = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }, dt) => {
    const tod = world.tod;
    const y = tod < 1 ? THREE.MathUtils.lerp(260, 36, tod) : THREE.MathUtils.lerp(36, -70, tod - 1);
    group.current.position.set(-230, y, -620);
    group.current.lookAt(camera.position);
    tcol("sun", tod, c);
    core.current.material.color.copy(c);
    glow.current.material.color.copy(c);
    world.flare = Math.max(0, world.flare - dt * 0.6);
    glow.current.scale.setScalar(260 * (1 + world.flare * 1.6));
    flares.current.forEach((f, i) => {
      if (!f) return;
      tmpV.copy(group.current.position).lerp(camera.position, 0.25 + i * 0.18);
      f.position.copy(tmpV).sub(group.current.position);
      f.material.opacity = world.flare * 0.7;
    });
  });
  return (
    <group ref={group}>
      <mesh ref={core} renderOrder={1} onClick={(e) => { e.stopPropagation(); world.flare = 1; }}>
        <circleGeometry args={[58, 48]} />
        <meshBasicMaterial toneMapped={false} fog={false} depthWrite={false} />
      </mesh>
      <sprite ref={glow} renderOrder={0} position={[0, 0, -6]}>
        <spriteMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </sprite>
      {[0, 1, 2].map((i) => (
        <sprite key={i} ref={(r) => (flares.current[i] = r)} scale={[18 - i * 4, 18 - i * 4, 1]}>
          <spriteMaterial map={tex} color={["#FF2E93", "#00E5D4", "#FFC857"][i]} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      ))}
    </group>
  );
}

function Ground({ quality }) {
  const sea = useRef();
  const land = useRef();
  const sand = useRef();
  const c = useMemo(() => new THREE.Color(), []);
  const segmentCount = quality === "low" ? 64 : 108;
  const seaGeometry = useMemo(
    () => new THREE.PlaneGeometry(SEA_WIDTH, 1400, segmentCount, Math.round(segmentCount * 1.4)),
    [segmentCount],
  );
  const seaMaterial = useMemo(() => {
    const material = new THREE.MeshPhysicalMaterial({
      metalness: 0.34,
      roughness: 0.28,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        float waterHeight(vec2 p) {
          return sin(p.x * 0.023 + uTime * 1.1) * 0.26
            + sin(p.y * 0.018 - uTime * 0.8) * 0.22
            + sin((p.x + p.y) * 0.035 + uTime * 1.4) * 0.08;
        }
        vec2 waterSlope(vec2 p) {
          float diagonal = cos((p.x + p.y) * 0.035 + uTime * 1.4) * 0.08 * 0.035;
          return vec2(
            cos(p.x * 0.023 + uTime * 1.1) * 0.26 * 0.023 + diagonal,
            cos(p.y * 0.018 - uTime * 0.8) * 0.22 * 0.018 + diagonal
          );
        }`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        objectNormal = normalize(objectNormal + vec3(-waterSlope(position.xy), 0.0));`,
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.z += waterHeight(position.xy);`,
      );
      material.userData.shader = shader;
    };
    material.customProgramCacheKey = () => "seven-net-water-waves-v1";
    return material;
  }, []);

  useFrame(({ clock }) => {
    sea.current.material.color.copy(tcol("sea", world.tod, c));
    sea.current.material.roughness = THREE.MathUtils.lerp(0.3, 0.2, nightFactor(world.tod));
    const shader = sea.current.material.userData.shader;
    if (shader) shader.uniforms.uTime.value = clock.elapsedTime;
    land.current.material.color.copy(tcol("ground", world.tod, c));
    sand.current.material.color.copy(tcol("sand", world.tod, c));
  });
  return (
    <group>
      <mesh ref={sea} geometry={seaGeometry} rotation={[-Math.PI / 2, 0, 0]} position={[SEA_CENTER_X, -0.1, SEA_CENTER_Z]}>
        <primitive object={seaMaterial} attach="material" />
      </mesh>
      <mesh ref={sand} rotation={[-Math.PI / 2, 0, 0]} position={[-10.5, 0, -180]}>
        <planeGeometry args={[9, 480]} />
        <meshStandardMaterial roughness={1} />
      </mesh>
      <mesh ref={land} rotation={[-Math.PI / 2, 0, 0]} position={[294, 0, -300]}>
        <planeGeometry args={[600, 1400]} />
        <meshStandardMaterial roughness={0.95} />
      </mesh>
    </group>
  );
}

function Lights() {
  const dir = useRef();
  const hemi = useRef();
  const stars = useRef();
  const c = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const n = nightFactor(world.tod);
    dir.current.color.copy(tcol("light", world.tod, c));
    dir.current.intensity = THREE.MathUtils.lerp(world.tod < 1 ? 2 - world.tod * 0.6 : 1.4, 0.35, n);
    hemi.current.intensity = THREE.MathUtils.lerp(0.9, 0.35, n);
    if (stars.current) stars.current.visible = n > 0.35;
  });
  return (
    <>
      <directionalLight ref={dir} position={[-120, 80, -200]} />
      <hemisphereLight ref={hemi} args={["#ffb0d8", "#1a0b3b", 0.8]} />
      <group ref={stars}><Stars radius={420} depth={80} count={3000} factor={5} fade speed={0.6} /></group>
    </>
  );
}

function Scene({ quality }) {
  return (
    <>
      <CameraRig />
      <Sky />
      <Sun />
      <Lights />
      <Ground quality={quality} />
      <SeaHighlights quality={quality} />
      <Sparkles count={quality === "low" ? 40 : 120} scale={[240, 2, 420]} position={[-140, 1, -360]} size={8} speed={0.4} color="#FFC857" />
      <Road />
      <Sidewalk />
      <Lamps />
      <PublicWifi quality={quality} />
      <Suspense fallback={null}>
        <AssetTraffic quality={quality} />
        <AssetNature quality={quality} />
      </Suspense>
      <Fiber quality={quality} />
      <PlayerCar />
      <Buildings quality={quality} />
      <FerrisWheel />
      <Billboard />
      <Heli />
      <Fireworks quality={quality} />
    </>
  );
}

export default function World({ quality }) {
  return (
    <Canvas
      data-testid="world-canvas"
      dpr={quality === "low" ? [1, 1.2] : [1, 1.5]}
      camera={{ fov: 55, near: 0.5, far: 1500, position: [0, 2.8, 14] }}
      gl={{ antialias: quality !== "low", powerPreference: "high-performance" }}
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
      aria-hidden="true"
    >
      <Scene quality={quality} />
    </Canvas>
  );
}

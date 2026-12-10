import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MOTTO, world } from "@/lib/world";
import { makeCanvasTexture, nightFactor, rng } from "./palette";
import { Helicopter } from "./Vehicles";
import { DetailedBuilding } from "./AssetModels";

const tmp = new THREE.Object3D();
const NEON = ["#FF2E93", "#00E5D4", "#FFC857", "#8B2FC9", "#0B55DB"];

const windowTexture = () =>
  makeCanvasTexture(64, 256, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    const lit = ["#ffd28a", "#ff7fc1", "#7ff6ec", "#ffffff"];
    for (let y = 4; y < h; y += 10) {
      for (let x = 4; x < w; x += 10) {
        if (Math.random() < 0.45) {
          g.fillStyle = lit[Math.floor(Math.random() * lit.length)];
          g.fillRect(x, y, 5, 6);
        }
      }
    }
  });

export function Buildings({ quality }) {
  const list = useMemo(() => {
    const r = rng(42);
    const out = [
      { x: 34, z: -70, h: 30, w: 8, d: 9, c: new THREE.Color("#1b1a4a") },
      { x: 34, z: -150, h: 42, w: 8, d: 9, c: new THREE.Color("#1b1a4a") },
    ];
    const target = quality === "low" ? 70 : 150;
    while (out.length < target) {
      const x = 32 + r() * 105;
      const z = -10 - r() * 360;
      if (x < 48 && (Math.abs(z + 70) < 14 || Math.abs(z + 150) < 14)) continue;
      const h = 8 + Math.pow(r(), 1.6) * 75 * (x < 50 ? 0.7 : 1);
      out.push({ x, z, h, w: 5 + r() * 7, d: 5 + r() * 7, c: new THREE.Color().setHSL(0.72 + r() * 0.1, 0.4, 0.12 + r() * 0.08) });
    }
    return out;
  }, [quality]);
  const detailedBuildings = useMemo(
    () => list.filter((_, index) => index < 2 || index % 20 === 0),
    [list],
  );
  const simpleBuildings = useMemo(
    () => list.filter((_, index) => index >= 2 && index % 20 !== 0),
    [list],
  );
  const tex = useMemo(windowTexture, []);
  const mesh = useRef();
  const tops = useRef();
  const topList = useMemo(() => simpleBuildings.filter((_, i) => i % 3 === 0), [simpleBuildings]);
  useLayoutEffect(() => {
    simpleBuildings.forEach((b, i) => {
      tmp.position.set(b.x, b.h / 2, b.z);
      tmp.scale.set(b.w, b.h, b.d);
      tmp.rotation.set(0, 0, 0);
      tmp.updateMatrix();
      mesh.current.setMatrixAt(i, tmp.matrix);
      mesh.current.setColorAt(i, b.c);
    });
    topList.forEach((b, i) => {
      tmp.position.set(b.x, b.h + 0.2, b.z);
      tmp.scale.set(b.w + 0.3, 0.35, b.d + 0.3);
      tmp.updateMatrix();
      tops.current.setMatrixAt(i, tmp.matrix);
      tops.current.setColorAt(i, new THREE.Color(NEON[i % NEON.length]));
    });
    [mesh, tops].forEach((m) => {
      m.current.instanceMatrix.needsUpdate = true;
      m.current.instanceColor.needsUpdate = true;
    });
  }, [simpleBuildings, topList]);
  useFrame(() => {
    const n = nightFactor(world.tod);
    mesh.current.material.emissiveIntensity = 0.12 + n * 1.5;
    tops.current.material.opacity = 0.25 + n * 0.75;
  });
  return (
    <group>
      <instancedMesh ref={mesh} args={[undefined, undefined, simpleBuildings.length]}>
        <boxGeometry />
        <meshStandardMaterial emissive="#ffffff" emissiveMap={tex} roughness={0.7} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={tops} args={[undefined, undefined, topList.length]}>
        <boxGeometry />
        <meshBasicMaterial toneMapped={false} transparent />
      </instancedMesh>
      <Suspense fallback={null}>
        {detailedBuildings.map((building, index) => (
          <DetailedBuilding key={`${building.x}-${building.z}`} building={building} index={index} />
        ))}
      </Suspense>
    </group>
  );
}

export function FerrisWheel() {
  const wheel = useRef();
  const cabins = 12;
  useFrame((_, dt) => {
    if (wheel.current) wheel.current.rotation.z += dt * 0.12;
  });
  return (
    <group position={[-34, 0, -205]} rotation={[0, Math.PI / 2.4, 0]}>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[40, 0.6, 12]} />
        <meshStandardMaterial color="#3a2a4a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.65, 6]}>
        <boxGeometry args={[40, 0.1, 0.2]} />
        <meshBasicMaterial color="#00E5D4" toneMapped={false} />
      </mesh>
      {[-2.5, 2.5].map((x) => (
        <mesh key={x} position={[0, 11, x]} rotation={[x > 0 ? 0.15 : -0.15, 0, 0]}>
          <boxGeometry args={[0.6, 23, 0.6]} />
          <meshStandardMaterial color="#2b2448" />
        </mesh>
      ))}
      <group ref={wheel} position={[0, 22, 0]}>
        <mesh>
          <torusGeometry args={[17, 0.3, 8, 64]} />
          <meshBasicMaterial color="#FF2E93" toneMapped={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[12, 0.18, 6, 48]} />
          <meshBasicMaterial color="#00E5D4" toneMapped={false} />
        </mesh>
        {Array.from({ length: cabins }, (_, i) => {
          const a = (i / cabins) * Math.PI * 2;
          return (
            <group key={i}>
              <mesh rotation={[0, 0, a]} position={[Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0]}>
                <boxGeometry args={[17, 0.12, 0.12]} />
                <meshBasicMaterial color="#C9B8E8" />
              </mesh>
              <mesh position={[Math.cos(a) * 17, Math.sin(a) * 17 - 1, 0]}>
                <boxGeometry args={[1.6, 1.6, 1.6]} />
                <meshBasicMaterial color={NEON[i % NEON.length]} toneMapped={false} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

function drawMotto(g, w, h, line) {
  const grd = g.createLinearGradient(0, 0, w, 0);
  grd.addColorStop(0, "#8B2FC9");
  grd.addColorStop(0.4, "#FF2E93");
  grd.addColorStop(0.75, "#FF6B35");
  grd.addColorStop(1, "#FFC857");
  g.fillStyle = "#12072b";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#0B55DB";
  g.lineWidth = 10;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = "#C9B8E8";
  g.font = "bold 34px Orbitron, sans-serif";
  g.fillText("SEVEN.NET · FIBER OPTIK", 46, 78);
  g.fillStyle = grd;
  g.font = "italic 150px Anton, Impact, sans-serif";
  g.fillText(line.toUpperCase(), 46, 280);
}

export function Billboard() {
  const tex = useMemo(() => makeCanvasTexture(1024, 380, (g, w, h) => drawMotto(g, w, h, MOTTO[0])), []);
  const shown = useRef(0);
  useFrame(() => {
    if (shown.current !== world.mottoIndex) {
      shown.current = world.mottoIndex;
      const c = tex.image;
      drawMotto(c.getContext("2d"), c.width, c.height, MOTTO[world.mottoIndex]);
      tex.needsUpdate = true;
    }
  });
  const next = (e) => {
    e.stopPropagation();
    world.mottoIndex = (world.mottoIndex + 1) % MOTTO.length;
  };
  return (
    <group position={[19, 0, -72]} rotation={[0, -0.55, 0]}>
      {[-6, 6].map((x) => (
        <mesh key={x} position={[x, 5, 0]}>
          <boxGeometry args={[0.5, 10, 0.5]} />
          <meshStandardMaterial color="#2b2448" />
        </mesh>
      ))}
      <mesh position={[0, 13, 0]} onClick={next} onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
        <planeGeometry args={[20, 7.4]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
      <mesh position={[0, 13, -0.1]}>
        <planeGeometry args={[20.8, 8.2]} />
        <meshBasicMaterial color="#FF2E93" toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Heli() {
  const ref = useRef();
  const roll = useRef(0);
  useFrame(({ clock }, dt) => {
    const a = clock.elapsedTime * 0.12;
    ref.current.position.set(40 + Math.cos(a) * 70, 42 + Math.sin(a * 3) * 3, -150 + Math.sin(a) * 70);
    ref.current.rotation.y = -a + Math.PI;
    if (world.heliRoll > 0) {
      roll.current += dt * 5;
      if (roll.current >= Math.PI * 2) {
        roll.current = 0;
        world.heliRoll = 0;
      }
    }
    ref.current.rotation.z = roll.current;
  });
  return (
    <group ref={ref} scale={1.6} onClick={(e) => { e.stopPropagation(); world.heliRoll = 1; }}>
      <Helicopter />
    </group>
  );
}

export function Fireworks({ quality }) {
  const bursts = quality === "low" ? 2 : 4;
  const N = 90;
  const data = useMemo(() => Array.from({ length: bursts }, (_, b) => ({
    born: -b * 1.3,
    center: new THREE.Vector3(),
    vel: Array.from({ length: N }, () => new THREE.Vector3().randomDirection().multiplyScalar(6 + Math.random() * 6)),
    geo: new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3)),
    color: NEON[b % NEON.length],
  })), [bursts]);
  const mats = useRef([]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const n = Math.max(nightFactor(world.tod), world.fireworks > 0 ? 1 : 0);
    if (world.fireworks > 0) world.fireworks = Math.max(0, world.fireworks - 0.003);
    data.forEach((b, i) => {
      let age = t - b.born;
      if (age > 2.6 || age < 0) {
        b.born = t + Math.random() * 1.5;
        b.center.set(30 + Math.random() * 80, 45 + Math.random() * 35, -140 - Math.random() * 180);
        age = 0;
      }
      const pos = b.geo.attributes.position.array;
      b.vel.forEach((v, k) => {
        pos[k * 3] = b.center.x + v.x * age;
        pos[k * 3 + 1] = b.center.y + v.y * age - 2.5 * age * age;
        pos[k * 3 + 2] = b.center.z + v.z * age;
      });
      b.geo.attributes.position.needsUpdate = true;
      if (mats.current[i]) mats.current[i].opacity = n * Math.max(0, 1 - age / 2.6);
    });
  });
  return data.map((b, i) => (
    <points key={i} geometry={b.geo}>
      <pointsMaterial ref={(m) => (mats.current[i] = m)} color={b.color} size={1.1} transparent depthWrite={false}
        blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  ));
}

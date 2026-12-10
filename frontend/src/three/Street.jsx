import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { world } from "@/lib/world";
import { nightFactor, rng } from "./palette";
import { SportCar } from "./Vehicles";
import { PedestrianModel } from "./AssetModels";

const tmp = new THREE.Object3D();
const wheelTmp = new THREE.Object3D();
const warm = new THREE.Color("#ffd28a");
const off = new THREE.Color("#8a84a8");
const ROAD_START = 40;
const ROAD_END = -400;
const WHEEL_OFFSETS = [[0.86, 0.36, 1.25], [-0.86, 0.36, 1.25], [0.86, 0.36, -1.25], [-0.86, 0.36, -1.25]];

export function Road() {
  const dashes = useMemo(() => {
    const out = [];
    for (let z = ROAD_START; z > ROAD_END; z -= 6) out.push(z);
    return out;
  }, []);
  const ref = useRef();
  useLayoutEffect(() => {
    dashes.forEach((z, i) => {
      tmp.position.set(0, 0.03, z);
      tmp.rotation.set(-Math.PI / 2, 0, 0);
      tmp.updateMatrix();
      ref.current.setMatrixAt(i, tmp.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [dashes]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, (ROAD_START + ROAD_END) / 2]}>
        <planeGeometry args={[12, ROAD_START - ROAD_END]} />
        <meshStandardMaterial color="#1b1530" roughness={0.85} />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, dashes.length]}>
        <planeGeometry args={[0.25, 2.6]} />
        <meshBasicMaterial color="#FFC857" toneMapped={false} />
      </instancedMesh>
      {[-6, 6].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, (ROAD_START + ROAD_END) / 2]}>
          <planeGeometry args={[0.18, ROAD_START - ROAD_END]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export function Sidewalk() {
  const seams = useMemo(() => {
    const out = [];
    for (const side of [-1, 1]) {
      for (let z = ROAD_START; z > ROAD_END; z -= 8) {
        out.push({ x: side * 7.78, z });
      }
    }
    return out;
  }, []);
  const joints = useRef();

  useLayoutEffect(() => {
    seams.forEach(({ x, z }, index) => {
      tmp.position.set(x, 0.092, z);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(3, 0.012, 0.045);
      tmp.updateMatrix();
      joints.current.setMatrixAt(index, tmp.matrix);
    });
    joints.current.instanceMatrix.needsUpdate = true;
  }, [seams]);

  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 7.78, 0.045, (ROAD_START + ROAD_END) / 2]}>
            <boxGeometry args={[3.2, 0.09, ROAD_START - ROAD_END]} />
            <meshStandardMaterial color="#373347" roughness={0.92} />
          </mesh>
          <mesh position={[side * 6.08, 0.12, (ROAD_START + ROAD_END) / 2]}>
            <boxGeometry args={[0.16, 0.22, ROAD_START - ROAD_END]} />
            <meshStandardMaterial color="#aaa1ba" roughness={0.82} />
          </mesh>
          <mesh position={[side * 9.47, 0.12, (ROAD_START + ROAD_END) / 2]}>
            <boxGeometry args={[0.18, 0.22, ROAD_START - ROAD_END]} />
            <meshStandardMaterial color="#625b73" roughness={0.82} />
          </mesh>
          <mesh position={[side * 9.47, 0.235, (ROAD_START + ROAD_END) / 2]}>
            <boxGeometry args={[0.035, 0.018, ROAD_START - ROAD_END]} />
            <meshBasicMaterial color="#00b8b2" toneMapped={false} transparent opacity={0.55} />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={joints} args={[undefined, undefined, seams.length]}>
        <boxGeometry />
        <meshStandardMaterial color="#666073" roughness={0.9} />
      </instancedMesh>
    </group>
  );
}

export function Lamps() {
  const step = 20;
  const spots = useMemo(() => {
    const out = [];
    for (let z = ROAD_START; z > ROAD_END; z -= step) out.push([-7.5, z], [7.5, z]);
    return out;
  }, [step]);
  const poles = useRef();
  const arms = useRef();
  const bulbs = useRef();
  const fiberArms = useRef();
  const insulators = useRef();
  const fiberCaps = useRef();
  useLayoutEffect(() => {
    spots.forEach(([x, z], i) => {
      tmp.rotation.set(0, 0, 0);
      tmp.position.set(x, 3.8, z);
      tmp.scale.set(1, 7.6, 1);
      tmp.updateMatrix();
      poles.current.setMatrixAt(i, tmp.matrix);
      tmp.position.set(x, 7.15, z);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      fiberArms.current.setMatrixAt(i, tmp.matrix);
      tmp.position.set(x * 0.9, 5.55, z);
      tmp.updateMatrix();
      arms.current.setMatrixAt(i, tmp.matrix);
      tmp.position.set(x * 0.81, 5.4, z);
      tmp.updateMatrix();
      bulbs.current.setMatrixAt(i, tmp.matrix);
      [-0.78, 0, 0.78].forEach((offset, wireIndex) => {
        tmp.position.set(x + offset, 7.43, z);
        tmp.updateMatrix();
        insulators.current.setMatrixAt(i * 3 + wireIndex, tmp.matrix);
        tmp.position.set(x + offset, 7.64, z);
        tmp.updateMatrix();
        fiberCaps.current.setMatrixAt(i * 3 + wireIndex, tmp.matrix);
      });
    });
    [poles, arms, bulbs, fiberArms, insulators, fiberCaps].forEach((m) => {
      m.current.instanceMatrix.needsUpdate = true;
    });
  }, [spots]);
  useFrame(() => {
    bulbs.current.material.color.copy(off).lerp(warm, Math.max(0.15, nightFactor(world.tod)));
  });
  return (
    <group>
      <instancedMesh ref={poles} args={[undefined, undefined, spots.length]}>
        <cylinderGeometry args={[0.14, 0.23, 1, 8]} />
        <meshStandardMaterial color="#8c765f" metalness={0.15} roughness={0.82} />
      </instancedMesh>
      <instancedMesh ref={fiberArms} args={[undefined, undefined, spots.length]}>
        <boxGeometry args={[2.2, 0.16, 0.2]} />
        <meshStandardMaterial color="#625571" metalness={0.35} roughness={0.62} />
      </instancedMesh>
      <instancedMesh ref={insulators} args={[undefined, undefined, spots.length * 3]}>
        <cylinderGeometry args={[0.055, 0.07, 0.38, 8]} />
        <meshStandardMaterial color="#dce8f4" roughness={0.34} metalness={0.16} />
      </instancedMesh>
      <instancedMesh ref={fiberCaps} args={[undefined, undefined, spots.length * 3]}>
        <sphereGeometry args={[0.075, 8, 6]} />
        <meshBasicMaterial color="#00E5D4" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={arms} args={[undefined, undefined, spots.length]}>
        <boxGeometry args={[1.6, 0.12, 0.14]} />
        <meshStandardMaterial color="#7d74a6" metalness={0.5} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, spots.length]}>
        <sphereGeometry args={[0.3, 12, 8]} />
        <meshBasicMaterial color="#ffd28a" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

export function PublicWifi({ quality }) {
  const accessPoints = useMemo(() => {
    const out = [];
    for (let z = ROAD_START - 20; z > ROAD_END; z -= 40) {
      out.push({ side: -1, z }, { side: 1, z });
    }
    return out;
  }, []);

  return (
    <group>
      {accessPoints.map(({ side, z }) => (
        <group key={`${side}-${z}`} position={[side * 7.5, 4.55, z]}>
          <mesh>
            <boxGeometry args={[0.46, 0.24, 0.3]} />
            <meshStandardMaterial color="#dce8f4" metalness={0.28} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, side * -0.16]}>
            <boxGeometry args={[0.3, 0.09, 0.025]} />
            <meshBasicMaterial color="#00E5D4" toneMapped={false} />
          </mesh>
          {[-0.13, 0.13].map((x) => (
            <mesh key={x} position={[x, 0.18, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.18, 5]} />
              <meshBasicMaterial color="#dce8f4" />
            </mesh>
          ))}
          <mesh position={[0, -0.05, side * -0.18]}>
            <sphereGeometry args={[0.035, 8, 6]} />
            <meshBasicMaterial color="#00E5D4" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <Suspense fallback={null}>
        <Walkers quality={quality} />
      </Suspense>
    </group>
  );
}

function Walkers({ quality }) {
  const count = quality === "low" ? 2 : 4;
  const people = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        side: i % 2 === 0 ? -1 : 1,
        z: ROAD_START - 35 - Math.floor(i / 2) * 112,
        speed: 1.2 + (i % 3) * 0.18,
        stride: i * 1.4,
      })),
    [count],
  );
  const walkers = useMemo(
    () =>
      people.map(() => ({
        start: new THREE.Vector3(),
        control: new THREE.Vector3(),
        end: new THREE.Vector3(),
      })),
    [people],
  );
  const connections = useMemo(
    () =>
      people.map(() => {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(16 * 3), 3));
        return geometry;
      }),
    [people],
  );

  useFrame(({ clock }, dt) => {
    const time = clock.elapsedTime;
    people.forEach((person, i) => {
      person.z -= person.speed * dt;
      if (person.z < ROAD_END) person.z = ROAD_START;

      const walker = walkers[i];
      walker.group.position.set(person.side * 8.95, 0.1, person.z);
      walker.group.rotation.y = Math.PI;

      const stationIndex = THREE.MathUtils.clamp(Math.round((20 - person.z) / 40), 0, 10);
      const stationZ = 20 - stationIndex * 40;
      const { start, control, end } = walker;
      start.set(person.side * 7.5, 4.55, stationZ);
      control.set(
        person.side * 8.15,
        3.6,
        (stationZ + person.z) / 2,
      );
      end.set(person.side * 8.95, 1.85, person.z);
      const attribute = connections[i].getAttribute("position");
      for (let point = 0; point < 16; point += 1) {
        const t = point / 15;
        const inverse = 1 - t;
        attribute.setXYZ(
          point,
          inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x,
          inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y,
          inverse * inverse * start.z + 2 * inverse * t * control.z + t * t * end.z,
        );
      }
      attribute.needsUpdate = true;
      connections[i].computeBoundingSphere();

      const opacity = 0.45 + Math.sin(time * 2.2 + person.stride) * 0.25;
      walker.waves.children.forEach((wave, waveIndex) => {
        wave.material.opacity = opacity - waveIndex * 0.08;
      });
    });
  });

  return (
    <group>
      {people.map((person, i) => (
        <group key={i}>
          <line geometry={connections[i]} frustumCulled={false}>
            <lineBasicMaterial
              color="#00E5D4"
              transparent
              opacity={0.65}
              toneMapped={false}
            />
          </line>
          <group ref={(group) => { walkers[i].group = group; }}>
            <PedestrianModel variant={i} />
            <group
              position={[0, 2.1, 0]}
              ref={(waves) => { walkers[i].waves = waves; }}
            >
              {[0.2, 0.38, 0.56].map((radius) => (
                <mesh key={radius} position={[0, 0, 0]}>
                  <torusGeometry args={[radius, 0.025, 5, 20, Math.PI]} />
                  <meshBasicMaterial
                    color="#00E5D4"
                    transparent
                    opacity={0.7}
                    toneMapped={false}
                  />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}

const CAR_COLORS = ["#FF2E93", "#00E5D4", "#FFC857", "#8B2FC9", "#0B55DB", "#FF6B35", "#f6f2ff"];

function carGeometries() {
  const body = mergeGeometries([
    new RoundedBoxGeometry(1.8, 0.6, 3.9, 3, 0.26).translate(0, 0.62, 0),
    new RoundedBoxGeometry(1.45, 0.55, 2.0, 3, 0.24).translate(0, 1.12, -0.25),
  ]);
  const wheel = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14).rotateZ(Math.PI / 2);
  const lamp = (x, z) => new THREE.SphereGeometry(0.14, 8, 6).scale(1.4, 0.8, 0.5).translate(x, 0.68, z);
  return {
    body,
    wheel,
    heads: mergeGeometries([lamp(0.6, 1.95), lamp(-0.6, 1.95)]),
    tails: mergeGeometries([lamp(0.6, -1.95), lamp(-0.6, -1.95)]),
  };
}

export function Traffic({ quality }) {
  const count = quality === "low" ? 10 : 22;
  const cars = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: count }, (_, i) => ({
      lane: i % 2 === 0 ? -3 : 3,
      z: ROAD_START - r() * (ROAD_START - ROAD_END),
      speed: 8 + r() * 10,
      wheelRotation: 0,
      color: new THREE.Color(CAR_COLORS[i % CAR_COLORS.length]),
    }));
  }, [count]);
  const body = useRef();
  const lights = useRef();
  const heads = useRef();
  const wheels = useRef();
  const geos = useMemo(() => carGeometries(), []);
  useLayoutEffect(() => {
    cars.forEach((c, i) => body.current.setColorAt(i, c.color));
    body.current.instanceColor.needsUpdate = true;
  }, [cars]);
  useFrame((_, dt) => {
    cars.forEach((c, i) => {
      const dir = c.lane < 0 ? 1 : -1;
      c.z += dir * c.speed * dt;
      if (c.z > ROAD_START) c.z = ROAD_END;
      if (c.z < ROAD_END) c.z = ROAD_START;
      c.wheelRotation = (c.wheelRotation - (c.speed / 0.36) * dt) % (Math.PI * 2);
      tmp.position.set(c.lane, 0, c.z);
      tmp.rotation.set(0, dir > 0 ? 0 : Math.PI, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      body.current.setMatrixAt(i, tmp.matrix);
      lights.current.setMatrixAt(i, tmp.matrix);
      heads.current.setMatrixAt(i, tmp.matrix);
      WHEEL_OFFSETS.forEach(([x, y, z], wheelIndex) => {
        wheelTmp.position.set(c.lane + dir * x, y, c.z + dir * z);
        wheelTmp.rotation.set(c.wheelRotation, dir > 0 ? 0 : Math.PI, 0, "YXZ");
        wheelTmp.scale.set(1, 1, 1);
        wheelTmp.updateMatrix();
        wheels.current.setMatrixAt(i * WHEEL_OFFSETS.length + wheelIndex, wheelTmp.matrix);
      });
    });
    [body, lights, heads, wheels].forEach((m) => { m.current.instanceMatrix.needsUpdate = true; });
  });
  return (
    <group>
      <instancedMesh ref={body} args={[geos.body, undefined, count]}>
        <meshStandardMaterial metalness={0.55} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={wheels} args={[geos.wheel, undefined, count * WHEEL_OFFSETS.length]}>
        <meshStandardMaterial color="#111018" roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={heads} args={[geos.heads, undefined, count]}>
        <meshBasicMaterial color="#fff3d0" toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={lights} args={[geos.tails, undefined, count]}>
        <meshBasicMaterial color="#ff2244" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

export function Palms({ quality }) {
  const step = quality === "low" ? 26 : 13;
  const palms = useMemo(() => {
    const r = rng(3);
    const out = [];
    for (let z = 8; z > ROAD_END; z -= step) out.push({ x: -10.5 - r() * 2.5, z: z + r() * 5, h: 7 + r() * 4, ph: r() * 6 });
    return out;
  }, [step]);
  const trunks = useRef();
  const leaves = useRef();
  const leafGeo = useMemo(() => new THREE.ConeGeometry(0.5, 4.2, 4).rotateX(Math.PI / 2).translate(0, 0, 2.1).scale(1, 0.25, 1), []);
  useLayoutEffect(() => {
    palms.forEach((p, i) => {
      tmp.position.set(p.x, p.h / 2, p.z);
      tmp.rotation.set(0, 0, 0.12);
      tmp.scale.set(1, p.h, 1);
      tmp.updateMatrix();
      trunks.current.setMatrixAt(i, tmp.matrix);
    });
    trunks.current.instanceMatrix.needsUpdate = true;
  }, [palms]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    palms.forEach((p, i) => {
      for (let k = 0; k < 6; k++) {
        const sway = Math.sin(t * 1.3 + p.ph + k) * 0.08;
        tmp.position.set(p.x - p.h * 0.12, p.h, p.z);
        tmp.rotation.set(0.55 + sway, (k / 6) * Math.PI * 2 + sway, 0, "YXZ");
        tmp.scale.set(1, 1, 1);
        tmp.updateMatrix();
        leaves.current.setMatrixAt(i * 6 + k, tmp.matrix);
      }
    });
    leaves.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, palms.length]}>
        <cylinderGeometry args={[0.18, 0.3, 1, 6]} />
        <meshStandardMaterial color="#5b3a2a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={leaves} args={[leafGeo, undefined, palms.length * 6]}>
        <meshStandardMaterial color="#1f7a4d" roughness={0.8} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}

export function Fiber({ quality }) {
  const curves = useMemo(() => {
    const sag = (x, z0, z1, y) => {
      const pts = [];
      for (let z = z0; z >= z1; z -= 10) pts.push(new THREE.Vector3(x, y - Math.abs(Math.sin((z / 20) * Math.PI)) * 0.9, z));
      return new THREE.CatmullRomCurve3(pts);
    };
    const mains = [-1, 1].flatMap((side) =>
      [-0.78, 0, 0.78].map((offset) => sag(side * 7.5 + offset, ROAD_START, ROAD_END, 7.64)),
    );
    return [
      ...mains,
      new THREE.CatmullRomCurve3([new THREE.Vector3(8.28, 7.64, -60), new THREE.Vector3(18, 13, -65), new THREE.Vector3(30, 24, -70)]),
      new THREE.CatmullRomCurve3([new THREE.Vector3(8.28, 7.64, -140), new THREE.Vector3(18, 19, -145), new THREE.Vector3(30, 34, -150)]),
    ];
  }, []);
  const perCurve = quality === "low" ? 10 : 24;
  const dots = useRef();
  const seeds = useMemo(() => Array.from({ length: curves.length * perCurve }, (_, i) => (i % perCurve) / perCurve), [curves, perCurve]);
  const p = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    seeds.forEach((s, i) => {
      const c = curves[Math.floor(i / perCurve)];
      c.getPointAt((s + t * 0.035) % 1, p);
      tmp.position.copy(p);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.setScalar(1);
      tmp.updateMatrix();
      dots.current.setMatrixAt(i, tmp.matrix);
    });
    dots.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      {curves.map((c, i) => (
        <mesh key={i}>
          <tubeGeometry args={[c, i < 6 ? 220 : 40, i < 6 ? 0.045 : 0.07, 6, false]} />
          <meshBasicMaterial color="#2f74ff" toneMapped={false} transparent opacity={0.9} />
        </mesh>
      ))}
      <instancedMesh ref={dots} args={[undefined, undefined, seeds.length]}>
        <sphereGeometry args={[0.1, 8, 6]} />
        <meshBasicMaterial color="#9ff4ff" toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

export function PlayerCar() {
  const ref = useRef();
  const motion = useRef({ z: null });
  const lane = 3;
  const speed = 14;
  useFrame(({ camera }, dt) => {
    if (!ref.current) return;
    if (motion.current.z === null) motion.current.z = Math.min(camera.position.z - 11, 3);
    motion.current.z -= speed * dt;
    if (motion.current.z < ROAD_END) motion.current.z = ROAD_START;
    ref.current.position.set(lane, 0, motion.current.z);
    ref.current.rotation.set(0, 0, 0);
  });
  return (
    <group ref={ref}>
      <SportCar color="#FF2E93" speed={speed} />
    </group>
  );
}

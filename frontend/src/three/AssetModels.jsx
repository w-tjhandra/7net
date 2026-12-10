import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useAnimations, useGLTF, useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { world } from "@/lib/world";
import { nightFactor, rng } from "./palette";

const BUILDING_MODELS = [
  "/models/cc0/buildings/skyscraper-a.glb",
  "/models/cc0/buildings/skyscraper-c.glb",
  "/models/cc0/buildings/skyscraper-e.glb",
  "/models/cc0/buildings/building-c.glb",
  "/models/cc0/buildings/building-f.glb",
  "/models/cc0/buildings/building-k.glb",
];
const TREE_MODELS = [
  "/models/cc0/nature/palm-tall.glb",
  "/models/cc0/nature/palm-bend.glb",
  "/models/cc0/nature/oak.glb",
  "/models/cc0/nature/bush.glb",
];
const CAR_MODELS = [
  "/models/cc0/vehicles/sedan.glb",
  "/models/cc0/vehicles/suv.glb",
  "/models/cc0/vehicles/hatchback-sports.glb",
  "/models/cc0/vehicles/race-future.glb",
];
const PEOPLE_MODELS = [
  "/models/cc0/people/character-medium.glb",
  "/models/cc0/people/character-feminine.glb",
  "/models/cc0/people/character-small.glb",
  "/models/cc0/people/character-large.glb",
];
const WALK_ANIMATION = "/models/cc0/people/walk.glb";
const matrixObject = new THREE.Object3D();
export const SEA_WEST_EDGE = -1000;
export const SEA_SHORELINE_EDGE = -15;
export const SEA_CENTER_X = (SEA_WEST_EDGE + SEA_SHORELINE_EDGE) / 2;
export const SEA_WIDTH = SEA_SHORELINE_EDGE - SEA_WEST_EDGE;
export const SEA_CENTER_Z = -300;

export function DetailedBuilding({ building, index }) {
  const { scene } = useGLTF(BUILDING_MODELS[index % BUILDING_MODELS.length]);
  const model = useMemo(() => scene.clone(true), [scene]);
  const size = useMemo(
    () => new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()),
    [model],
  );
  const scale = [
    building.w / Math.max(size.x, 0.01),
    building.h / Math.max(size.y, 0.01),
    building.d / Math.max(size.z, 0.01),
  ];

  return (
    <>
      <primitive
        object={model}
        position={[building.x, 0, building.z]}
        scale={scale}
      />
      {index === 1 && <BuildingBrand building={building} />}
    </>
  );
}

function BuildingBrand({ building }) {
  const logo = useTexture("/brand/sevennet-logo.png");
  logo.colorSpace = THREE.SRGBColorSpace;
  const width = building.w * 0.76;
  const height = width * (logo.image.height / logo.image.width);

  return (
    <group position={[building.x, building.h * 0.58, building.z + building.d / 2 + 0.12]}>
      <mesh position={[0, 0, -0.04]}>
        <planeGeometry args={[width + 0.3, height + 0.3]} />
        <meshBasicMaterial color="#00E5D4" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[width + 0.18, height + 0.18]} />
        <meshBasicMaterial color="#0B0420" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={logo} transparent toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function AssetNature({ quality }) {
  const palmTall = useGLTF(TREE_MODELS[0]);
  const palmBend = useGLTF(TREE_MODELS[1]);
  const oak = useGLTF(TREE_MODELS[2]);
  const bush = useGLTF(TREE_MODELS[3]);
  const sources = useMemo(
    () => [palmTall.scene, palmBend.scene, oak.scene, bush.scene],
    [palmTall.scene, palmBend.scene, oak.scene, bush.scene],
  );
  const count = quality === "low" ? 14 : 28;
  const trees = useMemo(() => {
    const random = rng(301);
    return Array.from({ length: count }, (_, index) => {
      const z = 12 - random() * 390;
      if (index < Math.ceil(count * 0.64)) {
        return {
          model: index % 2,
          position: [-10.5 - random() * 3, 0, z],
          scale: 5.2 + random() * 2.1,
          phase: random() * Math.PI * 2,
        };
      }
      return {
        model: index % 5 === 0 ? 3 : 2,
        position: [18 + random() * 9, 0, z],
        scale: index % 5 === 0 ? 2.2 + random() : 5 + random() * 1.6,
        phase: random() * Math.PI * 2,
      };
    });
  }, [count]);
  const models = useMemo(
    () => trees.map((tree) => sources[tree.model].clone(true)),
    [sources, trees],
  );
  const groups = useRef([]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    trees.forEach((tree, index) => {
      const group = groups.current[index];
      if (group) group.rotation.z = Math.sin(time * 0.8 + tree.phase) * 0.012;
    });
  });

  return (
    <group>
      {trees.map((tree, index) => (
        <group
          key={index}
          ref={(group) => { groups.current[index] = group; }}
          position={tree.position}
          scale={tree.scale}
        >
          <primitive object={models[index]} />
        </group>
      ))}
    </group>
  );
}

function MovingCar({ vehicle }) {
  const { scene } = useGLTF(vehicle.model);
  const model = useMemo(() => scene.clone(true), [scene]);
  const wheels = useMemo(() => {
    const found = [];
    model.traverse((object) => {
      if (object.name.toLowerCase().includes("wheel")) found.push(object);
    });
    return found;
  }, [model]);
  const group = useRef();
  const z = useRef(vehicle.z);
  const direction = vehicle.lane < 0 ? 1 : -1;

  useFrame((_, delta) => {
    z.current += direction * vehicle.speed * delta;
    if (z.current > 40) z.current = -400;
    if (z.current < -400) z.current = 40;
    if (group.current) {
      group.current.position.set(vehicle.lane, 0, z.current);
      group.current.rotation.y = direction > 0 ? 0 : Math.PI;
    }
    wheels.forEach((wheel) => {
      wheel.rotation.x += direction * vehicle.speed * delta * 0.8;
    });
  });

  return (
    <group ref={group} scale={1.4}>
      <primitive object={model} />
    </group>
  );
}

export function AssetTraffic({ quality }) {
  const count = quality === "low" ? 4 : 9;
  const vehicles = useMemo(() => {
    const random = rng(117);
    return Array.from({ length: count }, (_, index) => ({
      model: CAR_MODELS[index % CAR_MODELS.length],
      lane: index % 2 === 0 ? -3 : 3,
      z: 30 - random() * 420,
      speed: 8 + random() * 9,
    }));
  }, [count]);

  return (
    <group>
      {vehicles.map((vehicle, index) => (
        <MovingCar key={index} vehicle={vehicle} />
      ))}
    </group>
  );
}

export function PedestrianModel({ variant }) {
  const root = useRef();
  const { scene } = useGLTF(PEOPLE_MODELS[variant % PEOPLE_MODELS.length]);
  const { animations } = useGLTF(WALK_ANIMATION);
  const { actions } = useAnimations(animations, root);

  useEffect(() => {
    const available = Object.values(actions);
    const walk = available.find((action) => /walk/i.test(action.getClip().name))
      || available[0];
    if (!walk) throw new Error("CC0 pedestrian walk animation is missing");
    walk.reset().setLoop(THREE.LoopRepeat, Infinity).fadeIn(0.2).play();
    return () => walk.fadeOut(0.2);
  }, [actions]);

  return (
    <group ref={root} scale={0.48}>
      <primitive object={scene} />
    </group>
  );
}

export function SeaHighlights({ quality }) {
  const ref = useRef();
  const count = quality === "low" ? 90 : 240;
  const waves = useMemo(() => {
    const random = rng(910);
    return Array.from({ length: count }, () => ({
      x: -24 - random() * 250,
      z: 24 - random() * 420,
      length: 1.2 + random() * 3.8,
      width: 0.025 + random() * 0.035,
      angle: (random() - 0.5) * 0.35,
      phase: random() * Math.PI * 2,
    }));
  }, [count]);
  const geometry = useMemo(
    () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    [],
  );

  useLayoutEffect(() => {
    if (!ref.current) return;
    waves.forEach((wave, index) => {
      matrixObject.position.set(wave.x, 0, wave.z);
      matrixObject.rotation.set(0, wave.angle, 0);
      matrixObject.scale.set(wave.length, wave.width, 1);
      matrixObject.updateMatrix();
      ref.current.setMatrixAt(index, matrixObject.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [waves]);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const time = clock.elapsedTime;
    waves.forEach((wave, index) => {
      const x = wave.x + Math.sin(time * 0.25 + wave.phase) * 0.5;
      const z = wave.z + Math.cos(time * 0.18 + wave.phase) * 0.35;
      const localX = x - SEA_CENTER_X;
      const localY = -(z - SEA_CENTER_Z);
      const height = (
        Math.sin(localX * 0.023 + time * 1.1) * 0.26
        + Math.sin(localY * 0.018 - time * 0.8) * 0.22
        + Math.sin((localX + localY) * 0.035 + time * 1.4) * 0.08
      );
      matrixObject.position.set(
        x,
        -0.1 + height + 0.025,
        z,
      );
      matrixObject.rotation.set(0, wave.angle, 0);
      matrixObject.scale.set(wave.length, wave.width, 1);
      matrixObject.updateMatrix();
      ref.current.setMatrixAt(index, matrixObject.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.material.opacity = 0.12 + nightFactor(world.tod) * 0.24;
  });

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, count]}>
      <meshBasicMaterial
        color="#63e8ff"
        transparent
        opacity={0.18}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  );
}

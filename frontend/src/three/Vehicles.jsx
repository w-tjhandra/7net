import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";

const Shell = ({ args, radius, color, metal = 0.6, rough = 0.3, ...p }) => (
  <RoundedBox args={args} radius={radius} smoothness={4} {...p}>
    <meshStandardMaterial color={color} metalness={metal} roughness={rough} />
  </RoundedBox>
);

const Lamp = ({ color, ...p }) => (
  <mesh {...p} scale={[1.6, 0.7, 0.5]}>
    <sphereGeometry args={[0.14, 12, 8]} />
    <meshBasicMaterial color={color} toneMapped={false} />
  </mesh>
);

const Wheel = ({ position, r = 0.38, w = 0.28, spin }) => (
  <mesh position={position} rotation={[0, 0, Math.PI / 2]} ref={spin}>
    <cylinderGeometry args={[r, r, w, 20]} />
    <meshStandardMaterial color="#111018" roughness={0.6} />
  </mesh>
);

function useSpin(speed) {
  const refs = [useRef(), useRef(), useRef(), useRef()];
  useFrame((_, dt) => refs.forEach((r) => r.current && (r.current.rotation.x += dt * speed)));
  return refs;
}

const Neon = ({ color, args, ...p }) => (
  <mesh {...p}>
    <boxGeometry args={args} />
    <meshBasicMaterial color={color} toneMapped={false} />
  </mesh>
);

export function SportCar({ color = "#FF2E93", speed = 8 }) {
  const w = useSpin(speed);
  return (
    <group>
      <Shell args={[1.9, 0.62, 4.2]} radius={0.28} position={[0, 0.6, 0]} color={color} />
      <Shell args={[1.52, 0.55, 2.1]} radius={0.26} position={[0, 1.08, -0.2]} color="#1a0b3b" metal={0.9} rough={0.1} />
      {[0.6, -0.6].map((x) => <Lamp key={`t${x}`} position={[x, 0.68, 2.1]} color="#ff2244" />)}
      {[0.6, -0.6].map((x) => <Lamp key={`h${x}`} position={[x, 0.68, -2.1]} color="#fff6d8" />)}
      <Neon args={[0.05, 0.06, 4]} position={[0.97, 0.32, 0]} color="#00E5D4" />
      <Neon args={[0.05, 0.06, 4]} position={[-0.97, 0.32, 0]} color="#00E5D4" />
      <Wheel position={[0.95, 0.38, 1.35]} spin={w[0]} />
      <Wheel position={[-0.95, 0.38, 1.35]} spin={w[1]} />
      <Wheel position={[0.95, 0.38, -1.35]} spin={w[2]} />
      <Wheel position={[-0.95, 0.38, -1.35]} spin={w[3]} />
    </group>
  );
}

export function Supercar({ color = "#FFC857", speed = 10 }) {
  const w = useSpin(speed);
  return (
    <group>
      <Shell args={[2.1, 0.46, 4.6]} radius={0.22} position={[0, 0.48, 0]} color={color} metal={0.7} rough={0.25} />
      <Shell args={[1.5, 0.4, 1.9]} radius={0.19} position={[0, 0.82, -0.1]} rotation={[0.1, 0, 0]} color="#0b0420" metal={1} rough={0.05} />
      <Shell args={[2.0, 0.1, 0.5]} radius={0.04} position={[0, 0.98, 2.1]} color="#12072b" />
      {[0.7, -0.7].map((x) => <Lamp key={x} position={[x, 0.52, 2.3]} color="#ff2e93" />)}
      <Neon args={[0.05, 0.05, 4.4]} position={[1.07, 0.28, 0]} color="#8B2FC9" />
      <Neon args={[0.05, 0.05, 4.4]} position={[-1.07, 0.28, 0]} color="#8B2FC9" />
      <Wheel position={[1.0, 0.36, 1.45]} spin={w[0]} r={0.4} w={0.34} />
      <Wheel position={[-1.0, 0.36, 1.45]} spin={w[1]} r={0.4} w={0.34} />
      <Wheel position={[1.0, 0.36, -1.45]} spin={w[2]} r={0.4} w={0.34} />
      <Wheel position={[-1.0, 0.36, -1.45]} spin={w[3]} r={0.4} w={0.34} />
    </group>
  );
}

export function Scooter({ color = "#00E5D4", speed = 6 }) {
  const w = useSpin(speed);
  return (
    <group scale={1.5}>
      <Shell args={[0.5, 0.38, 1.5]} radius={0.17} position={[0, 0.6, 0]} color={color} metal={0.4} rough={0.35} />
      <Shell args={[0.42, 0.14, 0.72]} radius={0.06} position={[0, 0.85, 0.25]} color="#1a0b3b" />
      <mesh position={[0, 1.05, -0.62]} rotation={[0.3, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.8, 12]} />
        <meshStandardMaterial color="#c9b8e8" metalness={0.8} />
      </mesh>
      <mesh position={[0, 1.42, -0.72]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 0.9, 10]} />
        <meshStandardMaterial color="#c9b8e8" metalness={0.8} />
      </mesh>
      <Lamp position={[0, 0.95, -0.84]} color="#fff6d8" />
      <Wheel position={[0, 0.3, 0.55]} spin={w[0]} r={0.3} w={0.16} />
      <Wheel position={[0, 0.3, -0.6]} spin={w[1]} r={0.3} w={0.16} />
    </group>
  );
}

export function Helicopter({ color = "#0B55DB" }) {
  const rotor = useRef();
  const tail = useRef();
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.y += dt * 22;
    if (tail.current) tail.current.rotation.x += dt * 30;
  });
  return (
    <group>
      <mesh position={[0, 1.2, 0]} scale={[1.1, 1, 1.8]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.35, -1.2]} scale={[0.85, 0.6, 0.6]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#00E5D4" metalness={0.9} roughness={0.05} transparent opacity={0.8} />
      </mesh>
      <mesh position={[0, 1.4, 2.8]}>
        <boxGeometry args={[0.25, 0.25, 3]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <group ref={tail} position={[0.2, 1.5, 4.2]}>
        <mesh><boxGeometry args={[0.05, 1.2, 0.12]} /><meshStandardMaterial color="#c9b8e8" /></mesh>
      </group>
      <group ref={rotor} position={[0, 2.35, 0]}>
        <mesh><boxGeometry args={[6, 0.05, 0.25]} /><meshStandardMaterial color="#c9b8e8" /></mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[6, 0.05, 0.25]} /><meshStandardMaterial color="#c9b8e8" /></mesh>
      </group>
      <Neon args={[0.06, 0.06, 2.4]} position={[0.75, 0.15, 0]} color="#ff2e93" />
      <Neon args={[0.06, 0.06, 2.4]} position={[-0.75, 0.15, 0]} color="#ff2e93" />
    </group>
  );
}

export const VEHICLES = { scooter: Scooter, sport: SportCar, supercar: Supercar, heli: Helicopter };

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sparkles } from "@react-three/drei";
import { VEHICLES } from "./Vehicles";

function Stage({ vehicle, boostKey }) {
  const car = useRef();
  const start = useRef({ key: null, t: 0 });
  useFrame(({ clock }) => {
    if (start.current.key !== boostKey) start.current = { key: boostKey, t: clock.elapsedTime };
    const age = clock.elapsedTime - start.current.t;
    // "tancap gas": rush in from behind, overshoot a little, settle on the stage
    const z = age < 0.9 ? -14 * Math.pow(1 - age / 0.9, 3) : Math.sin((age - 0.9) * 6) * 0.25 * Math.exp(-(age - 0.9) * 3);
    if (car.current) car.current.position.set(0, vehicle === "heli" ? 0.4 + Math.sin(clock.elapsedTime * 2) * 0.2 : 0, z);
  });
  const Model = VEHICLES[vehicle] || VEHICLES.sport;
  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[4, 6, 4]} intensity={80} color="#FF2E93" />
      <pointLight position={[-5, 4, -3]} intensity={60} color="#00E5D4" />
      <directionalLight position={[0, 8, 5]} intensity={1.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[4.2, 48]} />
        <meshStandardMaterial color="#1a0b3b" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.2, 4.45, 64]} />
        <meshBasicMaterial color="#FF2E93" toneMapped={false} />
      </mesh>
      <group ref={car} scale={vehicle === "heli" ? 0.62 : 0.9}>
        <Model speed={14} />
      </group>
      <Sparkles count={40} scale={[8, 3, 8]} position={[0, 1.5, 0]} size={3} color="#00E5D4" />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1.6} minPolarAngle={0.9} maxPolarAngle={1.45} />
    </>
  );
}

export default function Showroom({ vehicle, boostKey }) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [6, 3.2, 7], fov: 40 }} data-testid="showroom-canvas">
      <Stage vehicle={vehicle} boostKey={boostKey} />
    </Canvas>
  );
}

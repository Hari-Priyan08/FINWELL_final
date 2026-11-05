import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// 3D Rotating Sphere with Point Constellations and Latitude Rings
function GlobeMesh() {
  const meshRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);

  // Generate deterministic points around a sphere
  const [positions, colors] = useMemo(() => {
    const count = 450;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const colorA = new THREE.Color('#10B981'); // Emerald
    const colorB = new THREE.Color('#0EA5E9'); // Blue
    const colorC = new THREE.Color('#8B5CF6'); // Violet

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 2.15 + (Math.random() - 0.5) * 0.15;

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;

      // Interpolate colors across coordinates
      const picked = Math.random() > 0.6 ? colorA : Math.random() > 0.5 ? colorB : colorC;
      col[i * 3] = picked.r;
      col[i * 3 + 1] = picked.g;
      col[i * 3 + 2] = picked.b;
    }
    return [pos, col];
  }, []);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.22;
      meshRef.current.rotation.x += delta * 0.05;
    }
  });

  return (
    <group ref={meshRef}>
      {/* Outer Wireframe Icosahedron */}
      <mesh>
        <icosahedronGeometry args={[2.2, 2]} />
        <meshBasicMaterial
          color="#1E3A8A"
          wireframe
          transparent
          opacity={0.16}
        />
      </mesh>

      {/* Inner Glowing Core Sphere */}
      <mesh>
        <sphereGeometry args={[1.9, 32, 32]} />
        <meshStandardMaterial
          color="#0B132B"
          emissive="#0A1D37"
          emissiveIntensity={0.6}
          roughness={0.8}
          metalness={0.2}
          transparent
          opacity={0.85}
        />
      </mesh>

      {/* Point Network */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[colors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.065}
          vertexColors
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Equatorial Ring */}
      <mesh rotation={[Math.PI / 4, 0, 0]}>
        <torusGeometry args={[2.55, 0.015, 16, 100]} />
        <meshBasicMaterial color="#0EA5E9" transparent opacity={0.35} />
      </mesh>
    </group>
  );
}

// Fallback visual for environments without WebGL or low memory
function StaticGlobeFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center relative">
      <div className="w-36 h-36 rounded-full border border-sky-500/30 bg-gradient-to-tr from-emerald-500/10 via-sky-500/20 to-violet-500/10 animate-pulse flex items-center justify-center shadow-glow-blue">
        <div className="w-24 h-24 rounded-full border border-emerald-500/40 border-dashed animate-spin" style={{ animationDuration: '20s' }} />
      </div>
    </div>
  );
}

export const FinancialGlobe: React.FC<{ className?: string }> = ({ className = 'w-full h-64' }) => {
  const [hasWebGL, setHasWebGL] = useState<boolean>(true);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) setHasWebGL(false);
    } catch {
      setHasWebGL(false);
    }
  }, []);

  if (!hasWebGL) {
    return (
      <div className={className}>
        <StaticGlobeFallback />
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 45 }}
        gl={{ alpha: true, antialias: true }}
        className="w-full h-full"
      >
        <ambientLight intensity={0.6} />
        <pointLight position={[10, 10, 10]} intensity={1.5} color="#38BDF8" />
        <pointLight position={[-10, -10, -10]} intensity={0.8} color="#10B981" />
        <GlobeMesh />
      </Canvas>
    </div>
  );
};


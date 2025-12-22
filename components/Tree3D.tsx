
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture, Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { DecorationPhoto } from '../types';

interface Tree3DProps {
  photos: DecorationPhoto[];
  rotationY: number;
  photoRotation: number;
  photoScale?: number;
}

const PhotoDecoration: React.FC<{ photo: DecorationPhoto; globalRotation: number; globalScale?: number }> = ({ photo, globalRotation, globalScale = 1 }) => {
  const texture = useTexture(photo.url);

  // Calculate aspect ratio to keep size consistent but respect shape
  const img = texture.image as HTMLImageElement;
  const aspect = img && img.width && img.height ? img.width / img.height : 1;
  const width = aspect > 1 ? 0.6 : 0.6 * aspect;
  const height = aspect > 1 ? 0.6 / aspect : 0.6;

  // Apply GLOBAL rotation offset to the photo's base rotation
  const [x, y, z] = photo.rotation;
  const finalRotation: [number, number, number] = [x, y + globalRotation, z];

  // Apply GLOBAL scale
  const finalScale = globalScale;

  return (
    <group position={photo.position} rotation={finalRotation} scale={[finalScale, finalScale, finalScale]} name="PhotoDecoration">
      {/* Photo Mesh - Box for slight thickness */}
      <mesh>
        <boxGeometry args={[width, height, 0.02]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>

      {/* Card Backing / Border */}
      <mesh position={[0, 0, -0.015]}>
        <boxGeometry args={[width + 0.08, height + 0.08, 0.02]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.8} metalness={0.0} />
      </mesh>


    </group>
  );
};

const Snow: React.FC = () => {
  const count = 500;
  const mesh = useRef<THREE.Points>(null);

  const [particles] = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = Math.random() * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    return [positions];
  }, []);

  useFrame(() => {
    if (!mesh.current) return;
    const pos = mesh.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= 0.02;
      if (pos[i * 3 + 1] < -2) pos[i * 3 + 1] = 12;
    }
    mesh.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={particles}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.1} color="#ffffff" transparent opacity={0.8} />
    </points>
  );
};

const GiftBox: React.FC<{ position: [number, number, number]; color: string; size: number }> = ({ position, color, size }) => {
  return (
    <group position={position} name="GiftBox">
      {/* Main Box */}
      <mesh position={[0, size / 2, 0]}>
        <boxGeometry args={[size, size, size]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      {/* Ribbon 1 (X-axis wrap) */}
      <mesh position={[0, size / 2, 0]}>
        <boxGeometry args={[size + 0.01, size, size * 0.2]} />
        <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.2} />
      </mesh>
      {/* Ribbon 2 (Z-axis wrap) */}
      <mesh position={[0, size / 2, 0]}>
        <boxGeometry args={[size * 0.2, size, size + 0.01]} />
        <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.2} />
      </mesh>
      {/* Bow on Top */}
      <mesh position={[0, size, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[size * 0.6, size * 0.2, size * 0.2]} />
        <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.2} />
      </mesh>
      <mesh position={[0, size, 0]} rotation={[0, -Math.PI / 4, 0]}>
        <boxGeometry args={[size * 0.6, size * 0.2, size * 0.2]} />
        <meshStandardMaterial color="#ffffff" metalness={0.5} roughness={0.2} />
      </mesh>
    </group>
  );
};

const LetterDecoration: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const meshRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (meshRef.current) {
      // Float animation
      meshRef.current.position.y = -0.5 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
      // Gentle rotation
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime) * 0.2;
    }
  });

  return (
    <group position={[0, -0.5, 3.5]} ref={meshRef} onClick={(e) => { e.stopPropagation(); onClick(); }} name="LetterDecoration">
      {/* Envelope Body */}
      <mesh>
        <boxGeometry args={[0.8, 0.5, 0.05]} />
        <meshStandardMaterial color="#fdfbf7" />
      </mesh>
      {/* Flap */}
      <mesh position={[0, 0.1, 0.03]} rotation={[0.4, 0, 0]}>
        <boxGeometry args={[0.8, 0.3, 0.01]} />
        <meshStandardMaterial color="#e2e8f0" />
      </mesh>
      {/* Seal */}
      <mesh position={[0, -0.05, 0.04]}>
        <circleGeometry args={[0.08, 32]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.2} />
      </mesh>
      {/* Attention Glow */}
      <pointLight color="#ffd700" distance={2} intensity={1} decay={2} />
    </group>
  );
};

const Tree3D = React.forwardRef<THREE.Group, Tree3DProps & { hasLetter?: boolean; onLetterClick?: () => void }>(({ photos, rotationY, photoRotation, photoScale = 1, hasLetter, onLetterClick }, ref) => {
  const internalRef = useRef<THREE.Group>(null);

  const treeLevels = useMemo(() => {
    const levels = [];
    const count = 12;
    for (let i = 0; i < count; i++) {
      const radius = (count - i) * 0.35;
      const height = 0.8;
      const y = i * 0.45 - 1.5;
      levels.push({ radius, height, y, rotation: Math.random() * Math.PI });
    }
    return levels;
  }, []);

  const baubles = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => {
      const level = Math.random() * 5;
      const radius = (5.5 - level) * 0.5;
      const angle = Math.random() * Math.PI * 2;
      return {
        position: [Math.cos(angle) * radius, level - 1.2, Math.sin(angle) * radius] as [number, number, number],
        color: i % 3 === 0 ? "#ff1111" : i % 3 === 1 ? "#ffd700" : "#ffffff",
        size: 0.08 + Math.random() * 0.05
      };
    });
  }, []);

  const gifts = useMemo(() => {
    const colors = ["#ff0000", "#00ff00", "#0000ff", "#ff00ff", "#ffd700", "#00ffff"];
    return Array.from({ length: 12 }).map((_, i) => {
      const angle = (i / 12) * Math.PI * 2 + (Math.random() * 0.5);
      const radius = 2.5 + Math.random() * 1.5; // Distribute around base
      const size = 0.4 + Math.random() * 0.4;
      return {
        position: [Math.cos(angle) * radius, -2.1, Math.sin(angle) * radius] as [number, number, number],
        color: colors[Math.floor(Math.random() * colors.length)],
        size
      };
    });
  }, []);

  useFrame(() => {
    const target = (ref as React.MutableRefObject<THREE.Group>)?.current || internalRef.current;
    if (target) {
      target.rotation.y = THREE.MathUtils.lerp(target.rotation.y, rotationY, 0.05);
    }
  });

  return (
    <group ref={ref || internalRef} name="ChristmasTreeRoot">
      {/* We skip exporting snow particles as they look messy in static 3D viewers */}
      <Snow />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.1, 0]}>
        <circleGeometry args={[5, 64]} />
        <meshStandardMaterial color="#ffffff" roughness={0.8} />
      </mesh>

      <mesh position={[0, -1.8, 0]}>
        <cylinderGeometry args={[0.4, 0.5, 1, 16]} />
        <meshStandardMaterial color="#3d2b1f" roughness={0.9} />
      </mesh>

      {treeLevels.map((lvl, i) => (
        <group key={i} position={[0, lvl.y, 0]} rotation={[0, lvl.rotation, 0]} name={`TreeLayer_${i}`}>
          <mesh>
            <coneGeometry args={[lvl.radius, lvl.height, 8]} />
            <meshStandardMaterial
              color={new THREE.Color(0.05, 0.2 + (i / 20), 0.05)}
              flatShading
            />
          </mesh>
          <mesh position={[0, -lvl.height / 4, 0]}>
            <coneGeometry args={[lvl.radius * 1.02, lvl.height / 2, 8]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.2} />
          </mesh>
        </group>
      ))}

      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        <mesh position={[0, 4.0, 0]} rotation={[0, 0, Math.PI / 4]} name="TopStar">
          <octahedronGeometry args={[0.4, 0]} />
          <meshStandardMaterial
            color="#ffff00"
            emissive="#ffaa00"
            emissiveIntensity={4}
            metalness={1}
            roughness={0}
          />
        </mesh>
      </Float>

      {baubles.map((b, i) => (
        <mesh key={i} position={b.position} name={`Bauble_${i}`}>
          <sphereGeometry args={[b.size, 16, 16]} />
          <meshStandardMaterial
            color={b.color}
            metalness={0.9}
            roughness={0.1}
            emissive={b.color}
            emissiveIntensity={0.2}
          />
        </mesh>
      ))}

      {gifts.map((gift, i) => (
        <GiftBox key={i} position={gift.position} color={gift.color} size={gift.size} />
      ))}

      {hasLetter && onLetterClick && (
        <LetterDecoration onClick={onLetterClick} />
      )}

      {photos.map((photo) => (
        <PhotoDecoration key={photo.id} photo={photo} globalRotation={photoRotation} globalScale={photoScale} />
      ))}

      {Array.from({ length: 15 }).map((_, i) => {
        const angle = i * 2.5;
        const height = i * 0.3 - 1.0;
        const radius = (5 - height) * 0.35;
        const color = i % 2 === 0 ? "#ff0000" : "#00ff00";
        return (
          <group key={i} position={[Math.cos(angle) * radius, height, Math.sin(angle) * radius]} name={`Light_${i}`}>
            <mesh>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial color={color} />
            </mesh>
            <pointLight color={color} intensity={0.5} distance={2} />
          </group>
        );
      })}
    </group>
  );
});

export default Tree3D;

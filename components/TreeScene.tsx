import React, { Suspense, useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Stars, PerspectiveCamera, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import Tree3D from './Tree3D';
import HandTracker from './HandTracker';

interface TreeSceneProps {
  store: any;
  treeRef?: React.RefObject<THREE.Group | null>;
}

/** The 3D tree, hand gestures, help box and letter pop-up. Used by the builder and the shared viewer. */
const TreeScene: React.FC<TreeSceneProps> = ({ store, treeRef }) => {
  const [showLetterModal, setShowLetterModal] = useState(false);

  const handleGesture = useCallback((gesture: { x: number; y: number; active: boolean; pinchDist?: number; isPeaceSign?: boolean }) => {
    if (!gesture.active) return;
    // Rotation & vertical pan
    const rotDelta = (gesture.x - 0.5) * 8;
    store.setRotationY((prev: number) => prev + rotDelta * 0.05);

    const targetY = 6 - (gesture.y * 6);
    store.setCameraY((prev: number) => prev + (targetY - prev) * 0.1);

    // Zoom: pinch distance 0.05..0.25 maps to camera Z 6..20
    if (gesture.pinchDist !== undefined) {
      const val = Math.max(0.05, Math.min(0.25, gesture.pinchDist));
      const norm = (val - 0.05) / 0.2;
      const targetZ = 6 + norm * 14;
      store.setCameraZ((prev: number) => prev + (targetZ - prev) * 0.1);
    }

    // Peace sign opens the letter
    if (gesture.isPeaceSign && store.letterContent) {
      setShowLetterModal(true);
    }
  }, [store.setRotationY, store.setCameraY, store.setCameraZ, store.letterContent]);

  const handleLetterClick = useCallback(() => setShowLetterModal(true), []);

  return (
    <>
      <Canvas shadows dpr={[1, 2]}>
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault position={[0, store.cameraY, store.cameraZ || 12]} fov={45} />
          <ambientLight intensity={0.4} />
          <spotLight position={[10, 15, 10]} angle={0.25} penumbra={1} intensity={2.5} castShadow />
          <pointLight position={[-10, 5, -10]} intensity={1.5} color="#4466ff" />

          <Tree3D
            ref={treeRef as any}
            photos={store.photos}
            rotationY={store.rotationY}
            photoRotation={store.photoRotation}
            photoScale={store.photoScale}
            hasLetter={!!store.letterContent}
            onLetterClick={handleLetterClick}
          />

          <ContactShadows opacity={0.5} scale={15} blur={1.5} far={4} />
          <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={0.5} />
          <Environment preset="night" />

          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={6}
            maxDistance={25}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI / 1.9}
          />
        </Suspense>
      </Canvas>

      <HandTracker onGesture={handleGesture} />

      {/* Control help - bottom right */}
      <div className="absolute bottom-10 right-6 hidden md:block z-10 bg-white/5 backdrop-blur-md p-5 rounded-3xl border border-white/10 text-right">
        <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-2 underline decoration-yellow-500/50">Instruction</h3>
        <p className="text-[11px] text-white/70 font-medium tracking-wide leading-relaxed">
          ↔ Wave hand Left/Right to spin tree<br />
          ↕ Lift hand Up/Down to shift view<br />
          👌 Pinch fingers to Zoom In/Out<br />
          ✌️ Shows Peace Sign to Open Letter
        </p>
      </div>

      {/* Letter modal */}
      {showLetterModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#fdfbf7] text-slate-800 p-8 rounded-sm shadow-2xl max-w-md w-full relative transform rotate-1">
            <div className="absolute inset-0 border-b-2 border-r-2 border-slate-300 rounded-sm pointer-events-none"></div>
            <button
              onClick={() => setShowLetterModal(false)}
              className="absolute top-2 right-2 text-slate-400 hover:text-red-500 p-2"
              aria-label="Close letter"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="font-serif text-center">
              <div className="text-3xl mb-6 text-red-600">✉️</div>
              <h3 className="text-xl font-bold mb-4 uppercase tracking-widest text-slate-900 border-b border-slate-200 pb-4">Your Secret Message</h3>
              <p className="text-lg leading-relaxed whitespace-pre-wrap">{store.letterContent}</p>
              <div className="mt-8 pt-4 border-t border-slate-200 text-sm text-slate-400 italic">
                Sent with love from the Christmas Tree
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TreeScene;

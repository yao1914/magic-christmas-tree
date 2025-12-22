
import React, { useState, Suspense, useCallback, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Stars, PerspectiveCamera, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
// @ts-ignore
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter';
import Tree3D from '../components/Tree3D';
import HandTracker from '../components/HandTracker';

import { generateStandaloneHtml } from '../utils/exportUtils';

interface HomeProps {
  store: any;
}

const Home: React.FC<HomeProps> = ({ store }) => {
  const treeRef = useRef<THREE.Group>(null);
  const [exporting, setExporting] = useState(false);


  const handleGesture = useCallback((gesture: { x: number; y: number; active: boolean; pinchDist?: number; isPeaceSign?: boolean }) => {
    if (gesture.active) {
      // Rotation & Vertical Pan
      const rotDelta = (gesture.x - 0.5) * 8;
      store.setRotationY((prev: number) => prev + rotDelta * 0.05);

      const targetY = 6 - (gesture.y * 6);
      store.setCameraY((prev: number) => prev + (targetY - prev) * 0.1);

      // ZOOM: Pinch Distance
      // 0.0 (Touch) -> Zoom In (Close, Z=6)
      // 0.3 (Open) -> Zoom Out (Far, Z=20)
      if (gesture.pinchDist !== undefined) {
        // Map 0.05..0.25 to Z 8..18
        // Clamp input
        const val = Math.max(0.05, Math.min(0.25, gesture.pinchDist));
        // Normalize 0..1
        const norm = (val - 0.05) / 0.2;
        const targetZ = 6 + norm * 14; // Range 6 to 20

        store.setCameraZ((prev: number) => prev + (targetZ - prev) * 0.1);
      }

      // ACTION: Peace Sign to Open Letter
      if (gesture.isPeaceSign && store.letterContent) {
        setShowLetterModal(true);
      }
    }
  }, [store.setRotationY, store.setCameraY, store.setCameraZ, store.letterContent]);

  const [showLetterModal, setShowLetterModal] = useState(false);
  const handleLetterClick = useCallback(() => {
    setShowLetterModal(true);
  }, []);

  // ... existing imports

  // ... existing code

  const handleExport = () => {
    if (!treeRef.current) return;
    setExporting(true);

    const exporter = new GLTFExporter();

    // Configure export options
    const options = {
      binary: true,
      trs: false,
      onlyVisible: true,
      truncateDrawRange: true,
      embedImages: true,
      animations: []
    };

    exporter.parse(
      treeRef.current,
      (result: any) => {
        // When binary is true, result is an ArrayBuffer (GLB)
        if (result instanceof ArrayBuffer) {
          const htmlContent = generateStandaloneHtml(result, store.letterContent || "Merry Christmas!");
          const blob = new Blob([htmlContent], { type: 'text/html' });

          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.style.display = 'none';
          document.body.appendChild(link);
          link.href = url;
          const timestamp = new Date().toLocaleTimeString().replace(/:/g, '-');
          link.download = `christmas-tree-${timestamp}.html`;
          link.click();

          // Clean up
          setTimeout(() => {
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            setExporting(false);
          }, 100);
        } else {
          console.error('Expected binary export');
          setExporting(false);
        }
      },
      (error: any) => {
        console.error('Export error:', error);
        setExporting(false);
        alert("Failed to create 3D model. Please try again.");
      },
      options
    );
  };

  return (
    <div className="w-full h-full relative bg-[#02040a]">

      {/* Create 3D Button - Top Right */}
      <div className="absolute top-20 right-6 z-30">
        <button
          onClick={handleExport}
          disabled={exporting}
          className="bg-yellow-500 hover:bg-yellow-400 disabled:bg-gray-700 text-black font-black px-6 py-3 rounded-full shadow-[0_0_20px_rgba(234,179,8,0.3)] transition-all active:scale-95 flex items-center gap-2 uppercase text-xs tracking-widest"
        >
          {exporting ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Building Magic Tree...
            </span>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download Interactive Tree
            </>
          )}
        </button>
      </div>

      <Canvas shadows dpr={[1, 2]}>
        <Suspense fallback={null}>
          <PerspectiveCamera makeDefault position={[0, store.cameraY, store.cameraZ || 12]} fov={45} />
          <ambientLight intensity={0.4} />
          <spotLight position={[10, 15, 10]} angle={0.25} penumbra={1} intensity={2.5} castShadow />
          <pointLight position={[-10, 5, -10]} intensity={1.5} color="#4466ff" />

          <Tree3D
            ref={treeRef}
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

      {/* Control Help - Bottom Right */}
      <div className="absolute bottom-10 right-6 hidden md:block z-10 bg-white/5 backdrop-blur-md p-5 rounded-3xl border border-white/10 text-right">
        <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-2 underline decoration-yellow-500/50">Instruction</h3>
        <p className="text-[11px] text-white/70 font-medium tracking-wide leading-relaxed">
          ↔ Wave hand Left/Right to spin tree<br />
          ↕ Lift hand Up/Down to shift view<br />
          👌 Pinch fingers to Zoom In/Out<br />
          ✌️ Shows Peace Sign to Open Letter
        </p>
      </div>
      {/* Letter Modal */}
      {showLetterModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#fdfbf7] text-slate-800 p-8 rounded-sm shadow-2xl max-w-md w-full relative transform rotate-1">
            {/* Paper Texture Effect */}
            <div className="absolute inset-0 border-b-2 border-r-2 border-slate-300 rounded-sm pointer-events-none"></div>

            <button
              onClick={() => setShowLetterModal(false)}
              className="absolute top-2 right-2 text-slate-400 hover:text-red-500 p-2"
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
    </div>
  );
};

export default Home;

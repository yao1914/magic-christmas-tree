
import React, { useEffect, useRef, useState } from 'react';

interface HandTrackerProps {
  onGesture: (gesture: { x: number; y: number; active: boolean; pinchDist?: number; isPeaceSign?: boolean }) => void;
}

const HandTracker: React.FC<HandTrackerProps> = ({ onGesture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [debugMode, setDebugMode] = useState(false);

  const onGestureRef = useRef(onGesture);
  useEffect(() => {
    onGestureRef.current = onGesture;
  }, [onGesture]);

  useEffect(() => {
    // @ts-ignore
    const { Hands, Camera } = window;
    if (!Hands || !Camera) return;

    let cameraInstance: any = null;
    let handsInstance: any = null;
    let active = true;

    const hands = new Hands({
      locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });
    handsInstance = hands;

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    hands.onResults((results: any) => {
      if (!active) return;

      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const landmarks = results.multiHandLandmarks[0];
        const indexTip = landmarks[8];
        const thumbTip = landmarks[4];
        const wrist = landmarks[0];

        // 1. Zoom Detection (Pinch Distance)
        // Distance between Thumb (4) and Index (8)
        const dxZoom = indexTip.x - thumbTip.x;
        const dyZoom = indexTip.y - thumbTip.y;
        const pinchDistance = Math.sqrt(dxZoom * dxZoom + dyZoom * dyZoom); // Range approx 0.0 (touching) to 0.2 (spread)

        // 2. Letter Open Detection (Peace Sign ✌️)
        // Index (8) and Middle (12) extended far from wrist
        // Ring (16) and Pinky (20) folded close to wrist
        const getDistStartToTip = (tipIdx: number) => {
          const t = landmarks[tipIdx];
          const dx = t.x - wrist.x;
          const dy = t.y - wrist.y;
          return Math.sqrt(dx * dx + dy * dy);
        };

        const distIndex = getDistStartToTip(8);
        const distMiddle = getDistStartToTip(12);
        const distRing = getDistStartToTip(16);
        const distPinky = getDistStartToTip(20);

        // Heuristic: Extended fingers are > 0.25 (approx), Folded are < 0.2 (approx)
        // Peace Sign: Index & Middle Long, Ring & Pinky Short
        const isPeaceSign = (distIndex > 0.2 && distMiddle > 0.2) && (distRing < 0.15 && distPinky < 0.15);


        // MIRROR FIX: Webcams are usually mirrored. 
        // 1 - x flips the coordinate so moving left (physical) results in left (logical)
        const mirroredX = 1 - indexTip.x;

        onGestureRef.current({
          x: mirroredX,
          y: indexTip.y,
          active: true,
          pinchDist: pinchDistance,
          isPeaceSign: isPeaceSign
        });

        if (canvasRef.current && debugMode) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            ctx.save();
            ctx.scale(-1, 1);
            ctx.translate(-canvasRef.current.width, 0);

            // Draw Cursor
            ctx.fillStyle = isPeaceSign ? '#10b981' : '#facc15'; // Green if Peace, Yellow otherwise
            ctx.beginPath();
            ctx.arc(indexTip.x * canvasRef.current.width, indexTip.y * canvasRef.current.height, isPeaceSign ? 20 : 10, 0, Math.PI * 2);
            ctx.fill();

            // Draw Peace Sign Debug Text
            if (isPeaceSign) {
              ctx.scale(-1, 1); // Flip back for text
              ctx.fillStyle = '#10b981';
              ctx.font = '24px Arial';
              ctx.fillText("PEACE! ✌️", -(indexTip.x * canvasRef.current.width) - 50, indexTip.y * canvasRef.current.height - 30);
              ctx.scale(-1, 1);
            }

            // Draw Pinch Line
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(thumbTip.x * canvasRef.current.width, thumbTip.y * canvasRef.current.height);
            ctx.lineTo(indexTip.x * canvasRef.current.width, indexTip.y * canvasRef.current.height);
            ctx.stroke();

            ctx.restore();
          }
        }
      } else {
        onGestureRef.current({ x: 0.5, y: 0.5, active: false, pinchDist: 0.1, isPeaceSign: false });
      }
    });

    if (videoRef.current) {
      cameraInstance = new Camera(videoRef.current, {
        onFrame: async () => {
          if (!active || !handsInstance) return;
          try {
            await handsInstance.send({ image: videoRef.current! });
          } catch (e) {
            if (active) console.error("MediaPipe error:", e);
          }
        },
        width: 640,
        height: 480
      });
      cameraInstance.start();
    }

    return () => {
      active = false;
      if (cameraInstance) {
        cameraInstance.stop();
      }
      if (handsInstance) {
        const instanceToClose = handsInstance;
        handsInstance = null;
        instanceToClose.close();
      }
    };
  }, [debugMode]);

  return (
    <div className="fixed bottom-4 right-4 z-40">
      <div className={`relative rounded-3xl overflow-hidden border-2 border-white/20 shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all duration-700 ${debugMode ? 'w-64 h-48 opacity-100' : 'w-0 h-0 opacity-0 pointer-events-none'}`}>
        <video ref={videoRef} className="hidden" />
        <canvas ref={canvasRef} className="w-full h-full bg-black/50" width={640} height={480} />
      </div>
      <button
        onClick={() => setDebugMode(!debugMode)}
        className="mt-3 bg-white/10 hover:bg-yellow-500 hover:text-black backdrop-blur-xl px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-widest text-white border border-white/20 transition-all active:scale-95 shadow-lg"
      >
        {debugMode ? 'Hide Tracker' : 'Magic Gestures'}
      </button>
    </div>
  );
};

export default HandTracker;

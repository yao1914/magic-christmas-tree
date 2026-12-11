
import React, { useEffect, useRef, useState } from 'react';

interface HandTrackerProps {
  onGesture: (gesture: { x: number; y: number; active: boolean; pinchDist?: number; isPeaceSign?: boolean }) => void;
}

// Pinned versions so a new release on the CDN can't silently change or break the app.
const HANDS_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/';
const CAMERA_UTILS = 'https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js';

const loadScript = (src: string) =>
  new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load ' + src));
    document.head.appendChild(s);
  });

let mediaPipeReady: Promise<void> | null = null;
const loadMediaPipe = () => {
  if (!mediaPipeReady) {
    mediaPipeReady = Promise.all([loadScript(HANDS_BASE + 'hands.js'), loadScript(CAMERA_UTILS)]).then(() => undefined);
    mediaPipeReady.catch(() => { mediaPipeReady = null; });
  }
  return mediaPipeReady;
};

/**
 * Hand-gesture control. The camera stays OFF until the person taps "Magic Gestures",
 * so opening a shared tree never asks for camera access by itself.
 * Video is processed only in the browser; nothing is uploaded.
 */
const HandTracker: React.FC<HandTrackerProps> = ({ onGesture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<'off' | 'starting' | 'on' | 'error'>('off');
  const [showPreview, setShowPreview] = useState(false); // tracker preview is hidden until the user asks for it

  const onGestureRef = useRef(onGesture);
  useEffect(() => {
    onGestureRef.current = onGesture;
  }, [onGesture]);

  const showPreviewRef = useRef(showPreview);
  useEffect(() => {
    showPreviewRef.current = showPreview;
  }, [showPreview]);

  useEffect(() => {
    if (!enabled) {
      setStatus('off');
      return;
    }

    let cameraInstance: any = null;
    let handsInstance: any = null;
    let active = true;
    setStatus('starting');

    loadMediaPipe()
      .then(async () => {
        if (!active) return;
        // @ts-ignore
        const { Hands, Camera } = window;
        const hands = new Hands({ locateFile: (file: string) => HANDS_BASE + file });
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

            // 1. Zoom: distance between thumb (4) and index (8)
            const dxZoom = indexTip.x - thumbTip.x;
            const dyZoom = indexTip.y - thumbTip.y;
            const pinchDistance = Math.sqrt(dxZoom * dxZoom + dyZoom * dyZoom);

            // 2. Peace sign ✌️: index & middle extended, ring & pinky folded
            const distFromWrist = (tipIdx: number) => {
              const t = landmarks[tipIdx];
              const dx = t.x - wrist.x;
              const dy = t.y - wrist.y;
              return Math.sqrt(dx * dx + dy * dy);
            };
            const isPeaceSign =
              distFromWrist(8) > 0.2 && distFromWrist(12) > 0.2 && distFromWrist(16) < 0.15 && distFromWrist(20) < 0.15;

            // Webcams are mirrored: 1 - x makes moving left (physically) move left on screen.
            onGestureRef.current({
              x: 1 - indexTip.x,
              y: indexTip.y,
              active: true,
              pinchDist: pinchDistance,
              isPeaceSign
            });

            const canvas = canvasRef.current;
            if (canvas && showPreviewRef.current) {
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.save();
                ctx.scale(-1, 1);
                ctx.translate(-canvas.width, 0);

                ctx.fillStyle = isPeaceSign ? '#10b981' : '#facc15';
                ctx.beginPath();
                ctx.arc(indexTip.x * canvas.width, indexTip.y * canvas.height, isPeaceSign ? 20 : 10, 0, Math.PI * 2);
                ctx.fill();

                if (isPeaceSign) {
                  ctx.scale(-1, 1);
                  ctx.fillStyle = '#10b981';
                  ctx.font = '24px Arial';
                  ctx.fillText('PEACE! ✌️', -(indexTip.x * canvas.width) - 50, indexTip.y * canvas.height - 30);
                  ctx.scale(-1, 1);
                }

                ctx.strokeStyle = '#3b82f6';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(thumbTip.x * canvas.width, thumbTip.y * canvas.height);
                ctx.lineTo(indexTip.x * canvas.width, indexTip.y * canvas.height);
                ctx.stroke();

                ctx.restore();
              }
            }
          } else {
            onGestureRef.current({ x: 0.5, y: 0.5, active: false, pinchDist: 0.1, isPeaceSign: false });
          }
        });

        if (!videoRef.current) return;
        cameraInstance = new Camera(videoRef.current, {
          onFrame: async () => {
            if (!active || !handsInstance) return;
            try {
              await handsInstance.send({ image: videoRef.current! });
            } catch (e) {
              if (active) console.error('MediaPipe error:', e);
            }
          },
          width: 640,
          height: 480
        });
        await cameraInstance.start();
        if (active) setStatus('on');
      })
      .catch((e) => {
        console.error('Hand tracking could not start:', e);
        if (active) setStatus('error');
      });

    return () => {
      active = false;
      if (cameraInstance) cameraInstance.stop();
      if (handsInstance) {
        const instanceToClose = handsInstance;
        handsInstance = null;
        instanceToClose.close();
      }
    };
  }, [enabled]);

  const label =
    status === 'starting' ? 'Starting camera…' : status === 'error' ? 'Camera unavailable' : enabled ? 'Stop Gestures' : 'Magic Gestures';

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {!enabled && (
        <div className="mb-2 max-w-[220px] bg-yellow-500 text-black text-[11px] font-bold px-3 py-2 rounded-2xl rounded-br-sm shadow-lg animate-bounce pointer-events-none text-right">
          👋 Tap <span className="underline">Magic Gestures</span> to control the tree with your hand!
        </div>
      )}
      {enabled && status === 'on' && !showPreview && (
        <div className="mb-2 bg-white/10 backdrop-blur-xl text-white/80 text-[11px] px-3 py-1.5 rounded-full border border-white/20 pointer-events-none">
          ✋ Camera on — wave, pinch or ✌️
        </div>
      )}
      <div className={`relative rounded-3xl overflow-hidden border-2 border-white/20 shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all duration-700 ${enabled && showPreview ? 'w-64 h-48 opacity-100' : 'w-0 h-0 opacity-0 pointer-events-none'}`}>
        <video ref={videoRef} className="hidden" playsInline muted />
        <canvas ref={canvasRef} className="w-full h-full bg-black/50" width={640} height={480} />
      </div>
      <div className="mt-3 flex gap-2">
        {enabled && status === 'on' && (
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="bg-white/10 hover:bg-white/20 backdrop-blur-xl px-4 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest text-white/80 border border-white/20"
          >
            {showPreview ? 'Hide Tracker' : 'Show Tracker'}
          </button>
        )}
        <button
          onClick={() => setEnabled(!enabled)}
          title={enabled ? 'Turn the camera off' : 'Control the tree with your hand (uses your camera; video stays on this device)'}
          className="bg-white/10 hover:bg-yellow-500 hover:text-black backdrop-blur-xl px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-widest text-white border border-white/20 transition-all active:scale-95 shadow-lg"
        >
          {label}
        </button>
      </div>
    </div>
  );
};

export default HandTracker;

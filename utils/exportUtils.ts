
// Makes text safe to put inside HTML (so "<", "&" etc. show as typed and can't inject markup).
const escapeHtml = (text: string) =>
    text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Helper: Convert ArrayBuffer to Base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
}

export const generateStandaloneHtml = (glbArrayBuffer: ArrayBuffer, letterContent: string): string => {
    const base64Model = arrayBufferToBase64(glbArrayBuffer);
    const safeLetterContent = escapeHtml(letterContent || "Merry Christmas!");

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
    <title>My Magic Christmas Tree</title>
    <style>
        body { margin: 0; overflow: hidden; background-color: #02040a; font-family: 'Segoe UI', sans-serif; }
        #canvas-container { width: 100vw; height: 100vh; }
        
        #loading {
            position: absolute; top: 0; left: 0; right: 0; bottom: 0;
            display: flex; justify-content: center; align-items: center;
            background: #02040a; color: #fbbf24; font-size: 1.5rem; font-weight: bold; z-index: 500;
            flex-direction: column; gap: 20px;
        }
        .spinner {
            width: 40px; height: 40px; border: 4px solid rgba(251, 191, 36, 0.3);
            border-top-color: #fbbf24; border-radius: 50%; animation: spin 1s linear infinite;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

        #controls-overlay {
            position: absolute; bottom: 20px; right: 20px;
            background: rgba(255, 255, 255, 0.05); backdrop-filter: blur(12px);
            padding: 20px; border-radius: 24px; border: 1px solid rgba(255, 255, 255, 0.1);
            color: white; text-align: right; pointer-events: none; user-select: none;
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        }
        .ctrl-title { font-size: 10px; opacity: 0.6; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 8px; font-weight: 900; }
        .ctrl-item { font-size: 13px; margin-bottom: 4px; font-weight: 500; text-shadow: 0 2px 4px rgba(0,0,0,0.5); }
        
        #cam-preview {
            position: absolute; top: 0; left: 0;
            width: 1px; height: 1px; opacity: 0; pointer-events: none;
            z-index: -1;
        }
        #permission-btn {
            position: absolute; bottom: 30px; left: 30px; transform: none;
            background: #fbbf24; color: #1e1e1e; border: none;
            padding: 12px 24px; border-radius: 50px; font-weight: 800; cursor: pointer;
            z-index: 100; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;
            box-shadow: 0 0 20px rgba(251, 191, 36, 0.4); transition: all 0.2s;
        }
        #permission-btn:hover { transform: scale(1.05); background: #fcd34d; }

        /* Modal Styles */
        #letter-modal {
            display: none; position: absolute; inset: 0; background: rgba(0,0,0,0.8);
            backdrop-filter: blur(8px); z-index: 1000;
            justify-content: center; align-items: center; opacity: 0; transition: opacity 0.3s ease;
        }
        #letter-modal.visible { opacity: 1; }
        
        .paper-card {
            background: #fdfbf7; color: #1e293b; padding: 3rem; border-radius: 2px;
            max-width: 450px; width: 90%; position: relative;
            transform: rotate(1deg) scale(0.9); box-shadow: 0 50px 100px -20px rgba(0, 0, 0, 0.5);
            text-align: center; transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
        #letter-modal.visible .paper-card { transform: rotate(1deg) scale(1); }

        .paper-border { 
            position: absolute; inset: 0; 
            box-shadow: inset 0 0 60px rgba(0,0,0,0.05); /* Vignette */
            border: 1px solid #e2e8f0; pointer-events: none; 
        }
        
        .close-btn { 
            position: absolute; top: 15px; right: 15px; background: none; border: none; 
            font-size: 2rem; cursor: pointer; color: #94a3b8; line-height: 1; transition: color 0.2s;
        }
        .close-btn:hover { color: #ef4444; }

        h3 { 
            text-transform: uppercase; letter-spacing: 0.2em; border-bottom: 2px solid #ef4444; 
            padding-bottom: 1.5rem; margin-bottom: 1.5rem; font-size: 1.2rem; color: #0f172a;
        }
        .msg-content { 
            font-size: 1.25rem; line-height: 1.8; white-space: pre-wrap; word-break: break-word; 
            font-family: 'Georgia', serif; color: #334155; 
        }
        .signature {
            margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid #e2e8f0; 
            font-size: 0.9rem; color: #94a3b8; font-style: italic; font-family: 'Georgia', serif;
        }
        .stamp {
            font-size: 3rem; margin-bottom: 1rem; color: #dc2626; 
            text-shadow: 2px 2px 0px rgba(0,0,0,0.1);
        }
    </style>
    
    <!-- Import Maps -->
    <script type="importmap">
        {
            "imports": {
                "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
                "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
            }
        }
    </script>
    
    <!-- MediaPipe -->
    <script src="https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils@0.3.1675466862/camera_utils.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/@mediapipe/control_utils@0.6.1675466023/control_utils.js" crossorigin="anonymous"></script>
    <script src="https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/hands.js" crossorigin="anonymous"></script>
</head>
<body>
    <div id="loading">
        <div class="spinner"></div>
        <div>Unpacking Decorations...</div>
    </div>
    
    <div id="canvas-container"></div>
    
    <!-- Camera is hidden but running -->
    <div id="cam-preview">
        <video id="input_video" style="width:100px; height:100px;" playsinline></video>
    </div>
    
    <!-- Button moved to main body -->
    <button id="permission-btn" onclick="startCamera()">Start Camera</button>

    <!-- Letter Modal -->
    <div id="letter-modal">
        <div class="paper-card">
            <div class="paper-border"></div>
            <button class="close-btn" onclick="closeModal()">&times;</button>
            <div class="stamp">✉️</div>
            <h3>Your Secret Message</h3>
            <div class="msg-content">${safeLetterContent}</div>
        </div>
    </div>

    <div id="controls-overlay">
        <div class="ctrl-title">Gesture Controls</div>
        <div class="ctrl-item">👋 Wave to Rotate</div>
        <div class="ctrl-item">👆 Lift to Pan View</div>
        <div class="ctrl-item">👌 Pinch to Zoom</div>
        <div class="ctrl-item">✌️ Peace to Open Letter</div>
    </div>

    <script type="module">
        import * as THREE from 'three';
        import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
        import { OrbitControls } from 'three/addons/controls/OrbitControls.js';


        // --- STATE & GLOBALS ---
        let camera, scene, renderer, controls, treeGroup;
        let letterMesh = null; // Will point to the 3D letter object
        let originalLetterY = 0; // For floating animation
        
        const clock = new THREE.Clock();
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();

        // Stars & Snow
        let stars, snowParticles;
        const snowCount = 1000;
        const snowVel = new Float32Array(snowCount);

        // --- INITIALIZATION ---
        function init() {
            // 1. Scene
            scene = new THREE.Scene();
            scene.background = new THREE.Color(0x050b1a);
            scene.fog = new THREE.FogExp2(0x050b1a, 0.02);

            // 2. Camera
            camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
            camera.position.set(0, 1.5, 12);

            // 3. Renderer
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(window.devicePixelRatio);
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.1;
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            document.getElementById('canvas-container').appendChild(renderer.domElement);

            // 4. Lights
            const ambient = new THREE.AmbientLight(0xffffff, 0.4);
            scene.add(ambient);

            const spot = new THREE.SpotLight(0xfffff0, 2);
            spot.position.set(5, 12, 5);
            spot.angle = 0.4;
            spot.penumbra = 0.5;
            spot.castShadow = true;
            spot.shadow.mapSize.width = 1024;
            spot.shadow.mapSize.height = 1024;
            scene.add(spot);

            const blueLight = new THREE.PointLight(0x4466ff, 1.5, 20);
            blueLight.position.set(-8, 4, -8);
            scene.add(blueLight);

            const orangeLight = new THREE.PointLight(0xffaa00, 1.0, 20);
            orangeLight.position.set(8, 2, 8);
            scene.add(orangeLight);


            // 5. Controls
            controls = new OrbitControls(camera, renderer.domElement);
            controls.enablePan = false;
            controls.minDistance = 5;
            controls.maxDistance = 25;
            controls.maxPolarAngle = Math.PI / 2 - 0.1; // Don't allow going below ground

            // 6. Environment (Snow & Stars)
            createEnvironment();

            // 7. Load GLTF
            // Use setTimeout to allow UI to render first
            setTimeout(loadModel, 100);

            // 8. Events
            window.addEventListener('resize', onResize);
            window.addEventListener('click', onClick);
            
            // 9. Start Loop
            animate();
        }

        function createEnvironment() {
            // Stars
            const starsGeo = new THREE.BufferGeometry();
            const starsPos = [];
            for(let i=0; i<3000; i++) {
                starsPos.push((Math.random()-0.5)*80, (Math.random()-0.5)*80, (Math.random()-0.5)*80);
            }
            starsGeo.setAttribute('position', new THREE.Float32BufferAttribute(starsPos, 3));
            stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({color: 0xffffff, size: 0.15, transparent: true, opacity: 0.8}));
            scene.add(stars);

            // Snow
            const snowGeo = new THREE.BufferGeometry();
            const snowPosBuffer = [];
            for(let i=0; i<snowCount; i++) {
                snowPosBuffer.push((Math.random()-0.5)*25, Math.random()*20, (Math.random()-0.5)*25);
                snowVel[i] = 0.02 + Math.random() * 0.05;
            }
            snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(snowPosBuffer, 3));
            snowParticles = new THREE.Points(snowGeo, new THREE.PointsMaterial({color: 0xffffff, size: 0.1, transparent: true, opacity: 0.7}));
            scene.add(snowParticles);
        }

        function loadModel() {
            try {
                // READ FROM DATA ELEMENT instead of JS String
                const dataElement = document.getElementById('model-data');
                if (!dataElement) throw new Error("Model data missing");
                
                const binaryString = window.atob(dataElement.textContent.trim());
                const len = binaryString.length;
                const bytes = new Uint8Array(len);
                for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);

                const loader = new GLTFLoader();
                loader.parse(bytes.buffer, '', (gltf) => {
                    treeGroup = gltf.scene;
                    
                    // --- TRAVERSAL & SETUP ---
                    treeGroup.traverse((child) => {
                        if (child.isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                            if(child.material.map) child.material.side = THREE.DoubleSide;
                        }
                        
                        // IDENTIFY THE LETTER
                        if (child.name && child.name.includes('LetterDecoration')) {
                            console.log("Found Letter:", child);
                            letterMesh = child;
                            originalLetterY = child.position.y;
                        }
                    });

                    scene.add(treeGroup);
                    document.getElementById('loading').style.display = 'none';
                }, undefined, (err) => {
                    console.error("Parse Error", err);
                    document.getElementById('loading').innerHTML = '<div style="color:red; text-align:center">Error Parsing Tree<br><small>File might be corrupt</small></div>';
                });

            } catch (e) {
                console.error("Load Error", e);
                document.getElementById('loading').innerHTML = '<div style="color:red; text-align:center">Error Loading Data<br><small>Memory Limit Exceeded?</small></div>';
            }
        }

        // --- ANIMATION LOOP ---
        function animate() {
            requestAnimationFrame(animate);
            const time = clock.getElapsedTime();
            const delta = clock.getDelta();

            controls.update();

            // 1. Animate Letter
            if (letterMesh) {
                letterMesh.position.y = originalLetterY + Math.sin(time * 2) * 0.1;
                letterMesh.rotation.y = Math.sin(time) * 0.15;
            }

            // 2. Animate Snow
            const positions = snowParticles.geometry.attributes.position.array;
            for(let i=0; i<snowCount; i++) {
                positions[i*3+1] -= snowVel[i]; 
                if (positions[i*3+1] < -2) {
                    positions[i*3+1] = 18; // Reset to top
                }
            }
            snowParticles.geometry.attributes.position.needsUpdate = true;

            // 3. Twinkle Stars
            if (Math.random() > 0.9) {
                stars.rotation.y += 0.0005;
            }

            renderer.render(scene, camera);
        }

        // --- UI & INTERACTION ---
        function onResize() {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }

        function onClick(event) {
            mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

            if (letterMesh) {
                raycaster.setFromCamera(mouse, camera);
                const intersects = raycaster.intersectObject(letterMesh, true);
                if (intersects.length > 0) {
                    openModal();
                }
            }
        }

        window.openModal = function() {
            const modal = document.getElementById('letter-modal');
            modal.style.display = 'flex';
            requestAnimationFrame(() => modal.classList.add('visible'));
        }

        window.closeModal = function() {
            const modal = document.getElementById('letter-modal');
            modal.classList.remove('visible');
            setTimeout(() => modal.style.display = 'none', 300);
        }

        // --- HAND GESTURES ---
        window.startCamera = async function() {
            const btn = document.getElementById('permission-btn');
            const videoElement = document.getElementById('input_video');
            btn.innerText = "Initializing...";

            try {
                const hands = new Hands({locateFile: (file) => \`https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/\${file}\`});
                hands.setOptions({
                    maxNumHands: 1,
                    modelComplexity: 1,
                    minDetectionConfidence: 0.6,
                    minTrackingConfidence: 0.6
                });
                hands.onResults(onHandResults);

                const cameraUtils = new Camera(videoElement, {
                    onFrame: async () => { await hands.send({image: videoElement}); },
                    width: 320, height: 240
                });
                
                await cameraUtils.start();
                btn.style.display = 'none'; 
            } catch (e) {
                console.error(e);
                btn.innerText = "Camera Denied / Error";
                btn.style.backgroundColor = "#ef4444";
            }
        };

        function onHandResults(results) {
            if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) return;

            const lm = results.multiHandLandmarks[0];
            const wrist = lm[0];
            const thumbTip = lm[4];
            const indexTip = lm[8];

            // 1. Pinch Detection (Zoom)
            const dx = indexTip.x - thumbTip.x;
            const dy = indexTip.y - thumbTip.y;
            const pinchDist = Math.sqrt(dx*dx + dy*dy);
            
            if (pinchDist > 0.02 && pinchDist < 0.3) {
                 const normalized = (pinchDist - 0.02) / 0.23; 
                 const targetZ = 6 + (normalized * 14);
                 camera.position.z += (targetZ - camera.position.z) * 0.1;
            }

            // 2. Peace Sign (Open Letter)
            const dist = (i) => Math.sqrt(Math.pow(lm[i].x - wrist.x, 2) + Math.pow(lm[i].y - wrist.y, 2));
            const dIndex = dist(8);
            const dMiddle = dist(12);
            const dRing = dist(16);
            const dPinky = dist(20);

            if (dIndex > 0.25 && dMiddle > 0.25 && dRing < 0.15 && dPinky < 0.15) {
                if (document.getElementById('letter-modal').style.display !== 'flex') {
                    openModal();
                }
            }

            // 3. Rotation / Pan
            if (treeGroup) {
                const x = 1 - lm[9].x;
                const y = lm[9].y;
                treeGroup.rotation.y += (x - 0.5) * 0.1;
                const targetY = 6 - (y * 6);
                camera.position.y += (targetY - camera.position.y) * 0.05;
            }
        }
    
        // Boot
        init();
    </script>
    
    <!-- DATA ISLAND: Stores the model data outside JS to prevent parse lag -->
    <script id="model-data" type="application/octet-stream">
${base64Model}
    </script>
</body>
</html>
    `;
};

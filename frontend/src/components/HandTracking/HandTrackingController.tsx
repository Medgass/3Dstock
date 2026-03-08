/* ==================== HAND TRACKING CONTROLLER ==================== */
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import {
  Camera,
  CameraOff,
  Settings,
  X,
  HelpCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { detectGesture, smoothPosition, getPalmCenter, drawHandSkeleton } from './gestureDetector';
import { DEFAULT_CONFIG, GESTURE_MAP, type GestureType, type HandTrackingConfig, type HandGestureState } from './types';
import { GestureIntro } from './GestureIntro';

/* ---- Gesture visual icons for HUD ---- */
const gestureIcons: Record<GestureType, { icon: string; label: string; color: string }> = {
  none: { icon: '❌', label: 'Aucun', color: '#64748b' },
  point: { icon: '☝️', label: 'Pointer', color: '#3b82f6' },
  pinch: { icon: '🤏', label: 'Clic', color: '#ef4444' },
  peace: { icon: '✌️', label: 'Clic Droit', color: '#f59e0b' },
  open_palm: { icon: '🖐️', label: 'Pan', color: '#10b981' },
  fist: { icon: '✊', label: 'Rotation', color: '#8b5cf6' },
  thumbs_up: { icon: '👍', label: 'Zoom +', color: '#06b6d4' },
  thumbs_down: { icon: '👎', label: 'Zoom -', color: '#f97316' },
  grab: { icon: '🫳', label: 'Drag', color: '#ec4899' },
};

const HandTrackingController: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const animFrameRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  const lastClickTimeRef = useRef<number>(0);
  const lastGestureRef = useRef<GestureType>('none');
  const prevPalmRef = useRef<{ x: number; y: number } | null>(null);
  const cursorPosRef = useRef({ x: 0.5, y: 0.5 });
  const wasPinchingRef = useRef(false);
  const pinchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [config, setConfig] = useState<HandTrackingConfig>(DEFAULT_CONFIG);
  const [isActive, setIsActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [cameraExpanded, setCameraExpanded] = useState(false);
  const [currentGesture, setCurrentGesture] = useState<HandGestureState | null>(null);
  const [fps, setFps] = useState(0);
  const [hasSeenIntro, setHasSeenIntro] = useState(() => {
    try {
      return localStorage.getItem('handtracking-intro-seen') === 'true';
    } catch {
      return false;
    }
  });

  const fpsCountRef = useRef(0);
  const fpsTimeRef = useRef(Date.now());

  /* ---- Initialize MediaPipe HandLandmarker ---- */
  const initHandLandmarker = useCallback(async () => {
    try {
      setIsLoading(true);
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );
      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      handLandmarkerRef.current = handLandmarker;
      return true;
    } catch (err) {
      console.error('Failed to init HandLandmarker:', err);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /* ---- Start webcam ---- */
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      return true;
    } catch (err) {
      console.error('Failed to access camera:', err);
      return false;
    }
  }, []);

  /* ---- Stop webcam ---- */
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  /* ---- Dispatch synthetic mouse events ---- */
  const dispatchMouseEvent = useCallback((type: string, x: number, y: number, button: number = 0) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return;

    const ev = new MouseEvent(type, {
      clientX: x,
      clientY: y,
      button,
      bubbles: true,
      cancelable: true,
      view: window,
    });
    el.dispatchEvent(ev);
  }, []);

  /* ---- Dispatch synthetic wheel event ---- */
  const dispatchWheelEvent = useCallback((x: number, y: number, deltaY: number) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return;

    const ev = new WheelEvent('wheel', {
      clientX: x,
      clientY: y,
      deltaY,
      bubbles: true,
      cancelable: true,
      view: window,
    });
    el.dispatchEvent(ev);
  }, []);

  /* ---- Process gestures into actions ---- */
  const processGesture = useCallback((state: HandGestureState) => {
    const now = Date.now();
    const sx = state.screenX;
    const sy = state.screenY;
    const prevGesture = lastGestureRef.current;

    switch (state.gesture) {
      case 'point': {
        // Move cursor - dispatch mousemove
        dispatchMouseEvent('mousemove', sx, sy);
        break;
      }

      case 'pinch': {
        if (!wasPinchingRef.current) {
          // Start of pinch → mousedown (click)
          wasPinchingRef.current = true;
          pinchStartRef.current = { x: sx, y: sy };
          dispatchMouseEvent('mousedown', sx, sy, 0);
          dispatchMouseEvent('click', sx, sy, 0);
          lastClickTimeRef.current = now;
        } else {
          // Continuing pinch → drag (mousemove with button pressed)
          dispatchMouseEvent('mousemove', sx, sy, 0);
        }
        break;
      }

      case 'peace': {
        // Right-click
        if (now - lastClickTimeRef.current > config.clickCooldown) {
          dispatchMouseEvent('contextmenu', sx, sy, 2);
          lastClickTimeRef.current = now;
        }
        break;
      }

      case 'open_palm': {
        // Pan: simulate middle mouse button drag
        if (prevPalmRef.current) {
          const dx = (state.palmCenter.x - prevPalmRef.current.x) * window.innerWidth * config.sensitivity;
          const dy = (state.palmCenter.y - prevPalmRef.current.y) * window.innerHeight * config.sensitivity;

          // Use pointer events for Three.js OrbitControls pan
          const centerX = window.innerWidth / 2;
          const centerY = window.innerHeight / 2;

          dispatchMouseEvent('mousemove', centerX + dx, centerY + dy, 1);
        }
        prevPalmRef.current = { ...state.palmCenter };
        break;
      }

      case 'fist': {
        // Rotate: simulate left mouse drag
        if (prevPalmRef.current) {
          const dx = (state.palmCenter.x - prevPalmRef.current.x) * window.innerWidth * config.sensitivity * 2;
          const dy = (state.palmCenter.y - prevPalmRef.current.y) * window.innerHeight * config.sensitivity * 2;

          const centerX = window.innerWidth / 2;
          const centerY = window.innerHeight / 2;

          // Simulate left-button drag for rotation
          const canvas = document.querySelector('canvas');
          if (canvas) {
            const pointerDown = new PointerEvent('pointerdown', {
              clientX: centerX,
              clientY: centerY,
              button: 0,
              bubbles: true,
              pointerId: 999,
            });
            const pointerMove = new PointerEvent('pointermove', {
              clientX: centerX + dx,
              clientY: centerY + dy,
              button: 0,
              buttons: 1,
              bubbles: true,
              pointerId: 999,
            });
            const pointerUp = new PointerEvent('pointerup', {
              clientX: centerX + dx,
              clientY: centerY + dy,
              button: 0,
              bubbles: true,
              pointerId: 999,
            });
            canvas.dispatchEvent(pointerDown);
            canvas.dispatchEvent(pointerMove);
            canvas.dispatchEvent(pointerUp);
          }
        }
        prevPalmRef.current = { ...state.palmCenter };
        break;
      }

      case 'thumbs_up': {
        // Zoom in
        dispatchWheelEvent(window.innerWidth / 2, window.innerHeight / 2, -80);
        break;
      }

      case 'thumbs_down': {
        // Zoom out
        dispatchWheelEvent(window.innerWidth / 2, window.innerHeight / 2, 80);
        break;
      }

      default:
        break;
    }

    // End pinch if gesture changed
    if (state.gesture !== 'pinch' && wasPinchingRef.current) {
      wasPinchingRef.current = false;
      if (pinchStartRef.current) {
        dispatchMouseEvent('mouseup', sx, sy, 0);
        pinchStartRef.current = null;
      }
    }

    // Reset palm tracking if not in palm/fist gesture
    if (state.gesture !== 'open_palm' && state.gesture !== 'fist') {
      prevPalmRef.current = null;
    }

    lastGestureRef.current = state.gesture;
  }, [config, dispatchMouseEvent, dispatchWheelEvent]);

  /* ---- Detection loop ---- */
  const detectFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const handLandmarker = handLandmarkerRef.current;

    if (!video || !canvas || !handLandmarker || video.readyState < 2) {
      animFrameRef.current = requestAnimationFrame(detectFrame);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas to match camera preview size
    const cw = canvas.width;
    const ch = canvas.height;

    // Run detection
    const startTime = performance.now();
    const result = handLandmarker.detectForVideo(video, startTime);

    // Clear overlay canvas
    ctx.clearRect(0, 0, cw, ch);

    if (result.landmarks && result.landmarks.length > 0) {
      const landmarks = result.landmarks[0] as NormalizedLandmark[];
      const handedness = result.handednesses?.[0]?.[0]?.categoryName === 'Right';

      // Detect gesture
      const { gesture, confidence, pinchStrength } = detectGesture(landmarks, handedness, config);

      // Get cursor position from index fingertip (mirrored)
      const indexTip = landmarks[8];
      const rawX = 1 - indexTip.x; // Mirror X
      const rawY = indexTip.y;

      // Smooth cursor
      const smoothed = smoothPosition(cursorPosRef.current, { x: rawX, y: rawY }, config.cursorSmoothing);
      cursorPosRef.current = smoothed;

      // Convert to screen coords with sensitivity
      const screenX = Math.max(0, Math.min(window.innerWidth, smoothed.x * window.innerWidth * config.sensitivity));
      const screenY = Math.max(0, Math.min(window.innerHeight, smoothed.y * window.innerHeight * config.sensitivity));

      const palmCenter = getPalmCenter(landmarks);

      const state: HandGestureState = {
        gesture,
        confidence,
        cursorX: smoothed.x,
        cursorY: smoothed.y,
        screenX,
        screenY,
        isPinching: gesture === 'pinch',
        pinchStrength,
        handedness: handedness ? 'Right' : 'Left',
        palmCenter: { x: 1 - palmCenter.x, y: palmCenter.y },
        velocity: { x: 0, y: 0 },
      };

      setCurrentGesture(state);
      processGesture(state);

      // Draw skeleton on overlay
      if (config.showSkeleton) {
        drawHandSkeleton(ctx, landmarks, cw, ch, gesture);
      }
    } else {
      setCurrentGesture(null);
      prevPalmRef.current = null;
      wasPinchingRef.current = false;
    }

    // FPS counter
    fpsCountRef.current++;
    const elapsed = Date.now() - fpsTimeRef.current;
    if (elapsed > 1000) {
      setFps(Math.round(fpsCountRef.current * 1000 / elapsed));
      fpsCountRef.current = 0;
      fpsTimeRef.current = Date.now();
    }

    animFrameRef.current = requestAnimationFrame(detectFrame);
  }, [config, processGesture]);

  /* ---- Toggle hand tracking ---- */
  const toggleTracking = useCallback(async () => {
    if (isActive) {
      // Deactivate
      cancelAnimationFrame(animFrameRef.current);
      stopCamera();
      setIsActive(false);
      setCurrentGesture(null);
    } else {
      // First time? Show intro
      if (!hasSeenIntro) {
        setShowIntro(true);
        return;
      }

      // Activate
      setIsLoading(true);
      if (!handLandmarkerRef.current) {
        const ok = await initHandLandmarker();
        if (!ok) {
          setIsLoading(false);
          return;
        }
      }
      const camOk = await startCamera();
      if (camOk) {
        setIsActive(true);
        setIsLoading(false);
        // Start detection loop after a short delay for camera warm-up
        setTimeout(() => {
          animFrameRef.current = requestAnimationFrame(detectFrame);
        }, 500);
      } else {
        setIsLoading(false);
      }
    }
  }, [isActive, hasSeenIntro, initHandLandmarker, startCamera, stopCamera, detectFrame]);

  /* ---- Handle intro close → activate ---- */
  const handleIntroClose = useCallback(async () => {
    setShowIntro(false);
    setHasSeenIntro(true);
    try {
      localStorage.setItem('handtracking-intro-seen', 'true');
    } catch {}

    // Now activate
    setIsLoading(true);
    if (!handLandmarkerRef.current) {
      const ok = await initHandLandmarker();
      if (!ok) {
        setIsLoading(false);
        return;
      }
    }
    const camOk = await startCamera();
    if (camOk) {
      setIsActive(true);
      setIsLoading(false);
      setTimeout(() => {
        animFrameRef.current = requestAnimationFrame(detectFrame);
      }, 500);
    } else {
      setIsLoading(false);
    }
  }, [initHandLandmarker, startCamera, detectFrame]);

  /* ---- Cleanup ---- */
  useEffect(() => {
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      stopCamera();
      handLandmarkerRef.current?.close();
    };
  }, [stopCamera]);

  const gestureInfo = currentGesture ? gestureIcons[currentGesture.gesture] : null;

  return (
    <>
      {/* ====== Floating Toggle Button ====== */}
      <div className="fixed bottom-6 right-6 z-[60] flex flex-col items-end gap-2">
        {/* Gesture HUD (when active) */}
        {isActive && currentGesture && gestureInfo && (
          <div
            className="glass rounded-xl px-3 py-2 flex items-center gap-2 pointer-events-auto animate-fade-in"
            style={{ borderColor: gestureInfo.color + '40', borderWidth: 1 }}
          >
            <span className="text-lg">{gestureInfo.icon}</span>
            <div>
              <div className="text-[11px] font-bold" style={{ color: gestureInfo.color }}>
                {gestureInfo.label}
              </div>
              <div className="text-[9px] text-dark-400">
                {Math.round(currentGesture.confidence * 100)}% · {fps} FPS
              </div>
            </div>
          </div>
        )}

        {/* Settings Panel */}
        {showSettings && (
          <div className="glass rounded-xl p-4 w-72 pointer-events-auto animate-slide-up">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-dark-100">⚙️ Paramètres Tracking</span>
              <button onClick={() => setShowSettings(false)} className="p-1 rounded-lg hover:bg-dark-700">
                <X size={14} className="text-dark-400" />
              </button>
            </div>

            <div className="space-y-3">
              {/* Camera preview toggle */}
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[11px] text-dark-300">Aperçu caméra</span>
                <button
                  onClick={() => setConfig((c) => ({ ...c, showCamera: !c.showCamera }))}
                  className={`w-8 h-4 rounded-full transition-colors ${config.showCamera ? 'bg-primary-500' : 'bg-dark-600'}`}
                >
                  <div className={`w-3 h-3 rounded-full bg-white transition-transform ${config.showCamera ? 'translate-x-4.5 ml-[18px]' : 'ml-[2px]'}`} />
                </button>
              </label>

              {/* Skeleton toggle */}
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-[11px] text-dark-300">Squelette main</span>
                <button
                  onClick={() => setConfig((c) => ({ ...c, showSkeleton: !c.showSkeleton }))}
                  className={`w-8 h-4 rounded-full transition-colors ${config.showSkeleton ? 'bg-primary-500' : 'bg-dark-600'}`}
                >
                  <div className={`w-3 h-3 rounded-full bg-white transition-transform ${config.showSkeleton ? 'ml-[18px]' : 'ml-[2px]'}`} />
                </button>
              </label>

              {/* Cursor smoothing */}
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[11px] text-dark-300">Lissage curseur</span>
                  <span className="text-[10px] text-dark-400">{Math.round(config.cursorSmoothing * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="95"
                  value={config.cursorSmoothing * 100}
                  onChange={(e) => setConfig((c) => ({ ...c, cursorSmoothing: parseInt(e.target.value) / 100 }))}
                  className="w-full h-1 rounded-full appearance-none bg-dark-600 accent-primary-500"
                />
              </div>

              {/* Sensitivity */}
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[11px] text-dark-300">Sensibilité</span>
                  <span className="text-[10px] text-dark-400">{config.sensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="80"
                  max="300"
                  value={config.sensitivity * 100}
                  onChange={(e) => setConfig((c) => ({ ...c, sensitivity: parseInt(e.target.value) / 100 }))}
                  className="w-full h-1 rounded-full appearance-none bg-dark-600 accent-primary-500"
                />
              </div>

              {/* Pinch threshold */}
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[11px] text-dark-300">Seuil pincement</span>
                  <span className="text-[10px] text-dark-400">{Math.round(config.pinchThreshold * 1000)}px</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="120"
                  value={config.pinchThreshold * 1000}
                  onChange={(e) => setConfig((c) => ({ ...c, pinchThreshold: parseInt(e.target.value) / 1000 }))}
                  className="w-full h-1 rounded-full appearance-none bg-dark-600 accent-primary-500"
                />
              </div>

              <div className="pt-2 border-t border-dark-700">
                <button
                  onClick={() => { setShowIntro(true); setShowSettings(false); }}
                  className="flex items-center gap-2 text-[11px] text-primary-400 hover:text-primary-300"
                >
                  <HelpCircle size={12} />
                  Revoir le tutoriel des gestes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2 pointer-events-auto">
          {isActive && (
            <>
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="w-10 h-10 rounded-xl glass flex items-center justify-center hover:bg-dark-700/50 transition-all"
                title="Paramètres"
              >
                <Settings size={16} className="text-dark-300" />
              </button>
              <button
                onClick={() => setShowIntro(true)}
                className="w-10 h-10 rounded-xl glass flex items-center justify-center hover:bg-dark-700/50 transition-all"
                title="Guide des gestes"
              >
                <HelpCircle size={16} className="text-dark-300" />
              </button>
            </>
          )}

          {/* Main toggle button */}
          <button
            onClick={toggleTracking}
            disabled={isLoading}
            className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-lg ${
              isLoading
                ? 'bg-dark-700 border border-dark-600 animate-pulse'
                : isActive
                ? 'bg-gradient-to-br from-emerald-500 to-cyan-500 border border-emerald-400/50 hover:scale-105'
                : 'glass border border-primary-500/30 hover:border-primary-400/60 hover:scale-105'
            }`}
            title={isActive ? 'Désactiver le contrôle gestuel' : 'Activer le contrôle gestuel'}
          >
            {isLoading ? (
              <div className="w-6 h-6 border-2 border-dark-400 border-t-primary-400 rounded-full animate-spin" />
            ) : isActive ? (
              <Camera size={24} className="text-white" />
            ) : (
              <CameraOff size={22} className="text-primary-400" />
            )}
          </button>
        </div>
      </div>

      {/* ====== Camera Preview (bottom-left) ====== */}
      {isActive && config.showCamera && (
        <div
          className={`fixed z-[55] transition-all duration-300 ${
            cameraExpanded
              ? 'bottom-4 left-4 w-80 h-60'
              : 'bottom-4 left-4 w-48 h-36'
          }`}
        >
          <div className="relative w-full h-full rounded-2xl overflow-hidden border border-dark-600/50 shadow-xl">
            {/* Video feed (mirrored) */}
            <video
              ref={videoRef}
              className="absolute inset-0 w-full h-full object-cover"
              style={{ transform: 'scaleX(-1)' }}
              playsInline
              muted
            />

            {/* Skeleton overlay */}
            <canvas
              ref={canvasRef}
              width={cameraExpanded ? 320 : 192}
              height={cameraExpanded ? 240 : 144}
              className="absolute inset-0 w-full h-full"
              style={{ transform: 'scaleX(-1)' }}
            />

            {/* Glass overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-dark-900/60 to-transparent pointer-events-none" />

            {/* Top-right controls */}
            <div className="absolute top-2 right-2 flex gap-1">
              <button
                onClick={() => setCameraExpanded(!cameraExpanded)}
                className="w-6 h-6 rounded-lg bg-dark-800/80 flex items-center justify-center hover:bg-dark-700/80"
              >
                {cameraExpanded ? <Minimize2 size={10} className="text-dark-300" /> : <Maximize2 size={10} className="text-dark-300" />}
              </button>
            </div>

            {/* Status bar */}
            <div className="absolute bottom-0 left-0 right-0 px-2.5 py-1.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[9px] text-dark-200 font-medium">
                  {currentGesture ? gestureIcons[currentGesture.gesture].label : 'En attente...'}
                </span>
              </div>
              <span className="text-[8px] text-dark-400">{fps} FPS</span>
            </div>
          </div>
        </div>
      )}

      {/* ====== Cursor Overlay (when tracking active) ====== */}
      {isActive && currentGesture && currentGesture.gesture !== 'none' && (
        <div
          className="fixed z-[70] pointer-events-none transition-transform duration-75"
          style={{
            left: currentGesture.screenX - 16,
            top: currentGesture.screenY - 16,
          }}
        >
          {/* Cursor ring */}
          <div
            className="w-8 h-8 rounded-full border-2 flex items-center justify-center"
            style={{
              borderColor: gestureIcons[currentGesture.gesture].color,
              backgroundColor: gestureIcons[currentGesture.gesture].color + '20',
              transform: currentGesture.gesture === 'pinch' ? 'scale(0.6)' : 'scale(1)',
              transition: 'transform 0.15s ease-out, border-color 0.2s',
            }}
          >
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: gestureIcons[currentGesture.gesture].color }}
            />
          </div>

          {/* Gesture label (mini) */}
          {config.showGestureLabel && (
            <div
              className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] font-bold px-1.5 py-0.5 rounded-full"
              style={{
                backgroundColor: gestureIcons[currentGesture.gesture].color + '30',
                color: gestureIcons[currentGesture.gesture].color,
              }}
            >
              {gestureIcons[currentGesture.gesture].icon} {gestureIcons[currentGesture.gesture].label}
            </div>
          )}
        </div>
      )}

      {/* ====== Intro Overlay ====== */}
      {showIntro && <GestureIntro onClose={handleIntroClose} />}
    </>
  );
};

export default HandTrackingController;

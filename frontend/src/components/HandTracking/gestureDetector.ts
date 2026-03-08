/* ==================== GESTURE DETECTOR ==================== */
import type { NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { GestureType, HandGestureState, HandTrackingConfig } from './types';

// MediaPipe Hand Landmarks indices
const WRIST = 0;
const THUMB_CMC = 1, THUMB_MCP = 2, THUMB_IP = 3, THUMB_TIP = 4;
const INDEX_MCP = 5, INDEX_PIP = 6, INDEX_DIP = 7, INDEX_TIP = 8;
const MIDDLE_MCP = 9, MIDDLE_PIP = 10, MIDDLE_DIP = 11, MIDDLE_TIP = 12;
const RING_MCP = 13, RING_PIP = 14, RING_DIP = 15, RING_TIP = 16;
const PINKY_MCP = 17, PINKY_PIP = 18, PINKY_DIP = 19, PINKY_TIP = 20;

function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.sqrt(
    (a.x - b.x) ** 2 +
    (a.y - b.y) ** 2 +
    ((a.z ?? 0) - (b.z ?? 0)) ** 2
  );
}

function dist2d(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

/** Check if a finger is extended (tip is above PIP in y-axis, i.e. lower y value) */
function isFingerExtended(landmarks: NormalizedLandmark[], tip: number, pip: number, mcp: number): boolean {
  // In normalized coords, y=0 is top of image
  // A finger is extended when tip.y < pip.y (tip is higher than pip)
  const tipL = landmarks[tip];
  const pipL = landmarks[pip];
  const mcpL = landmarks[mcp];
  return tipL.y < pipL.y && pipL.y < mcpL.y + 0.02;
}

/** Check if thumb is extended (works differently due to orientation) */
function isThumbExtended(landmarks: NormalizedLandmark[], isRight: boolean): boolean {
  const tip = landmarks[THUMB_TIP];
  const ip = landmarks[THUMB_IP];
  const mcp = landmarks[THUMB_MCP];
  // For right hand, extended thumb has tip.x < ip.x (further left in mirrored view)
  // For left hand, opposite
  if (isRight) {
    return tip.x < ip.x - 0.02;
  } else {
    return tip.x > ip.x + 0.02;
  }
}

/** Check if thumb is pointing up */
function isThumbUp(landmarks: NormalizedLandmark[]): boolean {
  const tip = landmarks[THUMB_TIP];
  const mcp = landmarks[THUMB_MCP];
  const wrist = landmarks[WRIST];
  // Thumb tip is significantly higher than MCP
  return tip.y < mcp.y - 0.08 && tip.y < wrist.y - 0.1;
}

/** Check if thumb is pointing down */
function isThumbDown(landmarks: NormalizedLandmark[]): boolean {
  const tip = landmarks[THUMB_TIP];
  const mcp = landmarks[THUMB_MCP];
  const wrist = landmarks[WRIST];
  return tip.y > mcp.y + 0.05 && tip.y > wrist.y + 0.03;
}

interface FingerStates {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

function getFingerStates(landmarks: NormalizedLandmark[], isRight: boolean): FingerStates {
  return {
    thumb: isThumbExtended(landmarks, isRight),
    index: isFingerExtended(landmarks, INDEX_TIP, INDEX_PIP, INDEX_MCP),
    middle: isFingerExtended(landmarks, MIDDLE_TIP, MIDDLE_PIP, MIDDLE_MCP),
    ring: isFingerExtended(landmarks, RING_TIP, RING_PIP, RING_MCP),
    pinky: isFingerExtended(landmarks, PINKY_TIP, PINKY_PIP, PINKY_MCP),
  };
}

function countExtended(fingers: FingerStates): number {
  return [fingers.thumb, fingers.index, fingers.middle, fingers.ring, fingers.pinky].filter(Boolean).length;
}

export function detectGesture(
  landmarks: NormalizedLandmark[],
  isRight: boolean,
  config: HandTrackingConfig
): { gesture: GestureType; confidence: number; pinchStrength: number } {
  const fingers = getFingerStates(landmarks, isRight);
  const extended = countExtended(fingers);

  // Pinch detection
  const pinchDist = dist(landmarks[THUMB_TIP], landmarks[INDEX_TIP]);
  const isPinching = pinchDist < config.pinchThreshold;
  const pinchStrength = Math.max(0, Math.min(1, 1 - (pinchDist / (config.pinchThreshold * 3))));

  // Thumbs up: only thumb extended, pointing up
  if (isThumbUp(landmarks) && !fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
    return { gesture: 'thumbs_up', confidence: 0.9, pinchStrength };
  }

  // Thumbs down: only thumb pointing down
  if (isThumbDown(landmarks) && !fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
    return { gesture: 'thumbs_down', confidence: 0.9, pinchStrength };
  }

  // Pinch / Grab
  if (isPinching) {
    return { gesture: 'pinch', confidence: 0.85 + pinchStrength * 0.15, pinchStrength };
  }

  // Open palm: all 5 fingers extended
  if (extended >= 4 && fingers.index && fingers.middle && fingers.ring) {
    return { gesture: 'open_palm', confidence: 0.85, pinchStrength };
  }

  // Peace sign: index + middle extended, others closed
  if (fingers.index && fingers.middle && !fingers.ring && !fingers.pinky) {
    return { gesture: 'peace', confidence: 0.85, pinchStrength };
  }

  // Point: only index extended
  if (fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
    return { gesture: 'point', confidence: 0.9, pinchStrength };
  }

  // Fist: no fingers extended (or just 1)
  if (extended <= 1 && !fingers.index && !fingers.middle) {
    return { gesture: 'fist', confidence: 0.8, pinchStrength };
  }

  return { gesture: 'none', confidence: 0.5, pinchStrength };
}

/** Smooth cursor position with exponential moving average */
export function smoothPosition(
  current: { x: number; y: number },
  target: { x: number; y: number },
  factor: number
): { x: number; y: number } {
  return {
    x: current.x + (target.x - current.x) * (1 - factor),
    y: current.y + (target.y - current.y) * (1 - factor),
  };
}

/** Get palm center from landmarks */
export function getPalmCenter(landmarks: NormalizedLandmark[]): { x: number; y: number } {
  const points = [landmarks[WRIST], landmarks[INDEX_MCP], landmarks[MIDDLE_MCP], landmarks[RING_MCP], landmarks[PINKY_MCP]];
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
  return { x: cx, y: cy };
}

/** Draw hand skeleton on a canvas */
export function drawHandSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmark[],
  width: number,
  height: number,
  gesture: GestureType
) {
  const gestureColors: Record<string, string> = {
    point: '#3b82f6',
    pinch: '#ef4444',
    peace: '#f59e0b',
    open_palm: '#10b981',
    fist: '#8b5cf6',
    thumbs_up: '#06b6d4',
    thumbs_down: '#f97316',
    grab: '#ec4899',
    none: '#64748b',
  };

  const color = gestureColors[gesture] || '#64748b';

  // Draw connections
  const connections = [
    [WRIST, THUMB_CMC], [THUMB_CMC, THUMB_MCP], [THUMB_MCP, THUMB_IP], [THUMB_IP, THUMB_TIP],
    [WRIST, INDEX_MCP], [INDEX_MCP, INDEX_PIP], [INDEX_PIP, INDEX_DIP], [INDEX_DIP, INDEX_TIP],
    [WRIST, MIDDLE_MCP], [MIDDLE_MCP, MIDDLE_PIP], [MIDDLE_PIP, MIDDLE_DIP], [MIDDLE_DIP, MIDDLE_TIP],
    [WRIST, RING_MCP], [RING_MCP, RING_PIP], [RING_PIP, RING_DIP], [RING_DIP, RING_TIP],
    [WRIST, PINKY_MCP], [PINKY_MCP, PINKY_PIP], [PINKY_PIP, PINKY_DIP], [PINKY_DIP, PINKY_TIP],
    [INDEX_MCP, MIDDLE_MCP], [MIDDLE_MCP, RING_MCP], [RING_MCP, PINKY_MCP],
  ];

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';

  for (const [a, b] of connections) {
    const la = landmarks[a];
    const lb = landmarks[b];
    ctx.beginPath();
    ctx.moveTo(la.x * width, la.y * height);
    ctx.lineTo(lb.x * width, lb.y * height);
    ctx.stroke();
  }

  // Draw landmarks
  for (let i = 0; i < landmarks.length; i++) {
    const lm = landmarks[i];
    const x = lm.x * width;
    const y = lm.y * height;
    const isTip = [THUMB_TIP, INDEX_TIP, MIDDLE_TIP, RING_TIP, PINKY_TIP].includes(i);

    ctx.beginPath();
    ctx.arc(x, y, isTip ? 5 : 3, 0, Math.PI * 2);
    ctx.fillStyle = isTip ? color : 'rgba(255,255,255,0.8)';
    ctx.fill();

    if (isTip) {
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

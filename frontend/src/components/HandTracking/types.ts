/* ==================== HAND TRACKING TYPES ==================== */

export type GestureType =
  | 'none'
  | 'point'        // Index finger pointing → move cursor
  | 'pinch'        // Thumb + index close → click / drag
  | 'peace'        // Index + middle up → right click
  | 'open_palm'    // All fingers extended → pan mode
  | 'fist'         // All fingers closed → rotate mode
  | 'thumbs_up'    // Thumb up → zoom in
  | 'thumbs_down'  // Thumb down → zoom out
  | 'grab';        // Pinch held → drag

export interface HandGestureState {
  gesture: GestureType;
  confidence: number;
  cursorX: number;       // Normalized 0-1 (from index tip)
  cursorY: number;       // Normalized 0-1
  screenX: number;       // Pixel coordinates
  screenY: number;       // Pixel coordinates
  isPinching: boolean;
  pinchStrength: number; // 0-1
  handedness: 'Left' | 'Right';
  palmCenter: { x: number; y: number };
  velocity: { x: number; y: number };
}

export interface HandTrackingConfig {
  enabled: boolean;
  showCamera: boolean;
  showSkeleton: boolean;
  showGestureLabel: boolean;
  cursorSmoothing: number;   // 0-1, higher = smoother
  pinchThreshold: number;    // Distance threshold for pinch detection
  clickCooldown: number;     // ms between clicks
  sensitivity: number;       // Cursor sensitivity multiplier
}

export const DEFAULT_CONFIG: HandTrackingConfig = {
  enabled: false,
  showCamera: true,
  showSkeleton: true,
  showGestureLabel: true,
  cursorSmoothing: 0.7,
  pinchThreshold: 0.06,
  clickCooldown: 400,
  sensitivity: 1.5,
};

export interface GestureInfo {
  id: GestureType;
  name: string;
  nameFr: string;
  description: string;
  icon: string;
  keys: string[];
}

export const GESTURE_MAP: GestureInfo[] = [
  {
    id: 'point',
    name: 'Point',
    nameFr: 'Pointer',
    description: 'Levez l\'index pour déplacer le curseur sur l\'écran',
    icon: '☝️',
    keys: ['Index levé', 'Autres doigts pliés'],
  },
  {
    id: 'pinch',
    name: 'Pinch',
    nameFr: 'Pincer',
    description: 'Rapprochez le pouce et l\'index pour cliquer',
    icon: '🤏',
    keys: ['Pouce + Index rapprochés', 'Clic gauche'],
  },
  {
    id: 'peace',
    name: 'Peace',
    nameFr: 'V / Paix',
    description: 'Levez l\'index et le majeur pour un clic droit (menu contextuel)',
    icon: '✌️',
    keys: ['Index + Majeur levés', 'Clic droit'],
  },
  {
    id: 'open_palm',
    name: 'Open Palm',
    nameFr: 'Paume ouverte',
    description: 'Ouvrez la main complètement et déplacez-la pour naviguer (pan)',
    icon: '🖐️',
    keys: ['5 doigts ouverts', 'Déplacer = Pan'],
  },
  {
    id: 'fist',
    name: 'Fist',
    nameFr: 'Poing fermé',
    description: 'Fermez le poing et déplacez-le pour pivoter la caméra (rotation)',
    icon: '✊',
    keys: ['Poing fermé', 'Déplacer = Rotation'],
  },
  {
    id: 'thumbs_up',
    name: 'Thumbs Up',
    nameFr: 'Pouce en haut',
    description: 'Levez le pouce pour zoomer vers l\'avant',
    icon: '👍',
    keys: ['Pouce vers le haut', 'Zoom avant'],
  },
  {
    id: 'thumbs_down',
    name: 'Thumbs Down',
    nameFr: 'Pouce en bas',
    description: 'Pointez le pouce vers le bas pour dézoomer',
    icon: '👎',
    keys: ['Pouce vers le bas', 'Zoom arrière'],
  },
  {
    id: 'grab',
    name: 'Grab & Drag',
    nameFr: 'Saisir & Glisser',
    description: 'Pincez et maintenez tout en déplaçant pour glisser-déposer',
    icon: '🫳',
    keys: ['Pincer + Maintenir', 'Déplacer = Drag'],
  },
];

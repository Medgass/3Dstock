/* ==================== GESTURE INTRO / TUTORIAL WITH HAND ILLUSTRATIONS ==================== */
import React, { useState } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Camera,
  Check,
} from 'lucide-react';
import { GESTURE_MAP } from './types';

interface GestureIntroProps {
  onClose: () => void;
}

/* ========== SVG HAND ILLUSTRATIONS ========== */
const HandSVG: Record<string, React.FC<{ color: string; size?: number }>> = {

  /* ☝️ POINT — index finger up */
  point: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M70 180 Q60 140 65 120 Q68 105 80 95 L80 75 Q80 60 90 60 L100 60 Q110 60 112 75 L112 95 Q128 100 130 115 Q132 130 130 145 Q128 170 120 180 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M88 60 Q87 20 95 10 Q100 5 105 10 Q113 20 112 60"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M112 95 Q122 88 128 92 Q134 95 130 105" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.6" />
      <path d="M125 105 Q135 100 138 105 Q140 110 135 118" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.6" />
      <path d="M132 118 Q140 115 142 120 Q143 126 138 132" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.6" />
      <path d="M80 95 Q65 90 60 95 Q55 100 58 108 Q60 115 68 115"
        fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.6" />
      <circle cx="100" cy="8" r="8" fill={color} opacity="0.3">
        <animate attributeName="r" values="6;10;6" dur="1.5s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.2;0.5;0.2" dur="1.5s" repeatCount="indefinite" />
      </circle>
      <circle cx="100" cy="8" r="4" fill={color} opacity="0.7" />
      <g opacity="0.6">
        <path d="M150 30 L170 30" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M155 15 L155 45" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M155 15 L150 20 M155 15 L160 20" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M155 45 L150 40 M155 45 L160 40" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M170 30 L165 25 M170 30 L165 35" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <text x="160" y="60" fill={color} fontSize="9" fontWeight="600" textAnchor="middle">DÉPLACER</text>
      </g>
    </svg>
  ),

  /* 🤏 PINCH — thumb + index touching */
  pinch: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M65 180 Q58 145 62 125 Q65 108 75 95 L78 80 Q80 70 90 72 L105 72 Q115 70 118 80 L120 95 Q135 102 137 120 Q138 140 135 160 Q132 175 125 180 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M90 72 Q88 45 92 35 Q96 28 100 32 Q105 38 108 55 Q110 65 112 72"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M75 95 Q58 85 52 78 Q48 70 55 65 Q62 60 70 65 Q78 70 82 72"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="82" cy="38" r="10" fill={color} opacity="0.25">
        <animate attributeName="r" values="8;14;8" dur="0.8s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0.15;0.4;0.15" dur="0.8s" repeatCount="indefinite" />
      </circle>
      <circle cx="82" cy="38" r="5" fill={color} opacity="0.8" />
      <path d="M118 80 Q128 75 133 80 Q136 85 132 92" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <path d="M130 95 Q138 92 140 98 Q141 104 137 110" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <path d="M135 112 Q142 110 143 116 Q143 122 139 128" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <g opacity="0.7">
        <text x="145" y="42" fill={color} fontSize="11" fontWeight="700">CLIC</text>
        <path d="M140 38 L108 38" stroke={color} strokeWidth="1.5" strokeDasharray="3 2" />
      </g>
    </svg>
  ),

  /* ✌️ PEACE — index + middle up */
  peace: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M68 180 Q60 145 64 125 Q68 108 78 98 L80 82 Q82 72 92 72 L108 72 Q118 72 120 82 L122 98 Q134 105 136 120 Q138 140 134 165 Q130 178 122 180 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M88 72 Q86 38 90 22 Q94 12 100 12 Q106 12 108 22 Q110 38 110 72"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M110 72 Q112 40 118 25 Q122 15 128 18 Q134 22 132 35 Q130 50 128 75"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M78 98 Q60 92 55 98 Q52 105 56 112 Q60 118 70 116"
        fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.6" />
      <path d="M134 108 Q142 105 144 112 Q145 118 140 124" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <path d="M138 126 Q144 124 145 130 Q145 136 141 140" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <path d="M100 10 L100 3" stroke={color} strokeWidth="2" opacity="0.5" strokeLinecap="round" />
      <path d="M128 16 L132 10" stroke={color} strokeWidth="2" opacity="0.5" strokeLinecap="round" />
      <g opacity="0.7">
        <rect x="148" y="20" width="48" height="22" rx="6" fill={color + '20'} stroke={color} strokeWidth="1" />
        <text x="172" y="35" fill={color} fontSize="10" fontWeight="700" textAnchor="middle">DROIT</text>
      </g>
    </svg>
  ),

  /* 🖐️ OPEN PALM — all 5 fingers spread */
  open_palm: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M60 180 Q52 148 56 128 Q60 112 70 100 L70 90 Q72 80 82 80 L118 80 Q128 80 130 90 L130 100 Q140 112 144 128 Q148 148 140 180 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M70 90 Q52 78 45 68 Q40 58 46 52 Q52 48 58 55 Q64 62 68 75"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M82 80 Q80 45 84 28 Q88 15 94 15 Q100 15 100 28 Q100 45 100 80"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M100 80 Q100 42 104 22 Q107 10 113 10 Q119 10 120 22 Q121 42 120 80"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M120 80 Q122 48 126 32 Q129 22 134 24 Q139 28 138 40 Q136 55 134 80"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M134 88 Q138 62 142 50 Q145 42 150 45 Q155 50 153 62 Q150 75 146 95"
        fill={color + '25'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <g opacity="0.5">
        <path d="M20 100 L8 100" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M8 100 L13 95 M8 100 L13 105" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M180 100 L192 100" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M192 100 L187 95 M192 100 L187 105" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M100 185 L100 195" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M100 195 L95 190 M100 195 L105 190" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <text x="100" y="198" fill={color} fontSize="8" fontWeight="600" textAnchor="middle" dy="6">PAN</text>
      </g>
    </svg>
  ),

  /* ✊ FIST — all fingers closed */
  fist: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M62 180 Q55 152 58 130 Q60 115 68 105 Q72 95 80 90 Q88 86 95 84 L110 84 Q120 86 128 92 Q136 100 140 112 Q144 128 142 152 Q140 172 135 180 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M78 90 Q76 78 82 72 Q88 68 94 72 Q98 76 96 84"
        fill={color + '30'} stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M96 84 Q94 74 100 68 Q106 64 112 68 Q116 72 114 82"
        fill={color + '30'} stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M114 86 Q112 78 118 72 Q124 68 130 74 Q134 80 130 90"
        fill={color + '30'} stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M68 105 Q55 98 50 90 Q48 82 54 78 Q60 74 66 78 Q72 82 76 90"
        fill={color + '30'} stroke={color} strokeWidth="2" strokeLinecap="round" />
      <g opacity="0.6">
        <path d="M160 65 A 35 35 0 0 1 160 135" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M160 65 L155 72 M160 65 L167 70" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M160 135 L155 128 M160 135 L167 130" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <text x="178" y="104" fill={color} fontSize="9" fontWeight="600">ROTATION</text>
      </g>
    </svg>
  ),

  /* 👍 THUMBS UP */
  thumbs_up: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M60 180 Q54 155 58 135 Q62 118 72 108 Q80 100 90 96 L115 96 Q128 100 135 110 Q140 120 142 138 Q144 158 138 180 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M82 96 Q80 86 86 82 Q92 78 98 82 Q102 86 100 94"
        fill={color + '30'} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M100 94 Q98 84 104 80 Q110 76 116 80 Q120 84 118 94"
        fill={color + '30'} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M118 96 Q116 88 122 84 Q128 80 134 86 Q136 92 132 100"
        fill={color + '30'} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M72 108 Q56 100 52 88 Q50 72 54 55 Q56 42 62 32 Q68 24 75 28 Q82 32 80 48 Q78 62 78 80 Q78 92 80 100"
        fill={color + '30'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="68" cy="26" r="8" fill={color} opacity="0.25">
        <animate attributeName="r" values="6;12;6" dur="1.2s" repeatCount="indefinite" />
      </circle>
      <g opacity="0.6">
        <path d="M68 20 L68 4" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M68 4 L62 12 M68 4 L74 12" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <text x="150" y="50" fill={color} fontSize="10" fontWeight="700">ZOOM +</text>
        <path d="M140 46 L95 30" stroke={color} strokeWidth="1" strokeDasharray="3 2" opacity="0.5" />
      </g>
    </svg>
  ),

  /* 👎 THUMBS DOWN */
  thumbs_down: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M60 20 Q54 45 58 65 Q62 82 72 92 Q80 100 90 104 L115 104 Q128 100 135 90 Q140 80 142 62 Q144 42 138 20 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M82 104 Q80 114 86 118 Q92 122 98 118 Q102 114 100 106"
        fill={color + '30'} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M100 106 Q98 116 104 120 Q110 124 116 120 Q120 116 118 106"
        fill={color + '30'} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M118 104 Q116 112 122 116 Q128 120 134 114 Q136 108 132 100"
        fill={color + '30'} stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M72 92 Q56 100 52 112 Q50 128 54 145 Q56 158 62 168 Q68 176 75 172 Q82 168 80 152 Q78 138 78 120 Q78 108 80 100"
        fill={color + '30'} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="68" cy="174" r="8" fill={color} opacity="0.25">
        <animate attributeName="r" values="6;12;6" dur="1.2s" repeatCount="indefinite" />
      </circle>
      <g opacity="0.6">
        <path d="M68 180 L68 196" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M68 196 L62 188 M68 196 L74 188" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <text x="150" y="155" fill={color} fontSize="10" fontWeight="700">ZOOM −</text>
        <path d="M140 152 L95 172" stroke={color} strokeWidth="1" strokeDasharray="3 2" opacity="0.5" />
      </g>
    </svg>
  ),

  /* 🫳 GRAB — pinch held + drag */
  grab: ({ color, size = 180 }) => (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none">
      <path d="M65 180 Q58 148 62 128 Q66 112 76 102 L78 88 Q80 78 90 78 L108 78 Q118 78 120 88 L122 102 Q132 108 134 122 Q136 140 132 165 Q130 178 122 180 Z"
        fill={color + '20'} stroke={color} strokeWidth="2.5" />
      <path d="M88 78 Q86 55 92 42 Q96 35 102 40 Q108 48 106 62 Q104 72 105 78"
        fill={color + '25'} stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d="M76 102 Q60 94 54 85 Q50 78 56 72 Q64 68 72 74 Q78 78 80 85"
        fill={color + '25'} stroke={color} strokeWidth="2" strokeLinecap="round" />
      <circle cx="88" cy="48" r="7" fill={color} opacity="0.3">
        <animate attributeName="r" values="5;10;5" dur="0.7s" repeatCount="indefinite" />
      </circle>
      <circle cx="88" cy="48" r="3" fill={color} opacity="0.8" />
      <path d="M118 82 Q125 75 130 80 Q133 86 130 92" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <path d="M128 95 Q135 92 137 98 Q138 104 134 108" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <path d="M132 110 Q138 108 139 114 Q139 120 136 124" fill={color + '15'} stroke={color} strokeWidth="1.5" opacity="0.5" />
      <g opacity="0.6">
        <path d="M145 50 L170 50" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M170 50 L165 45 M170 50 L165 55" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M145 50 L150 45 M145 50 L150 55" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        <text x="158" y="42" fill={color} fontSize="8" fontWeight="600" textAnchor="middle">DRAG</text>
      </g>
    </svg>
  ),
};


/* ========== GESTURE COLORS ========== */
const gestureColors: Record<string, string> = {
  point: '#3b82f6',
  pinch: '#ef4444',
  peace: '#f59e0b',
  open_palm: '#10b981',
  fist: '#8b5cf6',
  thumbs_up: '#06b6d4',
  thumbs_down: '#f97316',
  grab: '#ec4899',
};


export const GestureIntro: React.FC<GestureIntroProps> = ({ onClose }) => {
  const [step, setStep] = useState(0);

  const totalSteps = GESTURE_MAP.length + 2;

  const nextStep = () => {
    if (step < totalSteps - 1) setStep(step + 1);
    else onClose();
  };
  const prevStep = () => { if (step > 0) setStep(step - 1); };

  const gestureIndex = step - 1;

  /* ========== HOW-TO DESCRIPTIONS ========== */
  const howToText: Record<string, React.ReactNode> = {
    point: <>Levez uniquement votre <strong style={{ color: gestureColors.point }}>index</strong> en gardant les autres doigts repliés. Déplacez votre main pour <span style={{ color: gestureColors.point }}>bouger le curseur</span> sur l'écran.</>,
    pinch: <>Rapprochez la pointe de votre <strong style={{ color: gestureColors.pinch }}>pouce et de votre index</strong>. Contact bref = <span style={{ color: gestureColors.pinch }}>clic</span>, maintenir = glisser.</>,
    peace: <>Levez l'<strong style={{ color: gestureColors.peace }}>index et le majeur</strong> en V. Cela déclenche un <span style={{ color: gestureColors.peace }}>clic droit</span> contextuel.</>,
    open_palm: <>Ouvrez complètement votre main, <strong style={{ color: gestureColors.open_palm }}>5 doigts écartés</strong>. Déplacez pour <span style={{ color: gestureColors.open_palm }}>naviguer (pan)</span> dans la scène 3D.</>,
    fist: <>Fermez votre <strong style={{ color: gestureColors.fist }}>poing</strong> complètement. Déplacez-le pour faire <span style={{ color: gestureColors.fist }}>pivoter la vue 3D</span> (orbite).</>,
    thumbs_up: <>Fermez le poing et levez le <strong style={{ color: gestureColors.thumbs_up }}>pouce vers le haut</strong>. La caméra <span style={{ color: gestureColors.thumbs_up }}>zoomera vers l'avant</span> progressivement.</>,
    thumbs_down: <>Fermez le poing et pointez le <strong style={{ color: gestureColors.thumbs_down }}>pouce vers le bas</strong>. La caméra <span style={{ color: gestureColors.thumbs_down }}>dézoomera</span> (recul).</>,
    grab: <>Commencez par un <strong style={{ color: gestureColors.grab }}>pincement</strong> puis maintenez tout en déplaçant la main. Idéal pour le <span style={{ color: gestureColors.grab }}>drag & drop</span>.</>,
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-dark-900/90 backdrop-blur-md" onClick={onClose} />

      {/* Content — wider for side-by-side layout */}
      <div className="relative w-[640px] max-h-[88vh] bg-dark-800 border border-dark-600 rounded-3xl shadow-2xl overflow-hidden animate-scale-in">
        {/* Close */}
        <button onClick={onClose} className="absolute top-4 right-4 z-10 p-2 rounded-xl hover:bg-dark-700 transition-colors">
          <X size={18} className="text-dark-400" />
        </button>

        {/* Progress bar */}
        <div className="h-1 bg-dark-700">
          <div className="h-full bg-gradient-to-r from-primary-500 to-cyan-400 transition-all duration-500"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }} />
        </div>

        {/* ======== WELCOME PAGE ======== */}
        {step === 0 && (
          <div className="px-10 py-10 text-center">
            {/* Big open-palm SVG */}
            <div className="relative w-40 h-40 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full border-2 border-primary-500/20" style={{
                animation: 'spin 8s linear infinite',
                borderStyle: 'dashed',
              }} />
              <div className="absolute inset-4 flex items-center justify-center">
                {HandSVG.open_palm({ color: '#10b981', size: 120 })}
              </div>
            </div>

            <h2 className="text-2xl font-bold text-dark-100 mb-3">Contrôle Gestuel</h2>
            <p className="text-sm text-dark-300 mb-2 max-w-md mx-auto">
              Contrôlez l'entrepôt 3D entièrement avec vos mains grâce à la caméra.
              Plus besoin de souris !
            </p>
            <p className="text-xs text-dark-400 mb-8">
              Powered by MediaPipe Hand Tracking · Détection en temps réel
            </p>

            {/* Mini gesture grid preview */}
            <div className="grid grid-cols-4 gap-2 mb-6 max-w-md mx-auto">
              {GESTURE_MAP.slice(0, 8).map((g) => {
                const c = gestureColors[g.id] || '#64748b';
                const Svg = HandSVG[g.id];
                return (
                  <div key={g.id} className="bg-dark-700/40 rounded-xl p-2 border border-dark-600 flex flex-col items-center gap-1">
                    {Svg ? Svg({ color: c, size: 44 }) : <span className="text-2xl">{g.icon}</span>}
                    <div className="text-[9px] font-medium truncate" style={{ color: c }}>{g.nameFr}</div>
                  </div>
                );
              })}
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-[11px] text-amber-300">
              📷 L'accès à votre caméra sera demandé. Aucune donnée n'est envoyée — tout est traité localement.
            </div>
          </div>
        )}

        {/* ======== GESTURE PAGES (side-by-side) ======== */}
        {step >= 1 && step <= GESTURE_MAP.length && (() => {
          const gesture = GESTURE_MAP[gestureIndex];
          if (!gesture) return null;
          const color = gestureColors[gesture.id] || '#64748b';
          const Svg = HandSVG[gesture.id];

          return (
            <div className="px-8 py-8">
              {/* Step counter */}
              <div className="text-[10px] text-dark-500 mb-5 font-medium text-center tracking-widest">
                GESTE {gestureIndex + 1} / {GESTURE_MAP.length}
              </div>

              <div className="flex gap-6 items-start">
                {/* LEFT — hand illustration */}
                <div className="flex-shrink-0 flex flex-col items-center">
                  <div className="relative">
                    {/* Animated glow */}
                    <div className="absolute inset-0 rounded-2xl blur-xl opacity-20"
                      style={{ backgroundColor: color }} />
                    <div className="relative bg-dark-700/40 rounded-2xl p-4 border"
                      style={{ borderColor: color + '40' }}>
                      {Svg ? Svg({ color, size: 170 }) : (
                        <div className="w-[170px] h-[170px] flex items-center justify-center">
                          <span className="text-7xl">{gesture.icon}</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Gesture name below SVG */}
                  <h3 className="text-lg font-bold mt-3" style={{ color }}>{gesture.nameFr}</h3>
                  <div className="text-[10px] text-dark-500 font-medium uppercase tracking-wider">{gesture.name}</div>
                </div>

                {/* RIGHT — info */}
                <div className="flex-1 min-w-0 pt-1">
                  {/* Description */}
                  <p className="text-sm text-dark-200 mb-5 leading-relaxed">{gesture.description}</p>

                  {/* Key tags */}
                  <div className="flex flex-wrap gap-2 mb-5">
                    {gesture.keys.map((key, i) => (
                      <span key={i} className="px-3 py-1.5 rounded-lg text-[11px] font-medium"
                        style={{ backgroundColor: color + '18', color, border: `1px solid ${color}35` }}>
                        {key}
                      </span>
                    ))}
                  </div>

                  {/* How-to box */}
                  <div className="bg-dark-700/40 rounded-xl p-4 border border-dark-700">
                    <div className="text-[10px] text-dark-500 mb-2 font-semibold uppercase tracking-wider flex items-center gap-1">
                      <span style={{ color }}>▶</span> Comment faire
                    </div>
                    <div className="text-[12px] text-dark-300 leading-relaxed">
                      {howToText[gesture.id]}
                    </div>
                  </div>

                  {/* Visual hint */}
                  <div className="mt-4 flex items-center gap-2 text-[10px] text-dark-500">
                    <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: color }} />
                    Maintenez le geste pendant au moins 0.3s pour l'activer
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ======== READY PAGE ======== */}
        {step === totalSteps - 1 && (
          <div className="px-10 py-10 text-center">
            <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 flex items-center justify-center">
              <Check size={36} className="text-emerald-400" />
            </div>
            <h2 className="text-2xl font-bold text-dark-100 mb-3">Vous êtes prêt !</h2>
            <p className="text-sm text-dark-300 mb-6 max-w-sm mx-auto">
              La caméra va s'activer et vous pourrez contrôler l'application avec vos gestes.
            </p>

            {/* Full reference card */}
            <div className="bg-dark-700/30 rounded-xl p-5 border border-dark-700 mb-5 text-left">
              <div className="text-[10px] text-dark-500 font-medium mb-3 text-center uppercase tracking-wider">
                Référence complète
              </div>
              <div className="grid grid-cols-2 gap-3">
                {GESTURE_MAP.map((g) => {
                  const c = gestureColors[g.id] || '#64748b';
                  const Svg = HandSVG[g.id];
                  return (
                    <div key={g.id} className="flex items-center gap-3 bg-dark-700/30 rounded-lg p-2 border border-dark-700">
                      <div className="flex-shrink-0">
                        {Svg ? Svg({ color: c, size: 40 }) : <span className="text-xl">{g.icon}</span>}
                      </div>
                      <div>
                        <div className="text-[11px] font-semibold" style={{ color: c }}>{g.nameFr}</div>
                        <div className="text-[9px] text-dark-400">{g.keys.join(' · ')}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-dark-700/30 rounded-xl p-3 text-[11px] text-dark-400">
              💡 Bouton <span className="text-emerald-400">📷 caméra</span> en bas à droite pour activer/désactiver.
              <span className="text-primary-400"> ⚙️ Paramètres</span> pour la sensibilité.
            </div>
          </div>
        )}

        {/* ======== NAVIGATION ======== */}
        <div className="px-10 py-4 border-t border-dark-700 flex items-center justify-between">
          <button onClick={prevStep} disabled={step === 0}
            className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs transition-all ${
              step === 0 ? 'text-dark-600 cursor-not-allowed' : 'text-dark-300 hover:text-dark-100 hover:bg-dark-700'
            }`}>
            <ChevronLeft size={14} /> Précédent
          </button>

          {/* Dots */}
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <button key={i} onClick={() => setStep(i)}
                className={`rounded-full transition-all ${
                  i === step ? 'w-5 h-2 bg-primary-500' : i < step ? 'w-2 h-2 bg-primary-500/40' : 'w-2 h-2 bg-dark-600'
                }`} />
            ))}
          </div>

          <button onClick={nextStep}
            className={`flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              step === totalSteps - 1
                ? 'bg-gradient-to-r from-emerald-500 to-cyan-500 text-white hover:brightness-110'
                : 'bg-primary-500/20 text-primary-300 border border-primary-500/30 hover:bg-primary-500/30'
            }`}>
            {step === totalSteps - 1 ? (<><Camera size={14} /> Activer la caméra</>) : (<>Suivant <ChevronRight size={14} /></>)}
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { Suspense, useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  OrbitControls,
  PerspectiveCamera,
  Text,
  Html,
  Grid,
  Line,
  Billboard,
  RoundedBox,
} from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '../../store/useStore';
import {
  Play,
  Pause,
  RotateCcw,
  Eye,
  Box,
  Info,
  Activity,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  Package,
  BarChart3,
  ShoppingCart,
  Truck,
  Brain,
  AlertTriangle,
  Bell,
  Layers,
  Target,
  X,
  ChevronRight,
  ChevronDown,
  MapPin,
  Move,
  Check,
  Star,
  Clock,
  DollarSign,
  Thermometer,
  Weight,
  Hash,
  Calendar,
  Warehouse,
  Plus,
  Trash2,
  Edit3,
  ArrowLeftRight,
  Grip,
  Copy,
  Search,
} from 'lucide-react';
import { Product, Shelf, Supplier, SupplyOrder, PanelType, ContextMenuState, DialogState, Position3D, WarehouseZone, StorageType } from '../../types';
import HandTrackingController from '../HandTracking/HandTrackingController';

/* ==================== CATEGORY COLORS ==================== */
const categoryColors: Record<string, string> = {
  beverages: '#3b82f6',
  food: '#f59e0b',
  dairy: '#06b6d4',
  bakery: '#f97316',
  cleaning: '#8b5cf6',
  packaging: '#ec4899',
  equipment: '#64748b',
};

const categoryShapes: Record<string, string> = {
  beverages: 'cylinder',
  food: 'box',
  dairy: 'roundedBox',
  bakery: 'cone',
  cleaning: 'cylinder',
  packaging: 'box',
  equipment: 'box',
};

const categoryLabels: Record<string, string> = {
  beverages: 'Boissons',
  food: 'Alimentaire',
  dairy: 'Laitier',
  bakery: 'Boulangerie',
  cleaning: 'Nettoyage',
  packaging: 'Emballage',
  equipment: 'Équipement',
};

/* ==================== FLOOR ==================== */
const Floor: React.FC<{ onRightClick?: (e: any) => void }> = ({ onRightClick }) => (
  <group>
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -0.01, 0]}
      receiveShadow
      onContextMenu={(e) => {
        e.stopPropagation();
        if (onRightClick) onRightClick(e);
      }}
    >
      <planeGeometry args={[40, 25]} />
      <meshStandardMaterial color="#111827" />
    </mesh>
    <Grid
      args={[40, 25]}
      cellSize={1}
      cellThickness={0.5}
      cellColor="#1e293b"
      sectionSize={5}
      sectionThickness={1}
      sectionColor="#334155"
      position={[0, 0.01, 0]}
      fadeDistance={30}
    />
    {/* Zone markers */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-14, 0.02, 0]}>
      <planeGeometry args={[5, 10]} />
      <meshStandardMaterial color="#22c55e" transparent opacity={0.06} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[14, 0.02, 0]}>
      <planeGeometry args={[5, 10]} />
      <meshStandardMaterial color="#3b82f6" transparent opacity={0.06} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-8, 0.02, -9]}>
      <planeGeometry args={[4, 4]} />
      <meshStandardMaterial color="#f59e0b" transparent opacity={0.06} />
    </mesh>
  </group>
);

/* ==================== ENHANCED PRODUCT 3D MODEL ==================== */
interface Product3DProps {
  product: Product;
  position: [number, number, number];
  onClick: () => void;
  isSelected: boolean;
  placementMode: boolean;
}

const Product3D: React.FC<Product3DProps> = ({ product, position, onClick, isSelected, placementMode }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const prevQuantityRef = useRef(product.quantity);
  const flashRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const fillRatio = Math.min(1, product.quantity / product.maxCapacity);
  const boxHeight = Math.max(0.08, fillRatio * 0.4);
  const color = categoryColors[product.category] || '#64748b';
  const shape = categoryShapes[product.category] || 'box';

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    if (product.quantity !== prevQuantityRef.current) {
      flashRef.current = 1;
      prevQuantityRef.current = product.quantity;
    }

    if (flashRef.current > 0) {
      flashRef.current = Math.max(0, flashRef.current - delta * 2);
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = flashRef.current * 0.8;
    }

    if (product.status === 'critical' || product.status === 'out_of_stock') {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.06 + 1;
      meshRef.current.scale.x = pulse;
      meshRef.current.scale.z = pulse;
    }

    if (isSelected) {
      const float = Math.sin(state.clock.elapsedTime * 2) * 0.02;
      meshRef.current.position.y = boxHeight / 2 + float;
    }

    if (hovered && !isSelected) {
      meshRef.current.scale.x = THREE.MathUtils.lerp(meshRef.current.scale.x, 1.1, delta * 5);
      meshRef.current.scale.z = THREE.MathUtils.lerp(meshRef.current.scale.z, 1.1, delta * 5);
    }
  });

  const statusGlow = product.status === 'critical' ? '#ef4444' :
    product.status === 'low' ? '#f59e0b' :
    product.status === 'overstock' ? '#a855f7' : color;

  const renderShape = () => {
    const commonProps = {
      ref: meshRef as any,
      castShadow: true,
      position: [0, boxHeight / 2, 0] as [number, number, number],
      onClick: (e: any) => { e.stopPropagation(); onClick(); },
      onPointerOver: () => setHovered(true),
      onPointerOut: () => setHovered(false),
    };

    const materialProps = {
      color,
      transparent: true,
      opacity: product.quantity === 0 ? 0.15 : 0.9,
      emissive: statusGlow,
      emissiveIntensity: 0,
      metalness: 0.3,
      roughness: 0.4,
    };

    switch (shape) {
      case 'cylinder':
        return (
          <mesh {...commonProps}>
            <cylinderGeometry args={[0.08, 0.08, boxHeight, 12]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
        );
      case 'cone':
        return (
          <mesh {...commonProps}>
            <coneGeometry args={[0.1, boxHeight, 8]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
        );
      case 'roundedBox':
        return (
          <mesh {...commonProps}>
            <boxGeometry args={[0.16, boxHeight, 0.16]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
        );
      default:
        return (
          <mesh {...commonProps}>
            <boxGeometry args={[0.18, boxHeight, 0.22]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
        );
    }
  };

  return (
    <group position={position}>
      {renderShape()}

      {/* Fill level bar */}
      <mesh position={[0, boxHeight + 0.03, 0.14]}>
        <boxGeometry args={[0.16, 0.015, 0.005]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-0.08 + (fillRatio * 0.08), boxHeight + 0.03, 0.145]}>
        <boxGeometry args={[Math.max(0.01, fillRatio * 0.16), 0.015, 0.005]} />
        <meshStandardMaterial
          color={fillRatio < 0.2 ? '#ef4444' : fillRatio < 0.5 ? '#f59e0b' : '#22c55e'}
        />
      </mesh>

      {/* Product name label */}
      <Text
        position={[0, boxHeight + 0.08, 0]}
        fontSize={0.06}
        color={isSelected ? '#60a5fa' : '#cbd5e1'}
        anchorX="center"
        anchorY="middle"
        maxWidth={0.5}
      >
        {product.name.length > 12 ? product.name.substring(0, 12) + '..' : product.name}
      </Text>

      {/* Quantity label */}
      <Text
        position={[0, boxHeight + 0.14, 0]}
        fontSize={0.05}
        color={
          product.status === 'critical' ? '#ef4444' :
          product.status === 'low' ? '#f59e0b' :
          product.status === 'overstock' ? '#a855f7' :
          '#22c55e'
        }
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {product.quantity} {product.unit}
      </Text>

      {/* Status dot */}
      {(product.status === 'critical' || product.status === 'out_of_stock') && (
        <mesh position={[0.12, boxHeight + 0.03, 0]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
        </mesh>
      )}

      {/* Selection ring */}
      {isSelected && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.18, 0.22, 32]} />
          <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={0.5} transparent opacity={0.6} />
        </mesh>
      )}

      {/* Hover glow */}
      {(hovered || isSelected) && (
        <pointLight position={[0, boxHeight + 0.1, 0]} intensity={0.3} color={color} distance={1} />
      )}

      {/* Drag handle in placement mode */}
      {placementMode && (
        <Html position={[0, boxHeight + 0.3, 0]} center>
          <div className="bg-primary-500/80 rounded-full p-1 cursor-grab active:cursor-grabbing">
            <Move size={10} className="text-white" />
          </div>
        </Html>
      )}

      {/* Hover tooltip with detailed info */}
      {hovered && !isSelected && (
        <Html position={[0, boxHeight + 0.35, 0]} center>
          <div className="bg-dark-800/95 border border-dark-600 rounded-xl px-3 py-2 text-xs whitespace-nowrap shadow-2xl backdrop-blur-sm min-w-[180px]">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="w-3 h-3 rounded" style={{ background: color }} />
              <p className="font-bold text-dark-100">{product.name}</p>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px]">
              <span className="text-dark-400">SKU:</span>
              <span className="text-dark-200 font-mono">{product.sku}</span>
              <span className="text-dark-400">Stock:</span>
              <span className={`font-bold ${
                product.status === 'critical' ? 'text-red-400' :
                product.status === 'low' ? 'text-amber-400' :
                product.status === 'overstock' ? 'text-purple-400' :
                'text-emerald-400'
              }`}>{product.quantity} / {product.maxCapacity} {product.unit}</span>
              <span className="text-dark-400">Prix:</span>
              <span className="text-dark-200">{product.price.toFixed(2)} €</span>
              <span className="text-dark-400">Emplacement:</span>
              <span className="text-dark-200">{product.shelfLocation}</span>
            </div>
            <div className="w-full bg-dark-700 rounded-full h-1.5 mt-2">
              <div
                className={`h-1.5 rounded-full ${
                  fillRatio < 0.2 ? 'bg-red-500' : fillRatio < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${fillRatio * 100}%` }}
              />
            </div>
            <p className="text-primary-400 text-[9px] mt-1.5 text-center">Cliquer pour détails complets</p>
          </div>
        </Html>
      )}
    </group>
  );
};

/* ==================== STORAGE TYPE CONFIGS ==================== */
const storageTypeConfig: Record<string, { color: string; accent: string; icon: string; labelFr: string }> = {
  shelf: { color: '#475569', accent: '#64748b', icon: '📦', labelFr: 'Étagère' },
  fridge: { color: '#0891b2', accent: '#22d3ee', icon: '🧊', labelFr: 'Réfrigérateur' },
  freezer: { color: '#6366f1', accent: '#818cf8', icon: '❄️', labelFr: 'Congélateur' },
  pallet: { color: '#92400e', accent: '#d97706', icon: '🪵', labelFr: 'Palette' },
  rack: { color: '#374151', accent: '#9ca3af', icon: '🏗️', labelFr: 'Rack Lourd' },
};

/* ==================== ENHANCED SHELF ==================== */
interface ShelfProps {
  shelf: Shelf;
  products: Product[];
  selected: boolean;
  hasActiveEvent: boolean;
  selectedProductId: string | null;
  placementMode: boolean;
  onClick: () => void;
  onProductClick: (productId: string) => void;
  onDropProduct?: (productId: string) => void;
  onContextMenu?: (e: any) => void;
}

const ShelfUnit: React.FC<ShelfProps> = ({
  shelf, products, selected, hasActiveEvent, selectedProductId, placementMode,
  onClick, onProductClick, onDropProduct, onContextMenu
}) => {
  const [hovered, setHovered] = useState(false);
  const sType = shelf.storageType || 'shelf';
  const cfg = storageTypeConfig[sType] || storageTypeConfig.shelf;

  const fillLevel = useMemo(() => {
    if (products.length === 0) return 0;
    const totalQuantity = products.reduce((sum, p) => sum + (p.quantity / p.maxCapacity), 0);
    return Math.min(1, totalQuantity / products.length);
  }, [products]);

  const fillColor = useMemo(() => {
    if (fillLevel < 0.2) return '#ef4444';
    if (fillLevel < 0.5) return '#f59e0b';
    return '#22c55e';
  }, [fillLevel]);

  const position: [number, number, number] = [shelf.position.x, shelf.position.y, shelf.position.z];

  // Products layout helper
  const renderProducts = (baseY: number, levels: number[]) => (
    products.map((product, pIdx) => {
      const level = Math.floor(pIdx / 3);
      const slot = pIdx % 3;
      const shelfY = levels[Math.min(levels.length - 1, level)];
      const xOffset = -0.3 + slot * 0.3;
      return (
        <Product3D
          key={product.id}
          product={product}
          position={[xOffset, shelfY, 0]}
          onClick={() => onProductClick(product.id)}
          isSelected={selectedProductId === product.id}
          placementMode={placementMode}
        />
      );
    })
  );

  return (
    <group
      position={position}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onContextMenu={(e) => { e.stopPropagation(); if (onContextMenu) onContextMenu(e); }}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* ===== SHELF (classic wire rack) ===== */}
      {sType === 'shelf' && (
        <group>
          {[-0.5, 0.5].map((x, i) =>
            [-0.4, 0.4].map((z, j) => (
              <mesh key={`up-${i}-${j}`} position={[x, 1, z]} castShadow>
                <boxGeometry args={[0.05, 2, 0.05]} />
                <meshStandardMaterial color={selected ? '#3b82f6' : cfg.color} metalness={0.6} roughness={0.3} />
              </mesh>
            ))
          )}
          {[0.3, 1.0, 1.7].map((y, i) => (
            <mesh key={`shelf-${i}`} position={[0, y, 0]} castShadow>
              <boxGeometry args={[1.1, 0.04, 0.9]} />
              <meshStandardMaterial color={selected ? '#60a5fa' : cfg.accent} metalness={0.4} roughness={0.5} />
            </mesh>
          ))}
          {renderProducts(0, [0.34, 1.04, 1.74])}
        </group>
      )}

      {/* ===== FRIDGE (tall insulated cabinet with transparent door) ===== */}
      {sType === 'fridge' && (
        <group>
          {/* Body – back, left, right panels */}
          <mesh position={[0, 1.0, -0.4]} castShadow>
            <boxGeometry args={[1.1, 2.0, 0.1]} />
            <meshStandardMaterial color={selected ? '#0ea5e9' : '#e2e8f0'} metalness={0.3} roughness={0.4} />
          </mesh>
          <mesh position={[-0.5, 1.0, 0]} castShadow>
            <boxGeometry args={[0.1, 2.0, 0.9]} />
            <meshStandardMaterial color={selected ? '#0ea5e9' : '#e2e8f0'} metalness={0.3} roughness={0.4} />
          </mesh>
          <mesh position={[0.5, 1.0, 0]} castShadow>
            <boxGeometry args={[0.1, 2.0, 0.9]} />
            <meshStandardMaterial color={selected ? '#0ea5e9' : '#e2e8f0'} metalness={0.3} roughness={0.4} />
          </mesh>
          {/* Top */}
          <mesh position={[0, 2.0, 0]} castShadow>
            <boxGeometry args={[1.1, 0.05, 0.9]} />
            <meshStandardMaterial color={selected ? '#0ea5e9' : '#e2e8f0'} metalness={0.3} roughness={0.4} />
          </mesh>
          {/* Bottom */}
          <mesh position={[0, 0.0, 0]}>
            <boxGeometry args={[1.1, 0.05, 0.9]} />
            <meshStandardMaterial color={selected ? '#0ea5e9' : '#e2e8f0'} metalness={0.3} roughness={0.4} />
          </mesh>
          {/* Glass door – transparent so contents are fully visible */}
          <mesh position={[0, 1.0, 0.46]} castShadow>
            <boxGeometry args={[1.0, 1.9, 0.03]} />
            <meshPhysicalMaterial
              color={selected ? '#a5f3fc' : '#e0f2fe'}
              metalness={0.1}
              roughness={0.05}
              transparent
              opacity={0.25}
              transmission={0.6}
              thickness={0.5}
            />
          </mesh>
          {/* Door frame edges */}
          <mesh position={[0, 1.0, 0.47]}>
            <boxGeometry args={[1.02, 1.92, 0.005]} />
            <meshStandardMaterial color={selected ? '#38bdf8' : '#94a3b8'} wireframe />
          </mesh>
          {/* Handle */}
          <mesh position={[0.4, 1.0, 0.5]} castShadow>
            <boxGeometry args={[0.04, 0.4, 0.04]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Ventilation grill */}
          <mesh position={[0, 0.1, 0.46]}>
            <boxGeometry args={[0.8, 0.12, 0.01]} />
            <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.5} />
          </mesh>
          {/* Cold indicator light */}
          <mesh position={[-0.4, 1.85, 0.46]}>
            <sphereGeometry args={[0.04, 16, 16]} />
            <meshStandardMaterial color={cfg.accent} emissive={cfg.accent} emissiveIntensity={0.8} />
          </mesh>
          {/* Temperature display */}
          <Billboard position={[0, 1.75, 0.52]}>
            <Text fontSize={0.08} color="#22d3ee" anchorX="center" anchorY="middle" font={undefined}>
              +2°C
            </Text>
          </Billboard>
          {/* Interior shelves (clearly visible through glass) */}
          {[0.4, 0.9, 1.4].map((y, i) => (
            <mesh key={`fshelf-${i}`} position={[0, y, 0]}>
              <boxGeometry args={[0.95, 0.03, 0.75]} />
              <meshStandardMaterial color="#94a3b8" transparent opacity={0.7} />
            </mesh>
          ))}
          {/* Interior cold glow */}
          <pointLight position={[0, 1.0, 0]} intensity={0.15} color="#22d3ee" distance={1.5} />
          {renderProducts(0, [0.44, 0.94, 1.44])}
        </group>
      )}

      {/* ===== FREEZER (squat insulated box with transparent lid) ===== */}
      {sType === 'freezer' && (
        <group>
          {/* Body – back, left, right, front lower walls */}
          <mesh position={[0, 0.35, -0.45]} castShadow>
            <boxGeometry args={[1.3, 0.7, 0.1]} />
            <meshStandardMaterial color={selected ? '#818cf8' : '#e0e7ff'} metalness={0.2} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.35, 0.45]} castShadow>
            <boxGeometry args={[1.3, 0.7, 0.1]} />
            <meshStandardMaterial color={selected ? '#818cf8' : '#e0e7ff'} metalness={0.2} roughness={0.5} />
          </mesh>
          <mesh position={[-0.6, 0.35, 0]} castShadow>
            <boxGeometry args={[0.1, 0.7, 1.0]} />
            <meshStandardMaterial color={selected ? '#818cf8' : '#e0e7ff'} metalness={0.2} roughness={0.5} />
          </mesh>
          <mesh position={[0.6, 0.35, 0]} castShadow>
            <boxGeometry args={[0.1, 0.7, 1.0]} />
            <meshStandardMaterial color={selected ? '#818cf8' : '#e0e7ff'} metalness={0.2} roughness={0.5} />
          </mesh>
          {/* Bottom */}
          <mesh position={[0, 0.0, 0]}>
            <boxGeometry args={[1.3, 0.05, 1.0]} />
            <meshStandardMaterial color={selected ? '#818cf8' : '#e0e7ff'} metalness={0.2} roughness={0.5} />
          </mesh>
          {/* Glass top lid – transparent to see contents */}
          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[1.25, 0.04, 0.95]} />
            <meshPhysicalMaterial
              color={selected ? '#c7d2fe' : '#e0e7ff'}
              metalness={0.1}
              roughness={0.05}
              transparent
              opacity={0.22}
              transmission={0.6}
              thickness={0.3}
            />
          </mesh>
          {/* Lid frame */}
          <mesh position={[0, 0.75, 0]}>
            <boxGeometry args={[1.3, 0.02, 1.0]} />
            <meshStandardMaterial color={selected ? '#6366f1' : '#c7d2fe'} metalness={0.4} roughness={0.3} />
          </mesh>
          {/* Lid handle */}
          <mesh position={[0, 0.78, 0.4]}>
            <boxGeometry args={[0.3, 0.04, 0.04]} />
            <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* Frost effect ring */}
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.75, 0.85, 32]} />
            <meshStandardMaterial color={cfg.accent} emissive={cfg.accent} emissiveIntensity={0.3} transparent opacity={0.3} />
          </mesh>
          {/* Temperature display */}
          <Billboard position={[0, 0.9, 0.52]}>
            <Text fontSize={0.08} color="#818cf8" anchorX="center" anchorY="middle" font={undefined}>
              -18°C
            </Text>
          </Billboard>
          {/* Interior cold glow */}
          <pointLight position={[0, 0.4, 0]} intensity={0.12} color="#818cf8" distance={1.2} />
          {/* Interior shelves */}
          {[0.25, 0.5].map((y, i) => (
            <mesh key={`fzshelf-${i}`} position={[0, y, 0]}>
              <boxGeometry args={[1.1, 0.03, 0.85]} />
              <meshStandardMaterial color="#a5b4fc" transparent opacity={0.6} />
            </mesh>
          ))}
          {renderProducts(0, [0.29, 0.54])}
        </group>
      )}

      {/* ===== PALLET (low wooden platform) ===== */}
      {sType === 'pallet' && (
        <group>
          {/* Base planks */}
          {[-0.35, 0, 0.35].map((z, i) => (
            <mesh key={`plank-${i}`} position={[0, 0.05, z]} castShadow>
              <boxGeometry args={[1.2, 0.06, 0.25]} />
              <meshStandardMaterial color={selected ? '#d97706' : '#92400e'} roughness={0.9} />
            </mesh>
          ))}
          {/* Cross beams */}
          {[-0.4, 0, 0.4].map((x, i) => (
            <mesh key={`beam-${i}`} position={[x, 0.12, 0]} castShadow>
              <boxGeometry args={[0.12, 0.08, 0.9]} />
              <meshStandardMaterial color={selected ? '#f59e0b' : '#78350f'} roughness={0.8} />
            </mesh>
          ))}
          {/* Top deck planks */}
          {[-0.35, 0, 0.35].map((z, i) => (
            <mesh key={`top-${i}`} position={[0, 0.2, z]} castShadow>
              <boxGeometry args={[1.2, 0.04, 0.25]} />
              <meshStandardMaterial color={selected ? '#fbbf24' : '#a16207'} roughness={0.85} />
            </mesh>
          ))}
          {/* Corner stakes */}
          {[[-0.55, -0.45], [-0.55, 0.45], [0.55, -0.45], [0.55, 0.45]].map(([x, z], i) => (
            <mesh key={`stake-${i}`} position={[x, 0.5, z]} castShadow>
              <boxGeometry args={[0.04, 0.8, 0.04]} />
              <meshStandardMaterial color="#78350f" roughness={0.7} />
            </mesh>
          ))}
          {renderProducts(0, [0.26])}
        </group>
      )}

      {/* ===== RACK (heavy-duty industrial) ===== */}
      {sType === 'rack' && (
        <group>
          {/* Thick uprights */}
          {[-0.6, 0.6].map((x, i) =>
            [-0.45, 0.45].map((z, j) => (
              <mesh key={`rup-${i}-${j}`} position={[x, 1.25, z]} castShadow>
                <boxGeometry args={[0.08, 2.5, 0.08]} />
                <meshStandardMaterial color={selected ? '#3b82f6' : '#374151'} metalness={0.8} roughness={0.2} />
              </mesh>
            ))
          )}
          {/* Cross braces (X pattern on sides) */}
          {[-0.6, 0.6].map((x, i) => (
            <group key={`brace-${i}`}>
              <mesh position={[x, 1.25, 0]} rotation={[0.6, 0, 0]} castShadow>
                <boxGeometry args={[0.03, 0.04, 1.8]} />
                <meshStandardMaterial color={selected ? '#60a5fa' : '#6b7280'} metalness={0.7} roughness={0.3} />
              </mesh>
              <mesh position={[x, 1.25, 0]} rotation={[-0.6, 0, 0]} castShadow>
                <boxGeometry args={[0.03, 0.04, 1.8]} />
                <meshStandardMaterial color={selected ? '#60a5fa' : '#6b7280'} metalness={0.7} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {/* Heavy duty beams (4 levels) */}
          {[0.3, 0.9, 1.5, 2.1].map((y, i) => (
            <mesh key={`rshelf-${i}`} position={[0, y, 0]} castShadow>
              <boxGeometry args={[1.3, 0.06, 1.0]} />
              <meshStandardMaterial color={selected ? '#60a5fa' : '#9ca3af'} metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
          {/* Orange safety marking on front */}
          <mesh position={[0, 0.04, 0.5]}>
            <boxGeometry args={[1.2, 0.06, 0.01]} />
            <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.3} />
          </mesh>
          {renderProducts(0, [0.36, 0.96, 1.56, 2.16])}
        </group>
      )}

      {/* ===== COMMON OVERLAYS FOR ALL TYPES ===== */}

      {/* Label */}
      {(() => {
        const labelY = sType === 'pallet' ? 1.2 : sType === 'freezer' ? 1.55 : sType === 'rack' ? 2.75 : 2.35;
        const badgeY = labelY - 0.2;
        const fillY = badgeY - 0.1;
        return (
          <>
            <Text position={[0, labelY, 0]} fontSize={0.22} color={selected ? '#60a5fa' : '#94a3b8'} anchorX="center" anchorY="middle" fontWeight="bold">
              {cfg.icon} {shelf.label}
            </Text>
            <Text position={[0, badgeY, 0]} fontSize={0.1} color="#64748b" anchorX="center" anchorY="middle">
              {cfg.labelFr} • {shelf.zone.replace('_', ' ').toUpperCase()}
            </Text>
            <mesh position={[0, fillY, 0]}>
              <boxGeometry args={[0.7, 0.04, 0.02]} />
              <meshStandardMaterial color="#1e293b" />
            </mesh>
            <mesh position={[-0.35 + (fillLevel * 0.35), fillY, 0.015]}>
              <boxGeometry args={[Math.max(0.01, fillLevel * 0.7), 0.04, 0.02]} />
              <meshStandardMaterial color={fillColor} emissive={fillColor} emissiveIntensity={0.3} />
            </mesh>
          </>
        );
      })()}

      {/* Active event glow */}
      {hasActiveEvent && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.8, 0.95, 32]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} transparent opacity={0.5} />
        </mesh>
      )}

      {/* Selection glow */}
      {(selected || hovered) && (
        <mesh position={[0, 1, 0]}>
          <boxGeometry args={[1.5, 2.5, 1.2]} />
          <meshStandardMaterial color={selected ? '#3b82f6' : cfg.accent} transparent opacity={0.06} wireframe />
        </mesh>
      )}

      {/* Placement mode target */}
      {placementMode && (
        <group>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.6, 0.7, 32]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.6} transparent opacity={0.4} />
          </mesh>
          <Html position={[0, 2.6, 0]} center>
            <button
              onClick={(e) => { e.stopPropagation(); onDropProduct?.(shelf.id); }}
              className="bg-emerald-500/80 hover:bg-emerald-500 text-white text-[10px] px-2 py-1 rounded-lg shadow-lg flex items-center gap-1 transition-colors"
            >
              <Target size={10} /> Placer ici
            </button>
          </Html>
        </group>
      )}

      {/* Hover info */}
      {hovered && !selected && (
        <Html position={[0, (sType === 'rack' ? 3.1 : sType === 'pallet' ? 1.5 : 2.9), 0]} center>
          <div className="bg-dark-800/95 border border-dark-600 rounded-xl px-3 py-2 text-xs whitespace-nowrap shadow-2xl backdrop-blur-sm">
            <p className="font-bold text-dark-100 mb-1">{cfg.icon} {cfg.labelFr} {shelf.label}</p>
            <div className="flex items-center gap-3 text-[10px]">
              <span className="text-dark-400">Remplissage: <span className={`font-bold ${fillLevel < 0.3 ? 'text-red-400' : fillLevel < 0.6 ? 'text-amber-400' : 'text-emerald-400'}`}>{Math.round(fillLevel * 100)}%</span></span>
              <span className="text-dark-400">Produits: <span className="text-dark-200">{products.length}</span></span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};



/* ==================== FLOATING INDICATOR ==================== */
const FloatingIndicator: React.FC<{ position: [number, number, number]; value: number }> = ({ position, value }) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (groupRef.current) groupRef.current.position.y += delta * 0.8;
  });
  return (
    <group ref={groupRef} position={position}>
      <Text fontSize={0.25} color={value > 0 ? '#22c55e' : '#ef4444'} anchorX="center" anchorY="middle" outlineWidth={0.01} outlineColor="#000000">
        {value > 0 ? '+' : ''}{value}
      </Text>
    </group>
  );
};

/* ==================== TRUCK ==================== */
const TruckModel: React.FC<{ position: [number, number, number]; label: string; color: string }> = ({ position, label, color }) => (
  <group position={position}>
    <mesh position={[0, 0.5, 0]} castShadow>
      <boxGeometry args={[1.5, 0.8, 1]} />
      <meshStandardMaterial color={color} metalness={0.3} roughness={0.6} />
    </mesh>
    <mesh position={[0.9, 0.6, 0]} castShadow>
      <boxGeometry args={[0.5, 0.6, 0.9]} />
      <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
    </mesh>
    <Text position={[0, 1.2, 0]} fontSize={0.15} color="#94a3b8" anchorX="center" anchorY="middle">
      {label}
    </Text>
  </group>
);

/* ==================== SUPPLIER BUILDING 3D ==================== */
const supplierColors: Record<string, string> = {
  s1: '#22c55e',
  s2: '#06b6d4',
  s3: '#f97316',
  s4: '#8b5cf6',
};

const SupplierBuilding3D: React.FC<{
  supplier: Supplier;
  position: [number, number, number];
  selected: boolean;
  orderCount: number;
  onClick: () => void;
}> = ({ supplier, position, selected, orderCount, onClick }) => {
  const groupRef = useRef<THREE.Group>(null);
  const baseColor = supplierColors[supplier.id] || '#64748b';
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (groupRef.current) {
      const targetScale = hovered || selected ? 1.06 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 5);
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Selection ring */}
      {selected && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2.1, 2.4, 32]} />
          <meshBasicMaterial color={baseColor} transparent opacity={0.5} />
        </mesh>
      )}

      {/* Building base / platform */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[3.2, 0.1, 2.8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Main warehouse building */}
      <mesh
        position={[0, 0.9, 0]}
        castShadow
        receiveShadow
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'default'; }}
      >
        <boxGeometry args={[2.8, 1.6, 2.2]} />
        <meshStandardMaterial
          color={selected ? baseColor : hovered ? '#334155' : '#1e293b'}
          metalness={0.4}
          roughness={0.5}
          emissive={selected ? baseColor : hovered ? baseColor : '#000000'}
          emissiveIntensity={selected ? 0.3 : hovered ? 0.15 : 0}
        />
      </mesh>

      {/* Roof */}
      <mesh position={[0, 1.85, 0]} castShadow>
        <boxGeometry args={[3.0, 0.15, 2.4]} />
        <meshStandardMaterial color={baseColor} metalness={0.6} roughness={0.3} />
      </mesh>

      {/* Front door */}
      <mesh position={[0, 0.5, 1.11]}>
        <boxGeometry args={[0.7, 0.9, 0.02]} />
        <meshStandardMaterial color={baseColor} metalness={0.5} roughness={0.4} transparent opacity={0.7} />
      </mesh>

      {/* Windows */}
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 1.2, 1.11]}>
          <boxGeometry args={[0.4, 0.35, 0.02]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.7} roughness={0.2} transparent opacity={0.5} />
        </mesh>
      ))}

      {/* Loading dock (front ramp) */}
      <mesh position={[0, 0.15, 1.55]} rotation={[0.2, 0, 0]}>
        <boxGeometry args={[1.0, 0.08, 0.5]} />
        <meshStandardMaterial color="#475569" metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Category color stripe on side */}
      <mesh position={[-1.41, 0.9, 0]}>
        <boxGeometry args={[0.02, 1.6, 2.2]} />
        <meshStandardMaterial color={baseColor} metalness={0.5} roughness={0.3} emissive={baseColor} emissiveIntensity={0.2} />
      </mesh>

      {/* Company name label */}
      <Billboard position={[0, 2.3, 0]}>
        <Text fontSize={0.22} color={baseColor} anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#000000" font={undefined}>
          {supplier.name}
        </Text>
      </Billboard>

      {/* Rating stars */}
      <Billboard position={[0, 2.0, 0]}>
        <Text fontSize={0.15} color="#fbbf24" anchorX="center" anchorY="middle" font={undefined}>
          {'★'.repeat(Math.round(supplier.rating))}{'☆'.repeat(5 - Math.round(supplier.rating))}
        </Text>
      </Billboard>

      {/* Active orders badge */}
      {orderCount > 0 && (
        <Billboard position={[1.3, 2.0, 0]}>
          <group>
            <mesh>
              <circleGeometry args={[0.18, 16]} />
              <meshBasicMaterial color="#ef4444" />
            </mesh>
            <Text fontSize={0.14} color="#ffffff" anchorX="center" anchorY="middle" font={undefined}>
              {orderCount}
            </Text>
          </group>
        </Billboard>
      )}

      {/* Status light */}
      <mesh position={[1.2, 1.85, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial
          color={supplier.status === 'active' ? '#22c55e' : supplier.status === 'suspended' ? '#ef4444' : '#64748b'}
          emissive={supplier.status === 'active' ? '#22c55e' : '#ef4444'}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Reliability indicator bar on the base */}
      <mesh position={[-1.4 + (supplier.reliability / 100) * 1.4, 0.12, 1.45]}>
        <boxGeometry args={[(supplier.reliability / 100) * 2.8, 0.04, 0.08]} />
        <meshStandardMaterial
          color={supplier.reliability > 90 ? '#22c55e' : supplier.reliability > 80 ? '#f59e0b' : '#ef4444'}
          emissive={supplier.reliability > 90 ? '#22c55e' : supplier.reliability > 80 ? '#f59e0b' : '#ef4444'}
          emissiveIntensity={0.3}
        />
      </mesh>
    </group>
  );
};

/* ==================== SUPPLIER DETAIL 3D (Html overlay near building) ==================== */
const SupplierDetail3D: React.FC<{
  supplier: Supplier;
  orders: SupplyOrder[];
  invoices: import('../../types').Invoice[];
  position: [number, number, number];
  onClose: () => void;
  onApprove: (orderId: string) => void;
  onPayInvoice: (invoiceId: string) => void;
}> = ({ supplier, orders, invoices, position, onClose, onApprove, onPayInvoice }) => {
  const baseColor = supplierColors[supplier.id] || '#64748b';
  const [tab, setTab] = useState<'info' | 'orders' | 'invoices'>('info');

  return (
    <group position={[position[0], position[1] + 3.2, position[2]]}>
      <Html center distanceFactor={8} style={{ pointerEvents: 'auto' }}>
        <div
          className="w-[400px] max-h-[560px] overflow-y-auto rounded-2xl border shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, rgba(15,23,42,0.97), rgba(30,41,59,0.97))',
            borderColor: baseColor + '60',
            backdropFilter: 'blur(16px)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: `1px solid ${baseColor}30` }}>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: baseColor, boxShadow: `0 0 8px ${baseColor}` }} />
              <h3 className="text-sm font-bold text-white">{supplier.name}</h3>
              <span className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${
                supplier.status === 'active' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-red-500/20 text-red-400 border border-red-500/30'
              }`}>{supplier.status}</span>
            </div>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
            {([
              { key: 'info' as const, label: 'Détails', icon: '📋' },
              { key: 'orders' as const, label: `Commandes (${orders.length})`, icon: '📦' },
              { key: 'invoices' as const, label: `Archive Factures (${invoices.length})`, icon: '🧾' },
            ]).map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className="flex-1 py-2 text-[10px] font-semibold transition-colors flex items-center justify-center gap-1"
                style={{
                  color: tab === t.key ? baseColor : '#6b7280',
                  borderBottom: tab === t.key ? `2px solid ${baseColor}` : '2px solid transparent',
                  background: tab === t.key ? `${baseColor}08` : 'transparent',
                }}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* === TAB: Info === */}
          {tab === 'info' && (
            <>
              {/* Contact Info */}
              <div className="px-4 py-3 grid grid-cols-2 gap-2 text-[11px]" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div>
                  <p className="text-gray-500 text-[9px] font-semibold mb-0.5">CONTACT</p>
                  <p className="text-gray-200">{supplier.contact}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-[9px] font-semibold mb-0.5">TÉLÉPHONE</p>
                  <p className="text-gray-200">{supplier.phone}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-[9px] font-semibold mb-0.5">EMAIL</p>
                  <p className="text-blue-400">{supplier.email}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-[9px] font-semibold mb-0.5">ADRESSE</p>
                  <p className="text-gray-200">{supplier.address}</p>
                </div>
              </div>

              {/* Stats Row */}
              <div className="px-4 py-2.5 flex items-center gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex-1 text-center">
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="#fbbf24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                    <span className="text-sm font-bold text-amber-400">{supplier.rating}</span>
                  </div>
                  <p className="text-[9px] text-gray-500">Note</p>
                </div>
                <div className="w-px h-8 bg-gray-700" />
                <div className="flex-1 text-center">
                  <p className="text-sm font-bold" style={{ color: supplier.reliability > 90 ? '#22c55e' : supplier.reliability > 80 ? '#f59e0b' : '#ef4444' }}>
                    {supplier.reliability}%
                  </p>
                  <p className="text-[9px] text-gray-500">Fiabilité</p>
                </div>
                <div className="w-px h-8 bg-gray-700" />
                <div className="flex-1 text-center">
                  <p className="text-sm font-bold text-sky-400">{supplier.leadTimeDays}j</p>
                  <p className="text-[9px] text-gray-500">Délai</p>
                </div>
                <div className="w-px h-8 bg-gray-700" />
                <div className="flex-1 text-center">
                  <p className="text-sm font-bold text-gray-200">{supplier.totalOrders}</p>
                  <p className="text-[9px] text-gray-500">Commandes</p>
                </div>
              </div>

              {/* Categories */}
              <div className="px-4 py-2.5">
                <p className="text-[9px] text-gray-500 font-semibold mb-1">CATÉGORIES</p>
                <div className="flex flex-wrap gap-1">
                  {supplier.categories.map((cat) => (
                    <span
                      key={cat}
                      className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                      style={{
                        background: (categoryColors[cat] || '#64748b') + '20',
                        color: categoryColors[cat] || '#94a3b8',
                        border: `1px solid ${(categoryColors[cat] || '#64748b')}30`,
                      }}
                    >
                      {categoryLabels[cat] || cat}
                    </span>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="px-4 py-2.5 grid grid-cols-2 gap-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="rounded-lg p-2 text-center" style={{ background: `${baseColor}10` }}>
                  <p className="text-sm font-bold" style={{ color: baseColor }}>{invoices.filter((i) => i.status === 'paid').length}</p>
                  <p className="text-[9px] text-gray-500">Factures payées</p>
                </div>
                <div className="rounded-lg p-2 text-center" style={{ background: 'rgba(245,158,11,0.1)' }}>
                  <p className="text-sm font-bold text-amber-400">{invoices.filter((i) => i.status === 'pending').length}</p>
                  <p className="text-[9px] text-gray-500">En attente</p>
                </div>
              </div>
            </>
          )}

          {/* === TAB: Orders === */}
          {tab === 'orders' && (
            <div className="px-4 py-2.5">
              {orders.length === 0 ? (
                <p className="text-[10px] text-gray-600 italic py-4 text-center">Aucune commande en cours</p>
              ) : (
                <div className="space-y-2">
                  {orders.map((order) => {
                    const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
                      pending_approval: { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b', label: 'En attente' },
                      approved: { bg: 'rgba(59,130,246,0.15)', text: '#3b82f6', label: 'Approuvée' },
                      ordered: { bg: 'rgba(139,92,246,0.15)', text: '#8b5cf6', label: 'Commandée' },
                      in_transit: { bg: 'rgba(6,182,212,0.15)', text: '#06b6d4', label: 'En transit' },
                      received: { bg: 'rgba(34,197,94,0.15)', text: '#22c55e', label: 'Reçue' },
                      cancelled: { bg: 'rgba(239,68,68,0.15)', text: '#ef4444', label: 'Annulée' },
                    };
                    const sc = statusConfig[order.status] || statusConfig.ordered;
                    return (
                      <div key={order.id} className="rounded-xl p-2.5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] font-mono text-gray-400">{order.id}</span>
                          <span className="text-[9px] px-2 py-0.5 rounded-full font-medium" style={{ background: sc.bg, color: sc.text }}>
                            {sc.label}
                          </span>
                        </div>
                        {order.items.map((item) => (
                          <div key={item.productId} className="flex items-center justify-between text-[10px] mb-0.5">
                            <span className="text-gray-300">{item.productName}</span>
                            <span className="text-gray-400">{item.quantity} × {item.unitPrice.toFixed(2)}€</span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between mt-1.5 pt-1.5" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <div className="text-[9px] text-gray-500">
                            {order.triggeredBy === 'ai' ? '🤖 IA' : '👤 Manuel'} · {new Date(order.createdAt).toLocaleDateString('fr-FR')}
                          </div>
                          <span className="text-[11px] font-bold" style={{ color: baseColor }}>{order.totalAmount.toFixed(2)} €</span>
                        </div>
                        {order.status === 'pending_approval' && (
                          <button
                            onClick={() => onApprove(order.id)}
                            className="mt-2 w-full text-[10px] py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition-colors"
                            style={{ background: `${baseColor}20`, color: baseColor, border: `1px solid ${baseColor}40` }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = `${baseColor}35`)}
                            onMouseLeave={(e) => (e.currentTarget.style.background = `${baseColor}20`)}
                          >
                            ✓ Approuver la commande
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* === TAB: Invoice Archive === */}
          {tab === 'invoices' && (
            <div className="px-4 py-2.5">
              {invoices.length === 0 ? (
                <p className="text-[10px] text-gray-600 italic py-4 text-center">Aucune facture archivée</p>
              ) : (
                <div className="space-y-2">
                  {/* Summary bar */}
                  <div className="flex items-center justify-between rounded-lg p-2 mb-1" style={{ background: `${baseColor}08`, border: `1px solid ${baseColor}15` }}>
                    <div className="text-[10px]">
                      <span className="text-gray-400">Total archivé: </span>
                      <span className="font-bold" style={{ color: baseColor }}>{invoices.reduce((s, i) => s + i.totalAmount, 0).toFixed(2)} €</span>
                    </div>
                    <div className="flex gap-2 text-[9px]">
                      <span className="text-emerald-400">✓ {invoices.filter((i) => i.status === 'paid').length} payé(es)</span>
                      <span className="text-amber-400">◷ {invoices.filter((i) => i.status === 'pending').length} en attente</span>
                    </div>
                  </div>

                  {invoices.map((inv) => {
                    const invStatusConfig: Record<string, { bg: string; text: string; label: string }> = {
                      paid: { bg: 'rgba(34,197,94,0.15)', text: '#22c55e', label: '✓ Payée' },
                      pending: { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b', label: '◷ En attente' },
                      overdue: { bg: 'rgba(239,68,68,0.15)', text: '#ef4444', label: '⚠ En retard' },
                    };
                    const isc = invStatusConfig[inv.status] || invStatusConfig.pending;
                    return (
                      <div key={inv.id} className="rounded-xl p-2.5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono font-bold text-gray-300">{inv.invoiceNumber}</span>
                          </div>
                          <span className="text-[9px] px-2 py-0.5 rounded-full font-medium" style={{ background: isc.bg, color: isc.text }}>
                            {isc.label}
                          </span>
                        </div>
                        {inv.items.map((item) => (
                          <div key={item.productId} className="flex items-center justify-between text-[10px] mb-0.5">
                            <span className="text-gray-300">{item.productName}</span>
                            <span className="text-gray-400">{item.quantity} × {item.unitPrice.toFixed(2)}€</span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between mt-1.5 pt-1.5" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                          <div className="text-[9px] text-gray-500">
                            📅 {new Date(inv.issuedAt).toLocaleDateString('fr-FR')}
                            {inv.paidAt && <span className="text-emerald-500"> · Payé {new Date(inv.paidAt).toLocaleDateString('fr-FR')}</span>}
                          </div>
                          <span className="text-[11px] font-bold" style={{ color: baseColor }}>{inv.totalAmount.toFixed(2)} €</span>
                        </div>
                        {inv.status === 'pending' && (
                          <button
                            onClick={() => onPayInvoice(inv.id)}
                            className="mt-2 w-full text-[10px] py-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition-colors"
                            style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)' }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(34,197,94,0.25)')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(34,197,94,0.15)')}
                          >
                            💳 Marquer comme payée
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Footer – Total */}
          <div className="px-4 py-2.5 flex items-center justify-between" style={{ borderTop: `1px solid ${baseColor}20`, background: `${baseColor}08` }}>
            <span className="text-[10px] text-gray-400 font-semibold">TOTAL COMMANDES + FACTURES</span>
            <span className="text-sm font-bold" style={{ color: baseColor }}>
              {(orders.reduce((s, o) => s + o.totalAmount, 0) + invoices.reduce((s, i) => s + i.totalAmount, 0)).toFixed(2)} €
            </span>
          </div>
        </div>
      </Html>
    </group>
  );
};

/* ==================== ZONE LABELS ==================== */
const ZoneLabels: React.FC = () => (
  <group>
    <Text position={[-14, 0.1, -6]} fontSize={0.35} color="#22c55e" rotation={[-Math.PI / 2, 0, 0]}>RÉCEPTION</Text>
    <Text position={[14, 0.1, -6]} fontSize={0.35} color="#3b82f6" rotation={[-Math.PI / 2, 0, 0]}>EXPÉDITION</Text>
    <Text position={[-8, 0.1, -10.5]} fontSize={0.25} color="#f59e0b" rotation={[-Math.PI / 2, 0, 0]}>CHARGE</Text>
    <Text position={[2, 0.1, -6]} fontSize={0.3} color="#475569" rotation={[-Math.PI / 2, 0, 0]}>ZONE STOCKAGE</Text>
  </group>
);

/* ==================== WALLS ==================== */
const Walls: React.FC = () => (
  <group>
    <mesh position={[0, 2, -12]} receiveShadow>
      <boxGeometry args={[40, 4, 0.1]} />
      <meshStandardMaterial color="#0f172a" transparent opacity={0.4} />
    </mesh>
    <mesh position={[-18, 2, 0]} receiveShadow>
      <boxGeometry args={[0.1, 4, 25]} />
      <meshStandardMaterial color="#0f172a" transparent opacity={0.25} />
    </mesh>
    <mesh position={[18, 2, 0]} receiveShadow>
      <boxGeometry args={[0.1, 4, 25]} />
      <meshStandardMaterial color="#0f172a" transparent opacity={0.25} />
    </mesh>
  </group>
);

/* ==================== SIMULATION ENGINE ==================== */
const SimulationEngine: React.FC = () => {
  const {
    products, shelves, simulationRunning, simulationSpeed,
    updateProductQuantity, addStockMovement, addStockEvent3D, removeStockEvent3D,
  } = useStore();
  const addRealtimeLog = useStore((s) => s.addRealtimeLog);
  const lastTickRef = useRef(0);

  useFrame((state) => {
    if (!simulationRunning) return;
    const now = state.clock.elapsedTime;
    if (now - lastTickRef.current > (4 / simulationSpeed)) {
      lastTickRef.current = now;
      const availableProducts = products.filter((p) => p.quantity > 0);
      if (availableProducts.length === 0 && Math.random() > 0.3) return;
      const isRestock = Math.random() < 0.3;
      const product = isRestock
        ? products[Math.floor(Math.random() * products.length)]
        : availableProducts.length > 0
          ? availableProducts[Math.floor(Math.random() * availableProducts.length)]
          : products[0];
      const shelf = shelves.find((s) => s.products.includes(product.id));
      if (!shelf) return;
      const changeAmount = isRestock
        ? Math.floor(Math.random() * 30 + 10)
        : -Math.floor(Math.random() * 15 + 3);
      const newQuantity = Math.max(0, Math.min(product.maxCapacity, product.quantity + changeAmount));
      updateProductQuantity(product.id, newQuantity);
      addStockMovement({
        id: `sm-${Date.now()}`,
        productId: product.id,
        productName: product.name,
        type: isRestock ? 'in' : 'out',
        quantity: Math.abs(changeAmount),
        from: isRestock ? 'Fournisseur' : shelf.label,
        to: isRestock ? shelf.label : 'Commande',
        timestamp: new Date().toISOString(),
        performedBy: 'robot',
      });
      const eventId = `ev-${Date.now()}`;
      addStockEvent3D({
        id: eventId,
        type: isRestock ? 'restock' : 'consumption',
        productId: product.id,
        productName: product.name,
        shelfId: shelf.id,
        shelfLabel: shelf.label,
        quantity: changeAmount,
        timestamp: Date.now(),
        position: shelf.position,
        status: 'in_progress',
      });
      addRealtimeLog(
        `${isRestock ? '📥' : '📤'} ${product.name}: ${isRestock ? '+' : ''}${changeAmount} ${product.unit} (${shelf.label})`,
        isRestock ? 'restock' : 'consumption'
      );
      setTimeout(() => removeStockEvent3D(eventId), 3000);
    }
  });
  return null;
};

/* ==================== 3D DASHBOARD STATS (floating in scene) ==================== */
const DashboardHUD3D: React.FC = () => {
  const { products, orders, anomalies } = useStore();
  const totalStock = products.reduce((s, p) => s + p.quantity, 0);
  const critical = products.filter((p) => p.status === 'critical' || p.status === 'out_of_stock').length;
  const activeOrders = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length;
  const unresolvedAnomalies = anomalies.filter((a) => !a.resolved).length;

  return (
    <group position={[-16, 3.5, -8]}>
      <Billboard>
        <Text position={[0, 0.8, 0]} fontSize={0.3} color="#e2e8f0" anchorX="left" fontWeight="bold">
          ROBOTSTOCK
        </Text>
        <Text position={[0, 0.3, 0]} fontSize={0.15} color="#94a3b8" anchorX="left">
          {`Stock: ${totalStock} unités | ${critical} critiques`}
        </Text>
        <Text position={[0, 0, 0]} fontSize={0.15} color="#94a3b8" anchorX="left">
          {`Commandes: ${activeOrders} actives`}
        </Text>
        <Text position={[0, -0.3, 0]} fontSize={0.15} color={unresolvedAnomalies > 0 ? '#ef4444' : '#22c55e'} anchorX="left">
          {`Anomalies: ${unresolvedAnomalies} non résolues`}
        </Text>
      </Billboard>
    </group>
  );
};

/* ==================== MAIN SCENE COMPONENT ==================== */
const WarehouseScene3D: React.FC = () => {
  const {
    shelves, products, selectedShelf, selectedProduct,
    setSelectedShelf, setSelectedProduct,
    suppliers, supplyOrders, selectedSupplier, setSelectedSupplier, approveSupplyOrder,
    invoices, markInvoicePaid, addSupplier,
    warehouseAnimating, simulationRunning, stockEvents3D,
    placementMode, syncShelvesWithProducts, placeProduct,
    openContextMenu, closeContextMenu,
  } = useStore();

  useEffect(() => { syncShelvesWithProducts(); }, [syncShelvesWithProducts]);

  const getShelfProducts = useCallback(
    (shelf: Shelf) => products.filter((p) => shelf.products.includes(p.id)),
    [products]
  );

  const shelfHasEvent = useCallback(
    (shelfId: string) => stockEvents3D.some((e) => e.shelfId === shelfId && e.status !== 'completed'),
    [stockEvents3D]
  );

  const floatingIndicators = useMemo(
    () => stockEvents3D.filter((e) => e.status === 'in_progress').map((e) => ({
      id: e.id,
      position: [e.position.x, 2.5, e.position.z] as [number, number, number],
      value: e.quantity,
    })),
    [stockEvents3D]
  );

  const handleDropOnShelf = useCallback((shelfId: string) => {
    if (selectedProduct) {
      placeProduct({ productId: selectedProduct, shelfId, level: 0, slot: 0 });
    }
  }, [selectedProduct, placeProduct]);

  const handleFloorRightClick = useCallback((e: any) => {
    const nativeEvent = e.nativeEvent || e.sourceEvent || e;
    const point = e.point;
    openContextMenu({
      visible: true,
      x: (nativeEvent as any).clientX ?? (nativeEvent as any).pageX ?? 400,
      y: (nativeEvent as any).clientY ?? (nativeEvent as any).pageY ?? 400,
      target: 'floor',
      targetId: null,
      worldPosition: { x: Math.round(point.x * 2) / 2, y: 0, z: Math.round(point.z * 2) / 2 },
    });
  }, [openContextMenu]);

  const handleShelfRightClick = useCallback((shelfId: string, e: any) => {
    const nativeEvent = e.nativeEvent || e.sourceEvent || e;
    const point = e.point;
    openContextMenu({
      visible: true,
      x: (nativeEvent as any).clientX ?? (nativeEvent as any).pageX ?? 400,
      y: (nativeEvent as any).clientY ?? (nativeEvent as any).pageY ?? 400,
      target: 'shelf',
      targetId: shelfId,
      worldPosition: { x: point.x, y: point.y, z: point.z },
    });
  }, [openContextMenu]);

  // Supplier building positions along the left wall (reception zone)
  const supplierPositions = useMemo(() => {
    const positions: Record<string, [number, number, number]> = {};
    const presetPositions: [number, number, number][] = [
      [-15, 0, -7],
      [-15, 0, -3],
      [-15, 0, 1],
      [-15, 0, 5],
      [-15, 0, 9],
      [-11, 0, -7],
      [-11, 0, -3],
      [-11, 0, 1],
    ];
    suppliers.forEach((s, i) => {
      positions[s.id] = presetPositions[i] || [-15, 0, -7 + (i * 4)];
    });
    return positions;
  }, [suppliers]);

  const getSupplierOrders = useCallback(
    (supplierId: string) => supplyOrders.filter((o) => o.supplierId === supplierId),
    [supplyOrders]
  );

  return (
    <>
      <PerspectiveCamera makeDefault position={[14, 12, 14]} fov={50} />
      <OrbitControls
        enableDamping dampingFactor={0.05}
        enablePan={true}
        panSpeed={1.2}
        screenSpacePanning={true}
        minDistance={3} maxDistance={50}
        maxPolarAngle={Math.PI / 2.1}
        mouseButtons={{
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.PAN,
          RIGHT: THREE.MOUSE.PAN,
        }}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        }}
      />

      <ambientLight intensity={0.35} />
      <directionalLight position={[10, 15, 5]} intensity={0.8} castShadow shadow-mapSize={[2048, 2048]} />
      <pointLight position={[-10, 8, -5]} intensity={0.3} color="#3b82f6" />
      <pointLight position={[10, 8, 5]} intensity={0.3} color="#22c55e" />
      <pointLight position={[0, 6, 0]} intensity={0.15} color="#f59e0b" />

      <SimulationEngine />
      <Floor onRightClick={handleFloorRightClick} />
      <Walls />
      <ZoneLabels />
      <DashboardHUD3D />

      {shelves.map((shelf) => (
        <ShelfUnit
          key={shelf.id}
          shelf={shelf}
          products={getShelfProducts(shelf)}
          selected={selectedShelf === shelf.id}
          hasActiveEvent={shelfHasEvent(shelf.id)}
          selectedProductId={selectedProduct}
          placementMode={placementMode}
          onClick={() => setSelectedShelf(selectedShelf === shelf.id ? null : shelf.id)}
          onProductClick={(pid) => setSelectedProduct(selectedProduct === pid ? null : pid)}
          onDropProduct={handleDropOnShelf}
          onContextMenu={(e) => handleShelfRightClick(shelf.id, e)}
        />
      ))}

      {floatingIndicators.map((ind) => (
        <FloatingIndicator key={ind.id} position={ind.position} value={ind.value} />
      ))}

      <TruckModel position={[16, 0, 3]} label="Livraison" color="#3b82f6" />

      {/* Supplier Buildings */}
      {suppliers.map((s) => {
        const pos = supplierPositions[s.id] || [-15, 0, 7];
        const sOrders = getSupplierOrders(s.id);
        return (
          <React.Fragment key={s.id}>
            <SupplierBuilding3D
              supplier={s}
              position={pos}
              selected={selectedSupplier === s.id}
              orderCount={sOrders.length}
              onClick={() => setSelectedSupplier(selectedSupplier === s.id ? null : s.id)}
            />
            {/* Connection line from building to storage zone */}
            <Line
              points={[
                new THREE.Vector3(pos[0] + 1.6, 0.05, pos[2]),
                new THREE.Vector3(-8, 0.05, pos[2]),
              ]}
              color={supplierColors[s.id] || '#64748b'}
              transparent opacity={0.15}
              lineWidth={1}
            />
          </React.Fragment>
        );
      })}

      {/* Supplier Detail popover (shown when a supplier is selected) */}
      {selectedSupplier && suppliers.find((s) => s.id === selectedSupplier) && (() => {
        const sup = suppliers.find((s) => s.id === selectedSupplier)!;
        const pos = supplierPositions[sup.id] || [-15, 0, 7];
        return (
          <SupplierDetail3D
            supplier={sup}
            orders={getSupplierOrders(sup.id)}
            invoices={invoices.filter((inv) => inv.supplierId === sup.id)}
            position={pos}
            onClose={() => setSelectedSupplier(null)}
            onApprove={approveSupplyOrder}
            onPayInvoice={markInvoicePaid}
          />
        );
      })()}

      {/* Zone label for suppliers */}
      <Text position={[-15, 0.1, -10]} fontSize={0.3} color="#8b5cf6" rotation={[-Math.PI / 2, 0, 0]}>
        ZONE FOURNISSEURS
      </Text>

      <Line
        points={[new THREE.Vector3(-16, 0.05, 3), new THREE.Vector3(-12, 0.05, 0)]}
        color="#22c55e" transparent opacity={0.3} lineWidth={1}
      />
      <Line
        points={[new THREE.Vector3(12, 0.05, 0), new THREE.Vector3(16, 0.05, 3)]}
        color="#3b82f6" transparent opacity={0.3} lineWidth={1}
      />
    </>
  );
};

/* ==============================================================================
   ==================== OVERLAY PANELS (HTML on top of 3D) ====================
   ============================================================================== */

/* --- Top Toolbar --- */
const TopToolbar: React.FC = () => {
  const {
    simulationRunning, simulationSpeed, toggleSimulation, setSimulationSpeed,
    products, stockEvents3D, activePanel, setActivePanel,
    notifications, placementMode, setPlacementMode,
  } = useStore();

  const totalStock = products.reduce((s, p) => s + p.quantity, 0);
  const critical = products.filter((p) => p.status === 'critical' || p.status === 'out_of_stock').length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const panels: { id: PanelType; icon: React.ReactNode; label: string; badge?: number }[] = [
    { id: 'dashboard', icon: <BarChart3 size={16} />, label: 'Dashboard' },
    { id: 'stock', icon: <Package size={16} />, label: 'Stock', badge: critical > 0 ? critical : undefined },
    { id: 'orders', icon: <ShoppingCart size={16} />, label: 'Commandes' },
    { id: 'suppliers', icon: <Truck size={16} />, label: 'Fournisseurs' },
    { id: 'predictions', icon: <Brain size={16} />, label: 'IA Prédictions' },
    { id: 'anomalies', icon: <AlertTriangle size={16} />, label: 'Anomalies' },
    { id: 'notifications', icon: <Bell size={16} />, label: 'Notifications', badge: unreadNotifs > 0 ? unreadNotifs : undefined },
  ];

  return (
    <div className="absolute top-0 left-0 right-0 z-30 pointer-events-none">
      <div className="flex items-center justify-between px-4 py-2">
        {/* Logo & Stats */}
        <div className="pointer-events-auto glass rounded-xl px-4 py-2 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Warehouse size={20} className="text-primary-400" />
            <span className="text-sm font-bold text-dark-100">RobotStock</span>
            <span className={`text-[9px] px-2 py-0.5 rounded-full font-semibold ${
              simulationRunning
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-red-500/20 text-red-400 border border-red-500/30'
            }`}>
              {simulationRunning ? '● LIVE' : '○ PAUSE'}
            </span>
          </div>
          <div className="h-6 w-px bg-dark-700" />
          <div className="flex items-center gap-3 text-[10px]">
            <span className="text-dark-300"><Package size={11} className="inline mr-1" />{totalStock} unités</span>
            {critical > 0 && <span className="text-red-400"><TrendingDown size={11} className="inline mr-1" />{critical} critiques</span>}
          </div>
        </div>

        {/* Panel Buttons */}
        <div className="pointer-events-auto glass rounded-xl px-2 py-1.5 flex items-center gap-1">
          {panels.map((panel) => (
            <button
              key={panel.id}
              onClick={() => setActivePanel(panel.id)}
              className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${
                activePanel === panel.id
                  ? 'bg-primary-500/30 text-primary-300 border border-primary-500/40'
                  : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700/50'
              }`}
              title={panel.label}
            >
              {panel.icon}
              <span className="hidden xl:inline">{panel.label}</span>
              {panel.badge && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[8px] w-3.5 h-3.5 rounded-full flex items-center justify-center font-bold">
                  {panel.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="pointer-events-auto glass rounded-xl px-3 py-1.5 flex items-center gap-2">
          <button
            onClick={() => setPlacementMode(!placementMode)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] transition-all ${
              placementMode
                ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/40'
                : 'text-dark-400 hover:text-dark-200 hover:bg-dark-700/50'
            }`}
          >
            <MapPin size={14} />
            <span className="hidden lg:inline">Placer</span>
          </button>
          <div className="h-5 w-px bg-dark-700" />
          <div className="flex items-center gap-1">
            <span className="text-[9px] text-dark-500">Vitesse:</span>
            {[0.5, 1, 2, 4].map((speed) => (
              <button
                key={speed}
                onClick={() => setSimulationSpeed(speed)}
                className={`text-[10px] px-1.5 py-0.5 rounded ${
                  simulationSpeed === speed ? 'bg-primary-500 text-white' : 'text-dark-400 hover:text-dark-200'
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>
          <button onClick={toggleSimulation} className={`p-1.5 rounded-lg transition-all ${simulationRunning ? 'text-emerald-400 hover:bg-emerald-500/20' : 'text-red-400 hover:bg-red-500/20'}`}>
            {simulationRunning ? <Pause size={14} /> : <Play size={14} />}
          </button>
        </div>
      </div>
    </div>
  );
};

/* --- Product Detail Panel (right side, over 3D) --- */
const ProductDetailPanel: React.FC = () => {
  const { selectedProduct, setSelectedProduct, products, shelves, predictions, anomalies, stockMovements } = useStore();
  if (!selectedProduct) return null;
  const product = products.find((p) => p.id === selectedProduct);
  if (!product) return null;

  const shelf = shelves.find((s) => s.products.includes(product.id));
  const prediction = predictions.find((p) => p.productId === product.id);
  const productAnomalies = anomalies.filter((a) => a.productId === product.id && !a.resolved);
  const movements = stockMovements.filter((m) => m.productId === product.id).slice(0, 5);
  const fillRatio = product.quantity / product.maxCapacity;
  const color = categoryColors[product.category] || '#64748b';

  return (
    <div className="absolute top-14 right-3 bottom-3 w-80 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        {/* Header */}
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}30` }}>
            <Package size={16} style={{ color }} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-dark-100 truncate">{product.name}</h3>
            <p className="text-[10px] text-dark-400 font-mono">{product.sku}</p>
          </div>
          <button onClick={() => setSelectedProduct(null)} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {/* Status Badge */}
          <div className="flex items-center gap-2">
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
              product.status === 'optimal' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
              product.status === 'low' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
              product.status === 'critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
              product.status === 'overstock' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' :
              'bg-dark-700 text-dark-400'
            }`}>
              {product.status.replace('_', ' ').toUpperCase()}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full border border-dark-600 text-dark-400" style={{ borderColor: `${color}40` }}>
              {categoryLabels[product.category]}
            </span>
          </div>

          {/* Stock Level */}
          <div className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/50">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-dark-400">Niveau de Stock</span>
              <span className={`text-lg font-bold ${
                product.status === 'critical' ? 'text-red-400' :
                product.status === 'low' ? 'text-amber-400' :
                'text-emerald-400'
              }`}>{product.quantity}</span>
            </div>
            <div className="w-full bg-dark-700 rounded-full h-2.5">
              <div
                className={`h-2.5 rounded-full transition-all duration-500 ${
                  fillRatio < 0.2 ? 'bg-red-500' : fillRatio < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, fillRatio * 100)}%` }}
              />
            </div>
            <div className="flex justify-between mt-1 text-[10px] text-dark-500">
              <span>0</span>
              <span>Min: {product.minThreshold}</span>
              <span>Max: {product.maxCapacity}</span>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { icon: <DollarSign size={12} />, label: 'Prix', value: `${product.price.toFixed(2)} €` },
              { icon: <Weight size={12} />, label: 'Poids', value: `${product.weight} kg` },
              { icon: <Hash size={12} />, label: 'Unité', value: product.unit },
              { icon: <MapPin size={12} />, label: 'Emplacement', value: product.shelfLocation },
              { icon: <Warehouse size={12} />, label: 'Étagère', value: shelf?.label || '-' },
              { icon: <Layers size={12} />, label: 'Zone', value: shelf?.zone?.replace('_', ' ') || '-' },
            ].map((item, i) => (
              <div key={i} className="bg-dark-800/30 rounded-lg p-2 border border-dark-700/30">
                <div className="flex items-center gap-1 text-dark-500 mb-0.5">
                  {item.icon}
                  <span className="text-[9px]">{item.label}</span>
                </div>
                <p className="text-xs font-semibold text-dark-200">{item.value}</p>
              </div>
            ))}
          </div>

          {/* Expiry Date */}
          {product.expiryDate && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 flex items-center gap-2">
              <Calendar size={14} className="text-amber-400" />
              <div>
                <p className="text-[10px] text-amber-400/80">Date d'expiration</p>
                <p className="text-xs font-semibold text-amber-300">{new Date(product.expiryDate).toLocaleDateString('fr-FR')}</p>
              </div>
            </div>
          )}

          {/* AI Prediction */}
          {prediction && (
            <div className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/50">
              <div className="flex items-center gap-2 mb-2">
                <Brain size={14} className="text-primary-400" />
                <span className="text-xs font-semibold text-dark-200">Prédiction IA</span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-dark-400">Demande prévue ({prediction.timeframe})</span>
                  <span className="text-dark-200 font-bold">{prediction.predictedDemand}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-400">Confiance</span>
                  <span className="text-primary-400 font-bold">{Math.round(prediction.confidence * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-400">Risque</span>
                  <span className={`font-bold ${
                    prediction.riskLevel === 'high' ? 'text-red-400' :
                    prediction.riskLevel === 'medium' ? 'text-amber-400' :
                    'text-emerald-400'
                  }`}>{prediction.riskLevel.toUpperCase()}</span>
                </div>
                {prediction.recommendation === 'restock' && (
                  <div className="bg-primary-500/10 border border-primary-500/20 rounded-lg p-2 mt-1">
                    <p className="text-primary-300 text-[10px]">
                      Recommandation: commander <span className="font-bold">{prediction.suggestedQuantity}</span> unités
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Anomalies */}
          {productAnomalies.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-dark-400 font-medium flex items-center gap-1">
                <AlertTriangle size={12} className="text-red-400" />
                Anomalies ({productAnomalies.length})
              </p>
              {productAnomalies.map((a) => (
                <div key={a.id} className={`text-[10px] p-2 rounded-lg border ${
                  a.severity === 'critical' ? 'bg-red-500/10 border-red-500/20 text-red-300' :
                  a.severity === 'warning' ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' :
                  'bg-blue-500/10 border-blue-500/20 text-blue-300'
                }`}>
                  {a.description}
                </div>
              ))}
            </div>
          )}

          {/* Recent Movements */}
          {movements.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-dark-400 font-medium">Mouvements récents</p>
              {movements.map((m) => (
                <div key={m.id} className="flex items-center gap-2 text-[10px] py-1 border-b border-dark-800 last:border-0">
                  {m.type === 'in' ? (
                    <TrendingUp size={10} className="text-emerald-400" />
                  ) : m.type === 'out' ? (
                    <TrendingDown size={10} className="text-amber-400" />
                  ) : (
                    <Activity size={10} className="text-blue-400" />
                  )}
                  <span className="text-dark-300 flex-1">{m.from} → {m.to}</span>
                  <span className={`font-mono font-bold ${m.type === 'in' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {m.type === 'in' ? '+' : '-'}{m.quantity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* --- Dashboard Overlay Panel --- */
const DashboardPanel: React.FC = () => {
  const { products, orders, anomalies, dashboardStats, activePanel, setActivePanel } = useStore();
  if (activePanel !== 'dashboard') return null;

  const totalValue = products.reduce((s, p) => s + p.quantity * p.price, 0);
  const critical = products.filter((p) => p.status === 'critical' || p.status === 'out_of_stock').length;
  const activeOrders = orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length;
  const unresolvedAnomalies = anomalies.filter((a) => !a.resolved).length;

  const stats = [
    { label: 'Total Produits', value: products.length, icon: <Package size={14} />, color: 'text-primary-400' },
    { label: 'Valeur Stock', value: `${Math.round(totalValue).toLocaleString()} €`, icon: <DollarSign size={14} />, color: 'text-emerald-400' },
    { label: 'Commandes Actives', value: activeOrders, icon: <ShoppingCart size={14} />, color: 'text-blue-400' },
    { label: 'Stock Critique', value: critical, icon: <AlertTriangle size={14} />, color: critical > 0 ? 'text-red-400' : 'text-emerald-400' },
    { label: 'Anomalies', value: unresolvedAnomalies, icon: <AlertTriangle size={14} />, color: unresolvedAnomalies > 0 ? 'text-red-400' : 'text-emerald-400' },
    { label: 'Taux Remplissage', value: `${dashboardStats.fillRate}%`, icon: <BarChart3 size={14} />, color: 'text-cyan-400' },
    { label: 'Précision', value: `${dashboardStats.orderAccuracy}%`, icon: <Target size={14} />, color: 'text-purple-400' },
  ];

  return (
    <div className="absolute top-14 left-3 bottom-3 w-80 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-primary-400" />
            <h3 className="text-sm font-bold text-dark-100">Dashboard</h3>
          </div>
          <button onClick={() => setActivePanel('none')} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          <div className="grid grid-cols-2 gap-2">
            {stats.map((stat, i) => (
              <div key={i} className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
                <div className={`flex items-center gap-1.5 ${stat.color} mb-1`}>
                  {stat.icon}
                  <span className="text-[9px] text-dark-400">{stat.label}</span>
                </div>
                <p className="text-lg font-bold text-dark-100">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Product Status Summary */}
          <div className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
            <p className="text-xs font-semibold text-dark-200 mb-2">État des Produits</p>
            {products.map((p) => {
              const fill = p.quantity / p.maxCapacity;
              return (
                <div key={p.id} className="flex items-center gap-2 py-1">
                  <div className="w-2.5 h-2.5 rounded" style={{ background: categoryColors[p.category] }} />
                  <span className="text-[10px] text-dark-300 flex-1 truncate">{p.name}</span>
                  <div className="w-16 bg-dark-700 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full ${
                        fill < 0.2 ? 'bg-red-500' : fill < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, fill * 100)}%` }}
                    />
                  </div>
                  <span className={`text-[10px] font-mono font-bold w-8 text-right ${
                    p.status === 'critical' ? 'text-red-400' :
                    p.status === 'low' ? 'text-amber-400' :
                    'text-emerald-400'
                  }`}>{Math.round(fill * 100)}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* --- Stock Management Panel --- */
const StockPanel: React.FC = () => {
  const { products, activePanel, setActivePanel, setSelectedProduct } = useStore();
  const [filter, setFilter] = useState('all');
  if (activePanel !== 'stock') return null;

  const filtered = filter === 'all' ? products :
    filter === 'critical' ? products.filter((p) => p.status === 'critical' || p.status === 'out_of_stock') :
    filter === 'low' ? products.filter((p) => p.status === 'low') :
    filter === 'optimal' ? products.filter((p) => p.status === 'optimal') :
    products.filter((p) => p.status === 'overstock');

  return (
    <div className="absolute top-14 left-3 bottom-3 w-80 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package size={16} className="text-amber-400" />
            <h3 className="text-sm font-bold text-dark-100">Gestion de Stock</h3>
          </div>
          <button onClick={() => setActivePanel('none')} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
            <X size={16} />
          </button>
        </div>
        <div className="px-3 py-2 border-b border-dark-700/50 flex gap-1">
          {['all', 'critical', 'low', 'optimal', 'overstock'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-[10px] px-2 py-1 rounded-lg ${
                filter === f ? 'bg-primary-500/30 text-primary-300' : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              {f === 'all' ? 'Tous' : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
          {filtered.map((p) => {
            const fill = p.quantity / p.maxCapacity;
            return (
              <div
                key={p.id}
                onClick={() => setSelectedProduct(p.id)}
                className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30 cursor-pointer hover:border-primary-500/30 transition-colors"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="w-3 h-3 rounded" style={{ background: categoryColors[p.category] }} />
                  <span className="text-xs font-semibold text-dark-100 flex-1 truncate">{p.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                    p.status === 'critical' ? 'bg-red-500/20 text-red-400' :
                    p.status === 'low' ? 'bg-amber-500/20 text-amber-400' :
                    p.status === 'overstock' ? 'bg-purple-500/20 text-purple-400' :
                    p.status === 'out_of_stock' ? 'bg-dark-700 text-dark-400' :
                    'bg-emerald-500/20 text-emerald-400'
                  }`}>{p.status}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-dark-700 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full ${
                        fill < 0.2 ? 'bg-red-500' : fill < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, fill * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-dark-300">{p.quantity}/{p.maxCapacity}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* --- Orders Panel --- */
const OrdersPanel: React.FC = () => {
  const { orders, activePanel, setActivePanel, updateOrderStatus } = useStore();
  if (activePanel !== 'orders') return null;

  const statusColors: Record<string, string> = {
    pending: 'bg-dark-700 text-dark-300',
    confirmed: 'bg-blue-500/20 text-blue-400',
    robot_picking: 'bg-amber-500/20 text-amber-400',
    quality_check: 'bg-purple-500/20 text-purple-400',
    ready_for_shipping: 'bg-cyan-500/20 text-cyan-400',
    in_transit: 'bg-primary-500/20 text-primary-400',
    delivered: 'bg-emerald-500/20 text-emerald-400',
    cancelled: 'bg-red-500/20 text-red-400',
  };

  return (
    <div className="absolute top-14 left-3 bottom-3 w-80 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart size={16} className="text-blue-400" />
            <h3 className="text-sm font-bold text-dark-100">Commandes</h3>
          </div>
          <button onClick={() => setActivePanel('none')} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {orders.map((order) => (
            <div key={order.id} className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-dark-100">{order.clientName}</span>
                <span className={`text-[9px] px-2 py-0.5 rounded-full ${statusColors[order.status] || 'bg-dark-700 text-dark-400'}`}>
                  {order.status.replace('_', ' ')}
                </span>
              </div>
              <div className="text-[10px] text-dark-400 space-y-0.5">
                <p><span className="font-mono text-dark-500">{order.id}</span> · {order.items.length} articles</p>
                <p className="font-semibold text-dark-200">{order.totalAmount.toFixed(2)} €</p>
              </div>
              <div className="flex gap-1 mt-2 flex-wrap">
                {order.items.map((item) => (
                  <span key={item.productId} className={`text-[8px] px-1.5 py-0.5 rounded ${item.picked ? 'bg-emerald-500/20 text-emerald-400' : 'bg-dark-700 text-dark-400'}`}>
                    {item.productName.split(' ')[0]}
                  </span>
                ))}
              </div>
              {order.status !== 'delivered' && order.status !== 'cancelled' && (
                <button
                  onClick={() => {
                    const flow = ['pending', 'confirmed', 'robot_picking', 'quality_check', 'ready_for_shipping', 'in_transit', 'delivered'];
                    const idx = flow.indexOf(order.status);
                    if (idx < flow.length - 1) {
                      updateOrderStatus(order.id, flow[idx + 1] as any);
                    }
                  }}
                  className="mt-2 text-[10px] text-primary-400 hover:text-primary-300 flex items-center gap-1"
                >
                  <ChevronRight size={10} />
                  Avancer le statut
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* --- Suppliers Panel --- */
const SuppliersPanel: React.FC = () => {
  const { suppliers, supplyOrders, invoices, activePanel, setActivePanel, approveSupplyOrder, markInvoicePaid, openDialog, setSelectedSupplier } = useStore();
  const [panelTab, setPanelTab] = React.useState<'suppliers' | 'orders' | 'archive'>('suppliers');

  if (activePanel !== 'suppliers') return null;

  return (
    <div className="absolute top-14 left-3 bottom-3 w-80 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck size={16} className="text-cyan-400" />
            <h3 className="text-sm font-bold text-dark-100">Fournisseurs</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => openDialog({ type: 'create-supplier' })}
              className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-colors"
              title="Ajouter un fournisseur"
            >
              <Plus size={14} />
            </button>
            <button onClick={() => setActivePanel('none')} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Panel Tabs */}
        <div className="flex border-b border-dark-700/50">
          {([
            { key: 'suppliers' as const, label: 'Fournisseurs', count: suppliers.length },
            { key: 'orders' as const, label: 'Commandes', count: supplyOrders.length },
            { key: 'archive' as const, label: 'Factures', count: invoices.length },
          ]).map((t) => (
            <button
              key={t.key}
              onClick={() => setPanelTab(t.key)}
              className={`flex-1 py-2 text-[10px] font-semibold transition-colors ${
                panelTab === t.key ? 'text-cyan-400 border-b-2 border-cyan-400 bg-cyan-500/5' : 'text-dark-500 hover:text-dark-300'
              }`}
            >
              {t.label} ({t.count})
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {/* Tab: Suppliers */}
          {panelTab === 'suppliers' && (
            <>
              {suppliers.map((s) => (
                <div
                  key={s.id}
                  className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30 cursor-pointer hover:border-cyan-500/30 transition-colors"
                  onClick={() => setSelectedSupplier(s.id)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-dark-100">{s.name}</span>
                    <div className="flex items-center gap-0.5">
                      <Star size={10} className="text-amber-400" />
                      <span className="text-[10px] text-amber-400">{s.rating}</span>
                    </div>
                  </div>
                  <div className="text-[10px] text-dark-400">
                    <p>Fiabilité: <span className="text-dark-200">{s.reliability}%</span> · Délai: <span className="text-dark-200">{s.leadTimeDays}j</span></p>
                    <p>{s.categories.map((c) => categoryLabels[c] || c).join(', ')}</p>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-[9px]">
                    <span className="text-dark-500">{invoices.filter((i) => i.supplierId === s.id).length} factures</span>
                    <span className="text-dark-500">{supplyOrders.filter((o) => o.supplierId === s.id).length} commandes</span>
                  </div>
                </div>
              ))}
              {/* Add Supplier button at bottom */}
              <button
                onClick={() => openDialog({ type: 'create-supplier' })}
                className="w-full py-2.5 rounded-xl border-2 border-dashed border-dark-600 hover:border-cyan-500/40 text-dark-500 hover:text-cyan-400 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus size={14} />
                Ajouter un fournisseur
              </button>
            </>
          )}

          {/* Tab: Supply Orders */}
          {panelTab === 'orders' && (
            <>
              {supplyOrders.map((so) => (
                <div key={so.id} className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-dark-100">{so.supplierName}</span>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                      so.status === 'pending_approval' ? 'bg-amber-500/20 text-amber-400' :
                      so.status === 'in_transit' ? 'bg-blue-500/20 text-blue-400' :
                      so.status === 'received' ? 'bg-emerald-500/20 text-emerald-400' :
                      'bg-dark-700 text-dark-400'
                    }`}>{so.status.replace(/_/g, ' ')}</span>
                  </div>
                  <div className="text-[10px] text-dark-400">
                    {so.items.map((item) => (
                      <p key={item.productId}>{item.productName}: {item.quantity} unités</p>
                    ))}
                    <p className="font-semibold text-dark-200 mt-1">{so.totalAmount.toFixed(2)} €</p>
                  </div>
                  {so.status === 'pending_approval' && (
                    <button
                      onClick={() => approveSupplyOrder(so.id)}
                      className="mt-2 text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-lg hover:bg-emerald-500/30 flex items-center gap-1"
                    >
                      <Check size={10} />
                      Approuver
                    </button>
                  )}
                </div>
              ))}
            </>
          )}

          {/* Tab: Invoice Archive */}
          {panelTab === 'archive' && (
            <>
              {/* Archive summary */}
              <div className="bg-dark-800/70 rounded-xl p-3 border border-dark-700/30 mb-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-dark-400">Total factures</span>
                  <span className="text-dark-100 font-bold">{invoices.reduce((s, i) => s + i.totalAmount, 0).toFixed(2)} €</span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-[9px]">
                  <span className="text-emerald-400">✓ {invoices.filter((i) => i.status === 'paid').length} payée(s)</span>
                  <span className="text-amber-400">◷ {invoices.filter((i) => i.status === 'pending').length} en attente</span>
                  <span className="text-red-400">⚠ {invoices.filter((i) => i.status === 'overdue').length} en retard</span>
                </div>
              </div>

              {invoices.map((inv) => (
                <div key={inv.id} className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono font-bold text-dark-200">{inv.invoiceNumber}</span>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full ${
                      inv.status === 'paid' ? 'bg-emerald-500/20 text-emerald-400' :
                      inv.status === 'overdue' ? 'bg-red-500/20 text-red-400' :
                      'bg-amber-500/20 text-amber-400'
                    }`}>
                      {inv.status === 'paid' ? '✓ Payée' : inv.status === 'overdue' ? '⚠ Retard' : '◷ En attente'}
                    </span>
                  </div>
                  <p className="text-[10px] text-dark-300 font-semibold mb-0.5">{inv.supplierName}</p>
                  <div className="text-[10px] text-dark-400">
                    {inv.items.map((item) => (
                      <p key={item.productId}>{item.productName}: {item.quantity} × {item.unitPrice.toFixed(2)}€</p>
                    ))}
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-[9px]">
                    <span className="text-dark-500">📅 {new Date(inv.issuedAt).toLocaleDateString('fr-FR')}</span>
                    <span className="font-bold text-dark-200">{inv.totalAmount.toFixed(2)} €</span>
                  </div>
                  {inv.status === 'pending' && (
                    <button
                      onClick={() => markInvoicePaid(inv.id)}
                      className="mt-2 w-full text-[10px] bg-emerald-500/20 text-emerald-400 py-1.5 rounded-lg hover:bg-emerald-500/30 flex items-center justify-center gap-1 font-semibold"
                    >
                      💳 Marquer Payée
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

/* --- Predictions Panel --- */
const PredictionsPanel: React.FC = () => {
  const {
    predictions, activePanel, setActivePanel, setSelectedProduct,
    predictionsLoading, predictionsError, fetchPredictions,
    globalForecast, fetchGlobalForecast,
    expiryRisks, fetchExpiryRisks,
    predictionSummary, fetchPredictionSummary,
  } = useStore();
  const [tab, setTab] = React.useState<'demand' | 'expiry' | 'global'>('demand');
  const fetched = React.useRef(false);

  React.useEffect(() => {
    if (activePanel === 'predictions' && !fetched.current) {
      fetched.current = true;
      fetchPredictions();
      fetchGlobalForecast();
      fetchExpiryRisks();
      fetchPredictionSummary();
    }
  }, [activePanel, fetchPredictions, fetchGlobalForecast, fetchExpiryRisks, fetchPredictionSummary]);

  if (activePanel !== 'predictions') return null;

  return (
    <div className="absolute top-14 left-3 bottom-3 w-96 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        {/* Header */}
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain size={16} className="text-purple-400" />
            <h3 className="text-sm font-bold text-dark-100">Prédictions IA (ML)</h3>
            {predictionsLoading && <span className="animate-pulse text-[9px] text-primary-400">Chargement…</span>}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => { fetched.current = false; fetchPredictions(); fetchGlobalForecast(); fetchExpiryRisks(); }}
              className="p-1 rounded-lg hover:bg-dark-700 text-dark-400" title="Rafraîchir">
              <RotateCcw size={14} />
            </button>
            <button onClick={() => setActivePanel('none')} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Summary bar */}
        {predictionSummary && (
          <div className="px-3 py-2 border-b border-dark-700/30 grid grid-cols-4 gap-1 text-[9px]">
            <div className="text-center">
              <p className="text-dark-500">Revenu</p>
              <p className="text-emerald-400 font-bold">{(predictionSummary.total_revenue / 1000).toFixed(0)}k€</p>
            </div>
            <div className="text-center">
              <p className="text-dark-500">Produits</p>
              <p className="text-primary-400 font-bold">{predictionSummary.unique_products}</p>
            </div>
            <div className="text-center">
              <p className="text-dark-500">Stock</p>
              <p className="text-blue-400 font-bold">{predictionSummary.total_stock_units}</p>
            </div>
            <div className="text-center">
              <p className="text-dark-500">À risque</p>
              <p className="text-red-400 font-bold">{predictionSummary.stock_at_risk_count}</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-dark-700/30">
          {(['demand', 'expiry', 'global'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`flex-1 py-2 text-[10px] font-bold transition ${tab === t ? 'text-primary-400 border-b-2 border-primary-400' : 'text-dark-500 hover:text-dark-300'}`}>
              {t === 'demand' ? '📊 Demande' : t === 'expiry' ? '⏰ Expiration' : '🔮 Global'}
            </button>
          ))}
        </div>

        {predictionsError && (
          <div className="px-3 py-2 text-[10px] text-amber-400 bg-amber-500/10 border-b border-amber-500/20">
            ⚠ Service ML indisponible — données de fallback. <span className="text-dark-500">{predictionsError}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {/* DEMAND TAB */}
          {tab === 'demand' && predictions.map((pred) => (
            <div
              key={pred.productId}
              onClick={() => setSelectedProduct(pred.productId)}
              className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30 cursor-pointer hover:border-primary-500/30 transition"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-dark-100 truncate">{pred.productName}</span>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                  pred.riskLevel === 'high' ? 'bg-red-500/20 text-red-400' :
                  pred.riskLevel === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                  'bg-emerald-500/20 text-emerald-400'
                }`}>{pred.riskLevel.toUpperCase()}</span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <div>
                  <span className="text-dark-500">Stock actuel</span>
                  <p className="text-dark-200 font-bold">{pred.currentStock}</p>
                </div>
                <div>
                  <span className="text-dark-500">Demande prévue</span>
                  <p className="text-dark-200 font-bold">{pred.predictedDemand}</p>
                </div>
                <div>
                  <span className="text-dark-500">Confiance</span>
                  <p className="text-primary-400 font-bold">{Math.round(pred.confidence * 100)}%</p>
                </div>
                <div>
                  <span className="text-dark-500">Recommandation</span>
                  <p className={`font-bold ${
                    pred.recommendation === 'restock' ? 'text-red-400' :
                    pred.recommendation === 'reduce' ? 'text-amber-400' :
                    'text-emerald-400'
                  }`}>{pred.recommendation === 'restock' ? '🔴 Réappro.' : pred.recommendation === 'reduce' ? '🟡 Réduire' : '🟢 Maintenir'}</p>
                </div>
              </div>
              {pred.suggestedQuantity > 0 && (
                <div className="bg-primary-500/10 rounded-lg p-2 mt-2 text-[10px] text-primary-300 flex items-center gap-1">
                  <TrendingUp size={10} /> Commander {pred.suggestedQuantity} unités ({pred.timeframe})
                </div>
              )}
              {/* mini confidence bar */}
              <div className="mt-2 h-1 bg-dark-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-primary-500 to-purple-500 rounded-full transition-all"
                  style={{ width: `${Math.round(pred.confidence * 100)}%` }} />
              </div>
            </div>
          ))}

          {/* EXPIRY TAB */}
          {tab === 'expiry' && expiryRisks.length > 0 && expiryRisks.map((risk, i) => (
            <div key={i} className={`rounded-xl p-3 border ${
              risk.urgency === 'critical' ? 'bg-red-500/10 border-red-500/20' :
              risk.urgency === 'high' ? 'bg-orange-500/10 border-orange-500/20' :
              risk.urgency === 'medium' ? 'bg-amber-500/10 border-amber-500/20' :
              'bg-dark-800/50 border-dark-700/30'
            }`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-dark-100 truncate">{risk.product}</span>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                  risk.urgency === 'critical' ? 'bg-red-500/30 text-red-400' :
                  risk.urgency === 'high' ? 'bg-orange-500/30 text-orange-400' :
                  risk.urgency === 'medium' ? 'bg-amber-500/30 text-amber-400' :
                  'bg-emerald-500/30 text-emerald-400'
                }`}>{risk.urgency.toUpperCase()}</span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-[10px]">
                <div>
                  <span className="text-dark-500">Stock</span>
                  <p className="text-dark-200 font-bold">{risk.total_stock}</p>
                </div>
                <div>
                  <span className="text-dark-500">Expire dans</span>
                  <p className={`font-bold ${risk.min_expiry_days <= 3 ? 'text-red-400' : 'text-dark-200'}`}>{risk.min_expiry_days}j</p>
                </div>
                <div>
                  <span className="text-dark-500">Près expir.</span>
                  <p className="text-amber-400 font-bold">{risk.near_expiry_qty}</p>
                </div>
              </div>
              {/* Risk bar */}
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-dark-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${
                    risk.risk_score > 0.7 ? 'bg-red-500' : risk.risk_score > 0.4 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`} style={{ width: `${Math.round(risk.risk_score * 100)}%` }} />
                </div>
                <span className="text-[9px] text-dark-400">{Math.round(risk.risk_score * 100)}%</span>
              </div>
              {risk.recommended_discount > 10 && (
                <div className="bg-amber-500/10 rounded-lg p-1.5 mt-2 text-[10px] text-amber-300">
                  💰 Remise recommandée: -{risk.recommended_discount}%
                </div>
              )}
            </div>
          ))}
          {tab === 'expiry' && expiryRisks.length === 0 && (
            <div className="text-center text-dark-500 text-xs py-8">Aucune donnée d'expiration</div>
          )}

          {/* GLOBAL TAB */}
          {tab === 'global' && globalForecast && (
            <div className="space-y-3">
              {/* Model info */}
              <div className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
                <div className="flex items-center gap-2 mb-2">
                  <Brain size={14} className="text-purple-400" />
                  <span className="text-xs font-bold text-dark-100">{globalForecast.model}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div className="bg-dark-900/50 rounded-lg p-2 text-center">
                    <p className="text-dark-500">R²</p>
                    <p className={`text-lg font-bold ${globalForecast.metrics.r2 > 0.7 ? 'text-emerald-400' : globalForecast.metrics.r2 > 0.4 ? 'text-amber-400' : 'text-red-400'}`}>
                      {globalForecast.metrics.r2.toFixed(2)}
                    </p>
                  </div>
                  <div className="bg-dark-900/50 rounded-lg p-2 text-center">
                    <p className="text-dark-500">RMSE</p>
                    <p className="text-lg font-bold text-blue-400">{globalForecast.metrics.rmse.toFixed(1)}</p>
                  </div>
                  <div className="bg-dark-900/50 rounded-lg p-2 text-center">
                    <p className="text-dark-500">MAPE</p>
                    <p className="text-lg font-bold text-purple-400">{globalForecast.metrics.mape.toFixed(1)}%</p>
                  </div>
                </div>
              </div>

              {/* Feature importance if RF */}
              {globalForecast.feature_importance && (
                <div className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
                  <p className="text-[10px] text-dark-400 font-bold mb-2">Importance des features</p>
                  {Object.entries(globalForecast.feature_importance)
                    .sort((a, b) => b[1] - a[1])
                    .map(([feat, imp]) => (
                    <div key={feat} className="flex items-center gap-2 mb-1">
                      <span className="text-[9px] text-dark-300 w-24 truncate">{feat}</span>
                      <div className="flex-1 h-1.5 bg-dark-700 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full"
                          style={{ width: `${Math.round(imp * 100)}%` }} />
                      </div>
                      <span className="text-[9px] text-dark-500">{(imp * 100).toFixed(1)}%</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Forecast chart (simple text-based) */}
              <div className="bg-dark-800/50 rounded-xl p-3 border border-dark-700/30">
                <p className="text-[10px] text-dark-400 font-bold mb-2">📈 Prévision {globalForecast.horizon_days}j (derniers points)</p>
                <div className="space-y-0.5">
                  {globalForecast.forecast.slice(-10).map((f, i) => {
                    const maxVal = Math.max(...globalForecast.forecast.slice(-10).map(p => Math.max(p.predicted, p.actual || 0)));
                    return (
                      <div key={i} className="flex items-center gap-1 text-[9px]">
                        <span className="text-dark-500 w-14 truncate">{f.date.slice(5, 10)}</span>
                        <div className="flex-1 flex gap-0.5">
                          <div className="h-2 bg-primary-500/60 rounded-sm" style={{ width: `${(f.predicted / maxVal) * 100}%` }} />
                        </div>
                        <span className="text-dark-400 w-8 text-right">{f.predicted.toFixed(0)}</span>
                        {f.actual !== undefined && (
                          <span className="text-emerald-400 w-8 text-right">{f.actual.toFixed(0)}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-3 mt-2 text-[8px] text-dark-500">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-primary-500/60 rounded-sm" /> Prédit</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 bg-emerald-400 rounded-sm" /> Réel</span>
                </div>
              </div>
            </div>
          )}
          {tab === 'global' && !globalForecast && !predictionsLoading && (
            <div className="text-center text-dark-500 text-xs py-8">Service ML non connecté</div>
          )}
        </div>
      </div>
    </div>
  );
};

/* --- Anomalies Panel --- */
const AnomaliesPanel: React.FC = () => {
  const { anomalies, activePanel, setActivePanel, resolveAnomaly, setSelectedProduct } = useStore();
  if (activePanel !== 'anomalies') return null;

  return (
    <div className="absolute top-14 left-3 bottom-3 w-80 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-400" />
            <h3 className="text-sm font-bold text-dark-100">Anomalies</h3>
            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-400">
              {anomalies.filter((a) => !a.resolved).length}
            </span>
          </div>
          <button onClick={() => setActivePanel('none')} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {anomalies.sort((a, b) => {
            const sev = { critical: 0, warning: 1, info: 2 };
            return (sev[a.severity] || 3) - (sev[b.severity] || 3);
          }).map((a) => (
            <div
              key={a.id}
              className={`rounded-xl p-3 border ${
                a.resolved ? 'bg-dark-800/30 border-dark-700/20 opacity-50' :
                a.severity === 'critical' ? 'bg-red-500/10 border-red-500/20' :
                a.severity === 'warning' ? 'bg-amber-500/10 border-amber-500/20' :
                'bg-blue-500/10 border-blue-500/20'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                  a.severity === 'critical' ? 'bg-red-500/30 text-red-400' :
                  a.severity === 'warning' ? 'bg-amber-500/30 text-amber-400' :
                  'bg-blue-500/30 text-blue-400'
                }`}>{a.severity.toUpperCase()}</span>
                <span className="text-[9px] text-dark-500">{a.type.replace('_', ' ')}</span>
              </div>
              <p className="text-[11px] text-dark-200 mb-1">{a.description}</p>
              {a.productName && (
                <button
                  onClick={() => setSelectedProduct(a.productId || null)}
                  className="text-[10px] text-primary-400 hover:text-primary-300"
                >
                  Voir {a.productName} →
                </button>
              )}
              {!a.resolved && (
                <button
                  onClick={() => resolveAnomaly(a.id)}
                  className="mt-1.5 text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-lg hover:bg-emerald-500/30 flex items-center gap-1"
                >
                  <Check size={10} />
                  Résoudre
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* --- Robots Panel --- */
/* --- Notifications Panel --- */
const NotificationsPanel: React.FC = () => {
  const { notifications, activePanel, setActivePanel, markNotificationRead } = useStore();
  if (activePanel !== 'notifications') return null;

  const typeIcons: Record<string, React.ReactNode> = {
    info: <Info size={12} className="text-blue-400" />,
    warning: <AlertTriangle size={12} className="text-amber-400" />,
    error: <AlertTriangle size={12} className="text-red-400" />,
    success: <Check size={12} className="text-emerald-400" />,
  };

  return (
    <div className="absolute top-14 left-3 bottom-3 w-80 z-20 pointer-events-auto">
      <div className="glass rounded-2xl h-full flex flex-col overflow-hidden border border-dark-600/50">
        <div className="px-4 py-3 border-b border-dark-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-primary-400" />
            <h3 className="text-sm font-bold text-dark-100">Notifications</h3>
            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary-500/20 text-primary-400">
              {notifications.filter((n) => !n.read).length} non lues
            </span>
          </div>
          <button onClick={() => setActivePanel('none')} className="p-1 rounded-lg hover:bg-dark-700 text-dark-400">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`rounded-xl p-3 border cursor-pointer transition-colors ${
                n.read
                  ? 'bg-dark-800/20 border-dark-700/20 opacity-60'
                  : 'bg-dark-800/50 border-dark-700/40 hover:border-primary-500/20'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                {typeIcons[n.type]}
                <span className="text-xs font-semibold text-dark-100 flex-1">{n.title}</span>
                {!n.read && <div className="w-2 h-2 rounded-full bg-primary-500" />}
              </div>
              <p className="text-[10px] text-dark-400">{n.message}</p>
              <p className="text-[9px] text-dark-500 mt-1">
                {new Date(n.timestamp).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* --- Activity Feed (bottom right) --- */
const ActivityFeed: React.FC = () => {
  const { realtimeLog, stockEvents3D, simulationRunning } = useStore();

  return (
    <div className="absolute bottom-3 right-3 w-72 z-10 pointer-events-auto">
      <div className="glass rounded-2xl overflow-hidden border border-dark-600/50 max-h-[280px] flex flex-col">
        <div className="px-3 py-2 border-b border-dark-700/50 flex items-center gap-2">
          <Activity size={12} className="text-emerald-400" />
          <span className="text-[10px] font-semibold text-dark-200">Activité en Temps Réel</span>
          <span className={`ml-auto text-[8px] px-1.5 py-0.5 rounded-full ${
            simulationRunning ? 'bg-emerald-500/20 text-emerald-400' : 'bg-dark-700 text-dark-500'
          }`}>
            {simulationRunning ? 'LIVE' : 'PAUSE'}
          </span>
        </div>

        {/* Active events */}
        {stockEvents3D.length > 0 && (
          <div className="px-2 py-1.5 space-y-1 border-b border-dark-700/30">
            {stockEvents3D.slice(0, 2).map((event) => (
              <div
                key={event.id}
                className={`text-[9px] px-2 py-1 rounded-lg border ${
                  event.type === 'restock'
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                }`}
              >
                <div className="flex items-center gap-1">
                  {event.type === 'restock' ? <TrendingUp size={9} /> : <TrendingDown size={9} />}
                  <span className="font-medium">{event.productName}</span>
                  <span className="ml-auto font-mono font-bold">{event.quantity > 0 ? '+' : ''}{event.quantity}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Log */}
        <div className="flex-1 overflow-y-auto px-2 py-1 space-y-0.5 custom-scrollbar max-h-[160px]">
          {realtimeLog.length === 0 ? (
            <p className="text-dark-600 text-[9px] text-center py-3">{simulationRunning ? 'En attente...' : 'Pause'}</p>
          ) : (
            realtimeLog.slice(0, 10).map((log) => (
              <div
                key={log.id}
                className={`text-[9px] px-2 py-0.5 rounded border-l-2 ${
                  log.type === 'restock' ? 'border-emerald-500 text-emerald-300/70' :
                  log.type === 'consumption' ? 'border-amber-500 text-amber-300/70' :
                  log.type === 'robot' ? 'border-blue-500 text-blue-300/70' :
                  log.type === 'complete' ? 'border-emerald-500 text-emerald-300/70' :
                  'border-dark-600 text-dark-400'
                }`}
              >
                {log.text}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* --- Legend (bottom left) --- */
const Legend: React.FC = () => (
  <div className="absolute bottom-3 left-3 z-10 pointer-events-auto">
    <div className="glass rounded-2xl p-3 text-[10px] space-y-1 border border-dark-600/50">
      <p className="font-semibold text-dark-300 text-[9px] mb-1">LÉGENDE</p>
      <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded bg-emerald-500/30 border border-emerald-500/50" /><span className="text-dark-400">Réception</span></div>
      <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded bg-blue-500/30 border border-blue-500/50" /><span className="text-dark-400">Expédition</span></div>
      <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded bg-amber-500/30 border border-amber-500/50" /><span className="text-dark-400">Mouvement</span></div>
      {/* Storage types */}
      <div className="mt-1.5 pt-1.5 border-t border-dark-700 space-y-0.5">
        <p className="text-dark-500 text-[8px]">Types de stockage:</p>
        {(Object.entries(storageTypeConfig) as [StorageType, typeof storageTypeConfig[StorageType]][]).map(([type, cfg]) => (
          <div key={type} className="flex items-center gap-1.5">
            <span className="text-[9px]">{cfg.icon}</span>
            <div className="w-2 h-2 rounded-sm" style={{ background: cfg.color }} />
            <span className="text-dark-500 text-[8px]">{cfg.labelFr}</span>
          </div>
        ))}
      </div>
      {/* Product categories */}
      <div className="mt-1.5 pt-1.5 border-t border-dark-700 space-y-0.5">
        <p className="text-dark-500 text-[8px]">Catégories:</p>
        {Object.entries(categoryColors).map(([cat, color]) => (
          <div key={cat} className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-sm" style={{ background: color }} />
            <span className="text-dark-500 text-[8px]">{categoryLabels[cat] || cat}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ==============================================================================
   ==================== CONTEXT MENU & DIALOGS ====================
   ============================================================================== */

/* --- Right-Click Context Menu Overlay --- */
const ContextMenu: React.FC = () => {
  const { contextMenu, closeContextMenu, openDialog, shelves, products } = useStore();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu();
      }
    };
    if (contextMenu.visible) {
      document.addEventListener('mousedown', handler);
      // suppress native context menu when ours is open
      const preventNative = (e: Event) => e.preventDefault();
      document.addEventListener('contextmenu', preventNative);
      return () => {
        document.removeEventListener('mousedown', handler);
        document.removeEventListener('contextmenu', preventNative);
      };
    }
  }, [contextMenu.visible, closeContextMenu]);

  if (!contextMenu.visible) return null;

  const shelf = contextMenu.target === 'shelf' && contextMenu.targetId
    ? shelves.find((s) => s.id === contextMenu.targetId)
    : null;

  // Adjust menu position to not go off screen
  const style: React.CSSProperties = {
    position: 'fixed',
    left: Math.min(contextMenu.x, window.innerWidth - 220),
    top: Math.min(contextMenu.y, window.innerHeight - 300),
    zIndex: 100,
  };

  return (
    <div ref={menuRef} style={style} className="pointer-events-auto">
      <div className="bg-dark-800/98 border border-dark-600 rounded-xl shadow-2xl backdrop-blur-xl overflow-hidden min-w-[200px] animate-fade-in">
        {/* Header */}
        <div className="px-3 py-2 border-b border-dark-700/50">
          <p className="text-[10px] text-dark-400 font-semibold uppercase tracking-wider">
            {contextMenu.target === 'floor' ? 'Zone Entrepôt' : `Étagère ${shelf?.label || ''}`}
          </p>
          <p className="text-[9px] text-dark-500 font-mono">
            ({contextMenu.worldPosition.x.toFixed(1)}, {contextMenu.worldPosition.z.toFixed(1)})
          </p>
        </div>

        {/* Floor options */}
        {contextMenu.target === 'floor' && (
          <div className="py-1">
            <ContextMenuItem
              icon={<Plus size={13} />}
              label="Créer une étagère ici"
              color="text-emerald-400"
              onClick={() => openDialog({ type: 'create-shelf', worldPosition: contextMenu.worldPosition })}
            />
            <ContextMenuItem
              icon={<Copy size={13} />}
              label="Dupliquer dernière étagère"
              color="text-blue-400"
              onClick={() => {
                const lastShelf = shelves[shelves.length - 1];
                if (lastShelf) {
                  const newShelf: Shelf = {
                    id: `sh-${Date.now()}`,
                    label: `${lastShelf.label}-copie`,
                    position: contextMenu.worldPosition,
                    capacity: lastShelf.capacity,
                    currentLoad: 0,
                    products: [],
                    zone: lastShelf.zone,
                    storageType: lastShelf.storageType || 'shelf',
                  };
                  useStore.getState().addShelf(newShelf);
                  useStore.getState().addRealtimeLog(`📦 Étagère ${newShelf.label} dupliquée`, 'complete');
                }
                closeContextMenu();
              }}
            />
          </div>
        )}

        {/* Shelf options */}
        {contextMenu.target === 'shelf' && shelf && (
          <div className="py-1">
            <ContextMenuItem
              icon={<Package size={13} />}
              label="Placer un produit"
              color="text-emerald-400"
              onClick={() => openDialog({ type: 'place-product', shelfId: shelf.id })}
            />
            <ContextMenuItem
              icon={<ArrowLeftRight size={13} />}
              label="Déplacer l'étagère"
              color="text-blue-400"
              onClick={() => openDialog({ type: 'move-shelf', shelfId: shelf.id })}
            />
            <ContextMenuItem
              icon={<Edit3 size={13} />}
              label="Renommer"
              color="text-amber-400"
              onClick={() => openDialog({ type: 'rename-shelf', shelfId: shelf.id })}
            />
            <div className="mx-2 my-1 border-t border-dark-700/50" />
            <ContextMenuItem
              icon={<Eye size={13} />}
              label={`Voir les produits (${shelf.products.length})`}
              color="text-cyan-400"
              onClick={() => {
                useStore.getState().setSelectedShelf(shelf.id);
                closeContextMenu();
              }}
            />
            <div className="mx-2 my-1 border-t border-dark-700/50" />
            <ContextMenuItem
              icon={<Trash2 size={13} />}
              label="Supprimer l'étagère"
              color="text-red-400"
              onClick={() => openDialog({ type: 'confirm-delete', shelfId: shelf.id })}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const ContextMenuItem: React.FC<{
  icon: React.ReactNode;
  label: string;
  color: string;
  onClick: () => void;
}> = ({ icon, label, color, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-2.5 px-3 py-2 text-[11px] text-dark-200 hover:bg-dark-700/60 transition-colors ${color}`}
  >
    <span className={color}>{icon}</span>
    <span>{label}</span>
  </button>
);

/* --- Dialog Backdrop --- */
const DialogBackdrop: React.FC<{ children: React.ReactNode; onClose: () => void }> = ({ children, onClose }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center pointer-events-auto"
    onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
  >
    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
    <div className="relative z-10 animate-fade-in">{children}</div>
  </div>
);

/* --- Create Shelf Dialog --- */
const CreateShelfDialog: React.FC = () => {
  const { dialog, closeDialog, addShelf, addRealtimeLog, shelves } = useStore();
  const [label, setLabel] = useState('');
  const [zone, setZone] = useState<WarehouseZone>('storage_a');
  const [capacity, setCapacity] = useState(500);
  const [storageType, setStorageType] = useState<StorageType>('shelf');

  if (dialog.type !== 'create-shelf') return null;

  const pos = dialog.worldPosition || { x: 0, y: 0, z: 0 };
  const zones: { value: WarehouseZone; label: string }[] = [
    { value: 'reception', label: 'Réception' },
    { value: 'storage_a', label: 'Stockage A' },
    { value: 'storage_b', label: 'Stockage B' },
    { value: 'storage_c', label: 'Stockage C' },
    { value: 'cold_storage', label: 'Stockage Froid' },
    { value: 'expedition', label: 'Expédition' },
  ];

  const storageTypes: { value: StorageType; icon: string; label: string; desc: string }[] = [
    { value: 'shelf', icon: '📦', label: 'Étagère', desc: 'Stockage standard' },
    { value: 'rack', icon: '🏗️', label: 'Rack', desc: 'Rack industriel' },
    { value: 'pallet', icon: '🪵', label: 'Palette', desc: 'Stockage palette' },
    { value: 'fridge', icon: '❄️', label: 'Frigo', desc: 'Réfrigéré +2°C' },
    { value: 'freezer', icon: '🧊', label: 'Congélateur', desc: 'Surgelé -18°C' },
  ];

  const handleCreate = () => {
    const newId = `sh-${Date.now()}`;
    const newLabel = label.trim() || `E-${shelves.length + 1}`;
    const newShelf: Shelf = {
      id: newId,
      label: newLabel,
      position: pos,
      capacity,
      currentLoad: 0,
      products: [],
      zone,
      storageType,
    };
    addShelf(newShelf);
    const typeLabel = storageTypes.find(t => t.value === storageType)?.label || storageType;
    addRealtimeLog(`📦 ${typeLabel} "${newLabel}" créé(e) en (${pos.x.toFixed(1)}, ${pos.z.toFixed(1)})`, 'complete');
    closeDialog();
  };

  return (
    <DialogBackdrop onClose={closeDialog}>
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-[420px] overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-700 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
            <Plus size={18} className="text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-dark-100">Créer un espace de stockage</h3>
            <p className="text-[10px] text-dark-400">Position: ({pos.x.toFixed(1)}, {pos.z.toFixed(1)})</p>
          </div>
        </div>
        <div className="p-5 space-y-4">
          {/* Storage Type Picker */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1.5 block">Type d'espace de stockage</label>
            <div className="grid grid-cols-5 gap-1.5">
              {storageTypes.map((st) => (
                <button
                  key={st.value}
                  onClick={() => setStorageType(st.value)}
                  className={`flex flex-col items-center gap-0.5 px-2 py-2 rounded-xl border transition-all ${
                    storageType === st.value
                      ? 'border-primary-500/60 bg-primary-500/15 shadow-lg shadow-primary-500/10'
                      : 'border-dark-600 hover:border-dark-500 hover:bg-dark-700/50'
                  }`}
                >
                  <span className="text-lg">{st.icon}</span>
                  <span className={`text-[9px] font-semibold ${storageType === st.value ? 'text-primary-300' : 'text-dark-300'}`}>
                    {st.label}
                  </span>
                  <span className="text-[7px] text-dark-500 leading-tight text-center">{st.desc}</span>
                </button>
              ))}
            </div>
          </div>
          {/* Name */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1 block">Nom</label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder={`E-${shelves.length + 1}`}
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:border-primary-500 focus:outline-none"
              autoFocus
            />
          </div>
          {/* Zone */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1 block">Zone</label>
            <div className="grid grid-cols-2 gap-1.5">
              {zones.map((z) => (
                <button
                  key={z.value}
                  onClick={() => setZone(z.value)}
                  className={`text-[10px] px-2.5 py-1.5 rounded-lg border transition-all ${
                    zone === z.value
                      ? 'bg-primary-500/20 text-primary-300 border-primary-500/40'
                      : 'text-dark-400 border-dark-600 hover:border-dark-500 hover:text-dark-200'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>
          </div>
          {/* Capacity */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1 block">Capacité (kg)</label>
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              min={50}
              max={5000}
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:border-primary-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="px-5 py-3 border-t border-dark-700 flex justify-end gap-2">
          <button onClick={closeDialog} className="px-3 py-1.5 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-700">
            Annuler
          </button>
          <button onClick={handleCreate} className="px-4 py-1.5 rounded-lg text-xs bg-emerald-500 text-white hover:bg-emerald-600 font-semibold flex items-center gap-1.5">
            <Plus size={12} />
            Créer
          </button>
        </div>
      </div>
    </DialogBackdrop>
  );
};

/* --- Create Supplier Dialog --- */
const CreateSupplierDialog: React.FC = () => {
  const { dialog, closeDialog, addSupplier, suppliers, addRealtimeLog } = useStore();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [rating, setRating] = useState(4.0);
  const [leadTime, setLeadTime] = useState(3);
  const [reliability, setReliability] = useState(90);

  if (dialog.type !== 'create-supplier') return null;

  const allCategories: { value: string; label: string; color: string }[] = [
    { value: 'beverages', label: 'Boissons', color: '#3b82f6' },
    { value: 'food', label: 'Alimentaire', color: '#f59e0b' },
    { value: 'dairy', label: 'Laitier', color: '#06b6d4' },
    { value: 'bakery', label: 'Boulangerie', color: '#f97316' },
    { value: 'cleaning', label: 'Nettoyage', color: '#8b5cf6' },
    { value: 'packaging', label: 'Emballage', color: '#ec4899' },
    { value: 'equipment', label: 'Équipement', color: '#64748b' },
  ];

  const toggleCategory = (cat: string) => {
    setCategories((prev) => prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]);
  };

  const handleCreate = () => {
    if (!name.trim()) return;
    const newSupplier: Supplier = {
      id: `s-${Date.now()}`,
      name: name.trim(),
      contact: contact.trim() || 'N/A',
      email: email.trim() || 'N/A',
      phone: phone.trim() || 'N/A',
      address: address.trim() || 'N/A',
      categories: categories as any,
      rating,
      leadTimeDays: leadTime,
      reliability,
      activeOrders: 0,
      totalOrders: 0,
      status: 'active',
    };
    addSupplier(newSupplier);
    addRealtimeLog(`🏢 Fournisseur "${name.trim()}" ajouté`, 'complete');
    closeDialog();
  };

  return (
    <DialogBackdrop onClose={closeDialog}>
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-[460px] max-h-[90vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-dark-700 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/20 flex items-center justify-center">
            <Truck size={18} className="text-cyan-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-dark-100">Ajouter un fournisseur</h3>
            <p className="text-[10px] text-dark-400">Fournisseurs actuels: {suppliers.length}</p>
          </div>
        </div>
        <div className="p-5 space-y-3">
          {/* Name */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1 block">Nom de l'entreprise *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: FraisProduits SAS"
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:border-cyan-500 focus:outline-none"
              autoFocus
            />
          </div>
          {/* Contact + Phone */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-dark-400 mb-1 block">Nom du contact</label>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Jean Dupont"
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-dark-400 mb-1 block">Téléphone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+33 1 23 45 67 89"
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
          {/* Email */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1 block">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contact@entreprise.fr"
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          {/* Address */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1 block">Adresse</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="12 Rue de l'Industrie, 75001 Paris"
              className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>
          {/* Categories */}
          <div>
            <label className="text-[11px] text-dark-400 mb-1.5 block">Catégories fournies</label>
            <div className="flex flex-wrap gap-1.5">
              {allCategories.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => toggleCategory(cat.value)}
                  className="text-[10px] px-2.5 py-1.5 rounded-lg border transition-all font-medium"
                  style={{
                    background: categories.includes(cat.value) ? `${cat.color}20` : 'transparent',
                    color: categories.includes(cat.value) ? cat.color : '#6b7280',
                    borderColor: categories.includes(cat.value) ? `${cat.color}50` : '#374151',
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
          {/* Rating + Lead Time + Reliability */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-dark-400 mb-1 block">Note /5</label>
              <input
                type="number"
                value={rating}
                onChange={(e) => setRating(Math.max(0, Math.min(5, parseFloat(e.target.value) || 0)))}
                min={0}
                max={5}
                step={0.1}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-dark-400 mb-1 block">Délai (jours)</label>
              <input
                type="number"
                value={leadTime}
                onChange={(e) => setLeadTime(Math.max(1, parseInt(e.target.value) || 1))}
                min={1}
                max={60}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-dark-400 mb-1 block">Fiabilité %</label>
              <input
                type="number"
                value={reliability}
                onChange={(e) => setReliability(Math.max(0, Math.min(100, parseInt(e.target.value) || 0)))}
                min={0}
                max={100}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-dark-700 flex justify-end gap-2">
          <button onClick={closeDialog} className="px-3 py-1.5 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-700">
            Annuler
          </button>
          <button
            onClick={handleCreate}
            disabled={!name.trim()}
            className="px-4 py-1.5 rounded-lg text-xs bg-cyan-500 text-white hover:bg-cyan-600 font-semibold flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={12} />
            Ajouter
          </button>
        </div>
      </div>
    </DialogBackdrop>
  );
};

/* --- Rename Shelf Dialog --- */
const RenameShelfDialog: React.FC = () => {
  const { dialog, closeDialog, renameShelf, shelves } = useStore();
  const shelf = shelves.find((s) => s.id === dialog.shelfId);
  const [name, setName] = useState(shelf?.label || '');

  useEffect(() => {
    if (shelf) setName(shelf.label);
  }, [shelf]);

  if (dialog.type !== 'rename-shelf' || !shelf) return null;

  const handleRename = () => {
    if (name.trim()) {
      renameShelf(shelf.id, name.trim());
      useStore.getState().addRealtimeLog(`✏️ Étagère renommée: ${shelf.label} → ${name.trim()}`, 'complete');
      closeDialog();
    }
  };

  return (
    <DialogBackdrop onClose={closeDialog}>
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-[340px] overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-700 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center">
            <Edit3 size={18} className="text-amber-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-dark-100">Renommer l'étagère</h3>
            <p className="text-[10px] text-dark-400">Étagère actuelle: {shelf.label}</p>
          </div>
        </div>
        <div className="p-5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nouveau nom"
            className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:border-primary-500 focus:outline-none"
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleRename()}
          />
        </div>
        <div className="px-5 py-3 border-t border-dark-700 flex justify-end gap-2">
          <button onClick={closeDialog} className="px-3 py-1.5 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-700">
            Annuler
          </button>
          <button onClick={handleRename} className="px-4 py-1.5 rounded-lg text-xs bg-amber-500 text-white hover:bg-amber-600 font-semibold">
            Renommer
          </button>
        </div>
      </div>
    </DialogBackdrop>
  );
};

/* --- Move Shelf Dialog --- */
const MoveShelfDialog: React.FC = () => {
  const { dialog, closeDialog, updateShelfPosition, shelves, addRealtimeLog } = useStore();
  const shelf = shelves.find((s) => s.id === dialog.shelfId);
  const [x, setX] = useState(shelf?.position.x || 0);
  const [z, setZ] = useState(shelf?.position.z || 0);

  useEffect(() => {
    if (shelf) { setX(shelf.position.x); setZ(shelf.position.z); }
  }, [shelf]);

  if (dialog.type !== 'move-shelf' || !shelf) return null;

  const handleMove = () => {
    updateShelfPosition(shelf.id, { x, y: 0, z });
    addRealtimeLog(`📦 Étagère ${shelf.label} déplacée vers (${x.toFixed(1)}, ${z.toFixed(1)})`, 'complete');
    closeDialog();
  };

  return (
    <DialogBackdrop onClose={closeDialog}>
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-[380px] overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-700 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/20 flex items-center justify-center">
            <ArrowLeftRight size={18} className="text-blue-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-dark-100">Déplacer l'étagère</h3>
            <p className="text-[10px] text-dark-400">{shelf.label} - Position actuelle: ({shelf.position.x.toFixed(1)}, {shelf.position.z.toFixed(1)})</p>
          </div>
        </div>
        <div className="p-5 space-y-4">
          {/* Visual position grid */}
          <div className="relative h-[160px] bg-dark-900 rounded-xl border border-dark-700 overflow-hidden">
            <div className="absolute inset-0 grid grid-cols-8 grid-rows-5 opacity-20">
              {Array.from({ length: 40 }).map((_, i) => (
                <div key={i} className="border border-dark-700" />
              ))}
            </div>
            {/* Current position marker */}
            <div
              className="absolute w-8 h-8 rounded-lg bg-blue-500/40 border-2 border-blue-500 flex items-center justify-center transform -translate-x-1/2 -translate-y-1/2 transition-all duration-200"
              style={{
                left: `${((x + 18) / 36) * 100}%`,
                top: `${((z + 12) / 24) * 100}%`,
              }}
            >
              <Box size={12} className="text-blue-300" />
            </div>
            {/* Other shelves */}
            {shelves.filter((s) => s.id !== shelf.id).map((s) => (
              <div
                key={s.id}
                className="absolute w-3 h-3 rounded bg-dark-500/60 transform -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${((s.position.x + 18) / 36) * 100}%`,
                  top: `${((s.position.z + 12) / 24) * 100}%`,
                }}
                title={s.label}
              />
            ))}
            <p className="absolute bottom-1 right-2 text-[8px] text-dark-500">Cliquer pour déplacer</p>
            {/* Click to set position */}
            <div
              className="absolute inset-0 cursor-crosshair"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = (e.clientX - rect.left) / rect.width;
                const relZ = (e.clientY - rect.top) / rect.height;
                setX(Math.round((relX * 36 - 18) * 2) / 2);
                setZ(Math.round((relZ * 24 - 12) * 2) / 2);
              }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-dark-400 mb-1 block">Position X</label>
              <input
                type="number"
                value={x}
                onChange={(e) => setX(Number(e.target.value))}
                step={0.5}
                min={-18}
                max={18}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:border-primary-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] text-dark-400 mb-1 block">Position Z</label>
              <input
                type="number"
                value={z}
                onChange={(e) => setZ(Number(e.target.value))}
                step={0.5}
                min={-12}
                max={12}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-3 py-2 text-sm text-dark-100 focus:border-primary-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
        <div className="px-5 py-3 border-t border-dark-700 flex justify-end gap-2">
          <button onClick={closeDialog} className="px-3 py-1.5 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-700">
            Annuler
          </button>
          <button onClick={handleMove} className="px-4 py-1.5 rounded-lg text-xs bg-blue-500 text-white hover:bg-blue-600 font-semibold flex items-center gap-1.5">
            <ArrowLeftRight size={12} />
            Déplacer
          </button>
        </div>
      </div>
    </DialogBackdrop>
  );
};

/* --- Place Product on Shelf Dialog --- */
const PlaceProductDialog: React.FC = () => {
  const { dialog, closeDialog, products, shelves, placeProduct, addRealtimeLog, productPlacements } = useStore();
  const shelf = shelves.find((s) => s.id === dialog.shelfId);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState(0);

  if (dialog.type !== 'place-product' || !shelf) return null;

  const availableProducts = products.filter(
    (p) => !shelf.products.includes(p.id) && p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const occupiedSlots = productPlacements
    .filter((pl) => pl.shelfId === shelf.id)
    .map((pl) => `${pl.level}-${pl.slot}`);

  const handlePlace = (productId: string) => {
    // Find first free slot if current one is occupied
    let level = selectedLevel;
    let slot = selectedSlot;
    if (occupiedSlots.includes(`${level}-${slot}`)) {
      // Auto-find a free slot
      for (let l = 0; l < 3; l++) {
        for (let s = 0; s < 3; s++) {
          if (!occupiedSlots.includes(`${l}-${s}`)) {
            level = l;
            slot = s;
            break;
          }
        }
        if (!occupiedSlots.includes(`${level}-${slot}`)) break;
      }
    }
    placeProduct({ productId, shelfId: shelf.id, level, slot });
    const product = products.find((p) => p.id === productId);
    addRealtimeLog(
      `📍 ${product?.name} placé sur ${shelf.label} (Niv.${level + 1}, Pos.${slot + 1})`,
      'complete'
    );
    closeDialog();
  };

  return (
    <DialogBackdrop onClose={closeDialog}>
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-[420px] max-h-[600px] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-700 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
            <Package size={18} className="text-emerald-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-dark-100">Placer un produit</h3>
            <p className="text-[10px] text-dark-400">Étagère: {shelf.label} · {shelf.products.length} produits</p>
          </div>
        </div>

        {/* Shelf visual with levels */}
        <div className="px-5 py-3 border-b border-dark-700/50">
          <p className="text-[10px] text-dark-400 mb-2">Choisir l'emplacement:</p>
          <div className="flex gap-1">
            {[2, 1, 0].map((level) => (
              <div key={level} className="flex-1">
                <p className="text-[9px] text-dark-500 text-center mb-1">Niv. {level + 1}</p>
                <div className="flex gap-0.5">
                  {[0, 1, 2].map((slot) => {
                    const isOccupied = occupiedSlots.includes(`${level}-${slot}`);
                    const isSelected = selectedLevel === level && selectedSlot === slot;
                    const placedProduct = productPlacements.find(
                      (pl) => pl.shelfId === shelf.id && pl.level === level && pl.slot === slot
                    );
                    const productOnSlot = placedProduct
                      ? products.find((p) => p.id === placedProduct.productId)
                      : null;
                    return (
                      <button
                        key={slot}
                        onClick={() => { setSelectedLevel(level); setSelectedSlot(slot); }}
                        className={`flex-1 h-10 rounded-lg border text-[8px] flex flex-col items-center justify-center transition-all ${
                          isSelected
                            ? 'bg-primary-500/30 border-primary-500/60 text-primary-300'
                            : isOccupied
                            ? 'bg-dark-600/50 border-dark-500/50 text-dark-400'
                            : 'bg-dark-700/50 border-dark-600 text-dark-500 hover:border-primary-500/30'
                        }`}
                        title={productOnSlot ? productOnSlot.name : `Libre (Niv.${level + 1}, Pos.${slot + 1})`}
                      >
                        {isOccupied ? (
                          <div
                            className="w-3 h-3 rounded-sm"
                            style={{ background: categoryColors[productOnSlot?.category || ''] || '#64748b' }}
                          />
                        ) : (
                          <Plus size={8} />
                        )}
                        <span className="mt-0.5">{slot + 1}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="px-5 py-2 border-b border-dark-700/50">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dark-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Chercher un produit..."
              className="w-full bg-dark-700 border border-dark-600 rounded-lg pl-8 pr-3 py-2 text-xs text-dark-100 placeholder-dark-500 focus:border-primary-500 focus:outline-none"
              autoFocus
            />
          </div>
        </div>

        {/* Product list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
          {availableProducts.length === 0 ? (
            <p className="text-center text-dark-500 text-xs py-4">
              {searchTerm ? 'Aucun produit trouvé' : 'Tous les produits sont déjà sur cette étagère'}
            </p>
          ) : (
            availableProducts.map((product) => {
              const fill = product.quantity / product.maxCapacity;
              return (
                <button
                  key={product.id}
                  onClick={() => handlePlace(product.id)}
                  className="w-full bg-dark-700/50 rounded-xl p-3 border border-dark-600/50 hover:border-emerald-500/30 transition-colors text-left flex items-center gap-3"
                >
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: `${categoryColors[product.category]}20` }}
                  >
                    <Package size={14} style={{ color: categoryColors[product.category] }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-dark-100 truncate">{product.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-dark-400">{product.sku}</span>
                      <span className="text-[10px] text-dark-500">·</span>
                      <span className={`text-[10px] font-bold ${
                        product.status === 'critical' ? 'text-red-400' :
                        product.status === 'low' ? 'text-amber-400' :
                        'text-emerald-400'
                      }`}>{product.quantity} {product.unit}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="w-12 bg-dark-600 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          fill < 0.2 ? 'bg-red-500' : fill < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, fill * 100)}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-emerald-400">
                      → Niv.{selectedLevel + 1} Pos.{selectedSlot + 1}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 border-t border-dark-700">
          <button onClick={closeDialog} className="w-full px-3 py-1.5 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-700 text-center">
            Fermer
          </button>
        </div>
      </div>
    </DialogBackdrop>
  );
};

/* --- Confirm Delete Shelf Dialog --- */
const ConfirmDeleteDialog: React.FC = () => {
  const { dialog, closeDialog, removeShelf, shelves, addRealtimeLog } = useStore();
  const shelf = shelves.find((s) => s.id === dialog.shelfId);

  if (dialog.type !== 'confirm-delete' || !shelf) return null;

  const handleDelete = () => {
    const label = shelf.label;
    removeShelf(shelf.id);
    addRealtimeLog(`🗑️ Étagère "${label}" supprimée`, 'consumption');
    closeDialog();
  };

  return (
    <DialogBackdrop onClose={closeDialog}>
      <div className="bg-dark-800 border border-dark-600 rounded-2xl shadow-2xl w-[360px] overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-700 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-500/20 flex items-center justify-center">
            <Trash2 size={18} className="text-red-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-dark-100">Supprimer l'étagère</h3>
            <p className="text-[10px] text-dark-400">{shelf.label} · {shelf.products.length} produits</p>
          </div>
        </div>
        <div className="p-5">
          <p className="text-xs text-dark-300 mb-2">
            Êtes-vous sûr de vouloir supprimer l'étagère <span className="font-bold text-dark-100">{shelf.label}</span> ?
          </p>
          {shelf.products.length > 0 && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-[11px] text-red-300">
              <AlertTriangle size={12} className="inline mr-1" />
              Attention: {shelf.products.length} produit(s) sur cette étagère seront dissociés.
            </div>
          )}
        </div>
        <div className="px-5 py-3 border-t border-dark-700 flex justify-end gap-2">
          <button onClick={closeDialog} className="px-3 py-1.5 rounded-lg text-xs text-dark-400 hover:text-dark-200 hover:bg-dark-700">
            Annuler
          </button>
          <button onClick={handleDelete} className="px-4 py-1.5 rounded-lg text-xs bg-red-500 text-white hover:bg-red-600 font-semibold flex items-center gap-1.5">
            <Trash2 size={12} />
            Supprimer
          </button>
        </div>
      </div>
    </DialogBackdrop>
  );
};

/* ==============================================================================
   ==================== MAIN UNIFIED WAREHOUSE COMPONENT ====================
   ============================================================================== */

const UnifiedWarehouse: React.FC = () => {
  const { activePanel, selectedProduct, contextMenu, closeContextMenu } = useStore();

  return (
    <div
      className="relative w-full h-full"
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => { if (contextMenu.visible) closeContextMenu(); }}
    >
      {/* Full-screen 3D Canvas */}
      <Canvas shadows className="w-full h-full">
        <Suspense fallback={null}>
          <WarehouseScene3D />
        </Suspense>
      </Canvas>

      {/* Overlay UI */}
      <TopToolbar />

      {/* Left Panels */}
      <DashboardPanel />
      <StockPanel />
      <OrdersPanel />
      <SuppliersPanel />
      <PredictionsPanel />
      <AnomaliesPanel />
      <NotificationsPanel />

      {/* Right Panel - Product Detail */}
      <ProductDetailPanel />

      {/* Bottom overlays */}
      <ActivityFeed />
      {activePanel === 'none' && !selectedProduct && <Legend />}

      {/* Context Menu */}
      <ContextMenu />

      {/* Dialogs */}
      <CreateShelfDialog />
      <CreateSupplierDialog />
      <RenameShelfDialog />
      <MoveShelfDialog />
      <PlaceProductDialog />
      <ConfirmDeleteDialog />

      {/* Hand Tracking Controller */}
      <HandTrackingController />
    </div>
  );
};

export default UnifiedWarehouse;

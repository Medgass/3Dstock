import React, { Suspense, useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  OrbitControls,
  PerspectiveCamera,
  Text,
  Html,
  Grid,
  Line,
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
  Zap,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  Package,
} from 'lucide-react';
import { Product, Shelf, RobotMission } from '../../types';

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

/* ==================== FLOOR ==================== */
const Floor: React.FC = () => {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial color="#1a1f2e" />
      </mesh>
      <Grid
        args={[30, 20]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#1e293b"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#334155"
        position={[0, 0.01, 0]}
        fadeDistance={25}
      />
      {/* Zone markers */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10, 0.02, 0]}>
        <planeGeometry args={[4, 8]} />
        <meshStandardMaterial color="#22c55e" transparent opacity={0.08} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.02, 0]}>
        <planeGeometry args={[4, 8]} />
        <meshStandardMaterial color="#3b82f6" transparent opacity={0.08} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6, 0.02, -7]}>
        <planeGeometry args={[3, 3]} />
        <meshStandardMaterial color="#f59e0b" transparent opacity={0.08} />
      </mesh>
    </group>
  );
};

/* ==================== PRODUCT BOX (individual product on shelf) ==================== */
interface ProductBoxProps {
  product: Product;
  position: [number, number, number];
  shelfCapacity: number;
}

const ProductBox: React.FC<ProductBoxProps> = ({ product, position, shelfCapacity }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const scaleRef = useRef(1);
  const prevQuantityRef = useRef(product.quantity);
  const flashRef = useRef(0);
  const [hovered, setHovered] = useState(false);

  const fillRatio = Math.min(1, product.quantity / product.maxCapacity);
  const boxHeight = Math.max(0.05, fillRatio * 0.35);
  const color = categoryColors[product.category] || '#64748b';

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    // Detect quantity changes and trigger flash
    if (product.quantity !== prevQuantityRef.current) {
      flashRef.current = 1;
      prevQuantityRef.current = product.quantity;
    }

    // Flash decay
    if (flashRef.current > 0) {
      flashRef.current = Math.max(0, flashRef.current - delta * 2);
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = flashRef.current * 0.8;
    }

    // Scale animation for fill changes
    const targetScale = product.quantity === 0 ? 0.01 : 1;
    scaleRef.current += (targetScale - scaleRef.current) * delta * 3;
    meshRef.current.scale.y = scaleRef.current;

    // Subtle breathing for low stock
    if (product.status === 'critical' || product.status === 'out_of_stock') {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.05 + 1;
      meshRef.current.scale.x = pulse;
      meshRef.current.scale.z = pulse;
    }
  });

  const statusGlow = product.status === 'critical' ? '#ef4444' :
    product.status === 'low' ? '#f59e0b' :
    product.status === 'overstock' ? '#a855f7' : color;

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        castShadow
        position={[0, boxHeight / 2, 0]}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[0.18, boxHeight, 0.22]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={product.quantity === 0 ? 0.15 : 0.85}
          emissive={statusGlow}
          emissiveIntensity={0}
        />
      </mesh>

      {/* Fill level mini-bar */}
      <mesh position={[0, boxHeight + 0.02, 0.12]}>
        <boxGeometry args={[0.16, 0.015, 0.005]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-0.08 + (fillRatio * 0.08), boxHeight + 0.02, 0.125]}>
        <boxGeometry args={[Math.max(0.01, fillRatio * 0.16), 0.015, 0.005]} />
        <meshStandardMaterial
          color={fillRatio < 0.2 ? '#ef4444' : fillRatio < 0.5 ? '#f59e0b' : '#22c55e'}
        />
      </mesh>

      {/* Status indicator */}
      {(product.status === 'critical' || product.status === 'out_of_stock') && (
        <mesh position={[0, boxHeight + 0.08, 0]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial
            color="#ef4444"
            emissive="#ef4444"
            emissiveIntensity={0.8}
          />
        </mesh>
      )}

      {/* Hover info */}
      {hovered && (
        <Html position={[0, boxHeight + 0.25, 0]} center>
          <div className="bg-dark-800/95 border border-dark-600 rounded-lg px-3 py-2 text-xs whitespace-nowrap shadow-2xl backdrop-blur-sm">
            <p className="font-semibold text-dark-100">{product.name}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-dark-400">Stock:</span>
              <span className={`font-bold ${
                product.status === 'critical' ? 'text-red-400' :
                product.status === 'low' ? 'text-amber-400' :
                product.status === 'overstock' ? 'text-purple-400' :
                'text-emerald-400'
              }`}>
                {product.quantity} {product.unit}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-dark-400">Capacité:</span>
              <span className="text-dark-300">{Math.round(fillRatio * 100)}%</span>
            </div>
            <div className="w-full bg-dark-700 rounded-full h-1 mt-1">
              <div
                className={`h-1 rounded-full transition-all ${
                  fillRatio < 0.2 ? 'bg-red-500' : fillRatio < 0.5 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${fillRatio * 100}%` }}
              />
            </div>
          </div>
        </Html>
      )}
    </group>
  );
};

/* ==================== SHELF (linked to real products) ==================== */
interface ShelfProps {
  shelf: Shelf;
  products: Product[];
  selected: boolean;
  hasActiveEvent: boolean;
  onClick: () => void;
}

const ShelfUnit: React.FC<ShelfProps> = ({ shelf, products, selected, hasActiveEvent, onClick }) => {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  // Compute real fill level from products
  const fillLevel = useMemo(() => {
    if (products.length === 0) return 0;
    const totalQuantity = products.reduce(
      (sum, p) => sum + (p.quantity / p.maxCapacity),
      0
    );
    return Math.min(1, totalQuantity / products.length);
  }, [products]);

  const fillColor = useMemo(() => {
    if (fillLevel < 0.2) return '#ef4444';
    if (fillLevel < 0.5) return '#f59e0b';
    return '#22c55e';
  }, [fillLevel]);

  const position: [number, number, number] = [shelf.position.x, shelf.position.y, shelf.position.z];

  return (
    <group
      ref={meshRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Shelf frame - uprights */}
      {[-0.45, 0.45].map((x, i) =>
        [-0.35, 0.35].map((z, j) => (
          <mesh key={`upright-${i}-${j}`} position={[x, 1, z]} castShadow>
            <boxGeometry args={[0.05, 2, 0.05]} />
            <meshStandardMaterial color={selected ? '#3b82f6' : '#475569'} />
          </mesh>
        ))
      )}

      {/* Shelves (3 levels) */}
      {[0.3, 1.0, 1.7].map((y, i) => (
        <mesh key={`shelf-${i}`} position={[0, y, 0]} castShadow>
          <boxGeometry args={[1, 0.04, 0.8]} />
          <meshStandardMaterial color={selected ? '#60a5fa' : '#64748b'} />
        </mesh>
      ))}

      {/* Real product boxes on shelves */}
      {products.map((product, pIdx) => {
        const level = Math.min(2, pIdx);
        const shelfY = [0.34, 1.04, 1.74][level];
        const xOffset = -0.25 + (pIdx % 3) * 0.25;
        return (
          <ProductBox
            key={product.id}
            product={product}
            position={[xOffset, shelfY, 0]}
            shelfCapacity={shelf.capacity}
          />
        );
      })}

      {/* Label */}
      <Text
        position={[0, 2.3, 0]}
        fontSize={0.2}
        color={selected ? '#60a5fa' : '#94a3b8'}
        anchorX="center"
        anchorY="middle"
      >
        {shelf.label}
      </Text>

      {/* Fill bar under label */}
      <mesh position={[0, 2.15, 0]}>
        <boxGeometry args={[0.6, 0.04, 0.02]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-0.3 + (fillLevel * 0.3), 2.15, 0.01]}>
        <boxGeometry args={[Math.max(0.01, fillLevel * 0.6), 0.04, 0.02]} />
        <meshStandardMaterial color={fillColor} emissive={fillColor} emissiveIntensity={0.3} />
      </mesh>

      {/* Active event glow ring */}
      {hasActiveEvent && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.7, 0.85, 32]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={0.6}
            transparent
            opacity={0.6}
          />
        </mesh>
      )}

      {/* Selection glow */}
      {(selected || hovered) && (
        <mesh position={[0, 1, 0]}>
          <boxGeometry args={[1.2, 2.2, 1]} />
          <meshStandardMaterial
            color={selected ? '#3b82f6' : '#60a5fa'}
            transparent
            opacity={0.08}
            wireframe
          />
        </mesh>
      )}

      {/* Hover info */}
      {hovered && (
        <Html position={[0, 2.8, 0]} center>
          <div className="bg-dark-800/95 border border-dark-600 rounded-lg px-3 py-2 text-xs whitespace-nowrap shadow-2xl backdrop-blur-sm">
            <p className="font-semibold text-dark-100">Étagère {shelf.label}</p>
            <p className="text-dark-400">
              Remplissage: <span className={`font-bold ${fillLevel < 0.3 ? 'text-red-400' : fillLevel < 0.6 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {Math.round(fillLevel * 100)}%
              </span>
            </p>
            <p className="text-dark-400">Produits: {products.length}</p>
            {products.map((p) => (
              <div key={p.id} className="flex items-center gap-1 mt-0.5">
                <div className="w-2 h-2 rounded-sm" style={{ background: categoryColors[p.category] }} />
                <span className="text-dark-300 text-[10px]">{p.name}: {p.quantity} {p.unit}</span>
              </div>
            ))}
          </div>
        </Html>
      )}
    </group>
  );
};

/* ==================== FLOATING QUANTITY CHANGE INDICATOR ==================== */
interface FloatingIndicatorProps {
  position: [number, number, number];
  value: number;
}

const FloatingIndicator: React.FC<FloatingIndicatorProps> = ({ position, value }) => {
  const groupRef = useRef<THREE.Group>(null);
  const lifeRef = useRef(0);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    lifeRef.current += delta;
    groupRef.current.position.y += delta * 0.8;
  });

  const isPositive = value > 0;

  return (
    <group ref={groupRef} position={position}>
      <Text
        fontSize={0.22}
        color={isPositive ? '#22c55e' : '#ef4444'}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.01}
        outlineColor="#000000"
      >
        {isPositive ? '+' : ''}{value}
      </Text>
    </group>
  );
};

/* ==================== ROBOT ==================== */
interface RobotModelProps {
  position: [number, number, number];
  target?: [number, number, number];
  name: string;
  status: string;
  battery: number;
  selected: boolean;
  animating: boolean;
  hasCargo: boolean;
  mission?: RobotMission;
  onClick: () => void;
}

const RobotModel: React.FC<RobotModelProps> = ({
  position,
  target,
  name,
  status,
  battery,
  selected,
  animating,
  hasCargo,
  mission,
  onClick,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const currentPos = useRef(new THREE.Vector3(...position));
  const wheelRotation = useRef(0);

  const statusColor = useMemo(() => {
    switch (status) {
      case 'picking':
      case 'moving':
        return '#22c55e';
      case 'delivering':
        return '#3b82f6';
      case 'charging':
        return '#f59e0b';
      case 'idle':
        return '#64748b';
      case 'maintenance':
        return '#ef4444';
      default:
        return '#64748b';
    }
  }, [status]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    if (animating && target && status !== 'idle' && status !== 'charging') {
      const targetVec = new THREE.Vector3(...target);
      const direction = targetVec.clone().sub(currentPos.current);
      const distance = direction.length();

      if (distance > 0.1) {
        direction.normalize();
        currentPos.current.add(direction.multiplyScalar(Math.min(0.008, distance)));
        groupRef.current.position.copy(currentPos.current);

        // Rotate to face direction
        const angle = Math.atan2(direction.x, direction.z);
        groupRef.current.rotation.y += (angle - groupRef.current.rotation.y) * 0.05;

        wheelRotation.current += delta * 8;
      } else {
        currentPos.current.set(...position);
      }
    }

    // Floating animation for active robots
    if (status !== 'idle' && status !== 'charging') {
      groupRef.current.position.y =
        currentPos.current.y + Math.sin(state.clock.elapsedTime * 2) * 0.03;
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Robot body */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.6, 0.25, 0.5]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Robot top */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[0.4, 0.15, 0.35]} />
        <meshStandardMaterial color={statusColor} metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Sensor */}
      <mesh position={[0.22, 0.4, 0]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial
          color={statusColor}
          emissive={statusColor}
          emissiveIntensity={status !== 'idle' ? 0.8 : 0.2}
        />
      </mesh>

      {/* Wheels */}
      {[
        [-0.25, 0.08, 0.25],
        [-0.25, 0.08, -0.25],
        [0.25, 0.08, 0.25],
        [0.25, 0.08, -0.25],
      ].map((pos, i) => (
        <mesh key={`wheel-${i}`} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.06, 0.06, 0.04, 16]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      ))}

      {/* Cargo on top when carrying */}
      {hasCargo && (
        <group position={[0, 0.55, 0]}>
          <mesh>
            <boxGeometry args={[0.35, 0.15, 0.3]} />
            <meshStandardMaterial color="#f59e0b" transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={1}
            />
          </mesh>
        </group>
      )}

      {/* Battery indicator */}
      <mesh position={[0, 0.55 + (hasCargo ? 0.3 : 0), 0.2]}>
        <boxGeometry args={[0.4, 0.03, 0.01]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-0.2 + (battery / 100) * 0.2, 0.55 + (hasCargo ? 0.3 : 0), 0.21]}>
        <boxGeometry args={[Math.max(0.01, (battery / 100) * 0.4), 0.03, 0.01]} />
        <meshStandardMaterial
          color={battery < 20 ? '#ef4444' : battery < 50 ? '#f59e0b' : '#22c55e'}
          emissive={battery < 20 ? '#ef4444' : '#000'}
          emissiveIntensity={battery < 20 ? 0.5 : 0}
        />
      </mesh>

      {/* Path trail when moving */}
      {(status === 'moving' || status === 'picking' || status === 'delivering') && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.35, 0.4, 32]} />
          <meshStandardMaterial
            color={statusColor}
            emissive={statusColor}
            emissiveIntensity={0.3}
            transparent
            opacity={0.4}
          />
        </mesh>
      )}

      {/* Selection ring */}
      {(selected || hovered) && (
        <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.4, 0.5, 32]} />
          <meshStandardMaterial
            color={selected ? '#3b82f6' : '#60a5fa'}
            transparent
            opacity={0.5}
          />
        </mesh>
      )}

      {/* Name label */}
      <Text
        position={[0, 0.75 + (hasCargo ? 0.3 : 0), 0]}
        fontSize={0.12}
        color={selected ? '#60a5fa' : '#94a3b8'}
        anchorX="center"
        anchorY="middle"
      >
        {name}
      </Text>

      {/* Mission status when active */}
      {mission && mission.status !== 'completed' && (
        <Html position={[0, 1.1 + (hasCargo ? 0.3 : 0), 0]} center>
          <div className="bg-amber-500/20 border border-amber-500/50 rounded px-2 py-0.5 text-[9px] whitespace-nowrap font-medium text-amber-300 animate-pulse">
            {mission.status === 'navigating' && 'En route'}
            {mission.status === 'picking' && 'Picking'}
            {mission.status === 'carrying' && 'Transport'}
            {mission.status === 'delivering' && 'Livraison'}
            {' - '}{mission.productName}
          </div>
        </Html>
      )}

      {/* Hover info */}
      {hovered && (
        <Html position={[0, 1.4 + (hasCargo ? 0.3 : 0), 0]} center>
          <div className="bg-dark-800/95 border border-dark-600 rounded-lg px-3 py-2 text-xs whitespace-nowrap shadow-2xl backdrop-blur-sm">
            <p className="font-semibold text-dark-100">{name}</p>
            <p className="text-dark-400">Status: <span style={{ color: statusColor }}>{status}</span></p>
            <p className="text-dark-400">Batterie: <span className={battery < 30 ? 'text-red-400' : 'text-emerald-400'}>{battery}%</span></p>
            {mission && <p className="text-amber-400 mt-1 text-[10px]">Mission: {mission.type} — {mission.productName}</p>}
          </div>
        </Html>
      )}
    </group>
  );
};

/* ==================== TRUCK ==================== */
interface TruckProps {
  position: [number, number, number];
  label: string;
  color: string;
}

const Truck: React.FC<TruckProps> = ({ position, label, color }) => {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.5, 0.8, 1]} />
        <meshStandardMaterial color={color} metalness={0.3} roughness={0.6} />
      </mesh>
      <mesh position={[0.9, 0.6, 0]} castShadow>
        <boxGeometry args={[0.5, 0.6, 0.9]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
      </mesh>
      {[
        [-0.4, 0.12, 0.5],
        [-0.4, 0.12, -0.5],
        [0.5, 0.12, 0.5],
        [0.5, 0.12, -0.5],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <cylinderGeometry args={[0.12, 0.12, 0.08, 16]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      ))}
      <Text
        position={[0, 1.2, 0]}
        fontSize={0.15}
        color="#94a3b8"
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  );
};

/* ==================== ZONE LABELS ==================== */
const ZoneLabels: React.FC = () => (
  <group>
    <Text position={[-10, 0.1, -5]} fontSize={0.3} color="#22c55e" rotation={[-Math.PI / 2, 0, 0]}>
      RÉCEPTION
    </Text>
    <Text position={[12, 0.1, -5]} fontSize={0.3} color="#3b82f6" rotation={[-Math.PI / 2, 0, 0]}>
      EXPÉDITION
    </Text>
    <Text position={[-6, 0.1, -8.5]} fontSize={0.2} color="#f59e0b" rotation={[-Math.PI / 2, 0, 0]}>
      CHARGE
    </Text>
    <Text position={[0, 0.1, -5]} fontSize={0.25} color="#475569" rotation={[-Math.PI / 2, 0, 0]}>
      ZONE STOCKAGE
    </Text>
  </group>
);

/* ==================== WALLS ==================== */
const Walls: React.FC = () => (
  <group>
    <mesh position={[0, 2, -10]} receiveShadow>
      <boxGeometry args={[30, 4, 0.1]} />
      <meshStandardMaterial color="#0f172a" transparent opacity={0.5} />
    </mesh>
    <mesh position={[-15, 2, 0]} receiveShadow>
      <boxGeometry args={[0.1, 4, 20]} />
      <meshStandardMaterial color="#0f172a" transparent opacity={0.3} />
    </mesh>
    <mesh position={[15, 2, 0]} receiveShadow>
      <boxGeometry args={[0.1, 4, 20]} />
      <meshStandardMaterial color="#0f172a" transparent opacity={0.3} />
    </mesh>
  </group>
);

/* ==================== PATH INDICATORS ==================== */
const PathLine: React.FC<{ from: THREE.Vector3; to: THREE.Vector3; color: string }> = ({
  from,
  to,
  color,
}) => {
  const points = useMemo(() => {
    const mid = new THREE.Vector3().lerpVectors(from, to, 0.5);
    mid.y = 0.05;
    return [
      new THREE.Vector3(from.x, 0.05, from.z),
      mid,
      new THREE.Vector3(to.x, 0.05, to.z),
    ];
  }, [from, to]);

  return (
    <Line points={points} color={color} transparent opacity={0.3} lineWidth={1} />
  );
};

/* ==================== REAL-TIME SIMULATION ENGINE ==================== */
const SimulationEngine: React.FC = () => {
  const {
    products,
    shelves,
    robots,
    simulationRunning,
    simulationSpeed,
    updateProductQuantity,
    addStockMovement,
    addStockEvent3D,
    removeStockEvent3D,
    addRobotMission,
    updateRobotMission,
    completeRobotMission,
    updateRobotStatus,
  } = useStore();

  const addRealtimeLog = useStore((s) => s.addRealtimeLog);
  const lastTickRef = useRef(0);

  useFrame((state) => {
    if (!simulationRunning) return;

    const now = state.clock.elapsedTime;

    // Stock movement every 4s adjusted by speed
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

      const newQuantity = Math.max(0, Math.min(
        product.maxCapacity,
        product.quantity + changeAmount
      ));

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

      setTimeout(() => {
        removeStockEvent3D(eventId);
      }, 3000);

      // Assign robot mission for picks
      if (!isRestock && Math.random() < 0.6) {
        const idleRobot = robots.find(
          (r) => r.status === 'idle' || r.status === 'moving'
        );
        if (idleRobot) {
          const missionId = `mis-${Date.now()}`;
          updateRobotStatus(idleRobot.id, 'picking');

          addRobotMission({
            id: missionId,
            robotId: idleRobot.id,
            type: 'pick',
            toShelfId: shelf.id,
            productId: product.id,
            productName: product.name,
            quantity: Math.abs(changeAmount),
            status: 'navigating',
            progress: 0,
          });

          addRealtimeLog(
            `🤖 ${idleRobot.name} → ${shelf.label} (picking ${product.name})`,
            'robot'
          );

          setTimeout(() => {
            updateRobotMission(missionId, { status: 'picking', progress: 50 });
          }, 2000 / simulationSpeed);

          setTimeout(() => {
            updateRobotMission(missionId, { status: 'carrying', progress: 75 });
            updateRobotStatus(idleRobot.id, 'delivering');
          }, 4000 / simulationSpeed);

          setTimeout(() => {
            completeRobotMission(missionId);
            updateRobotStatus(idleRobot.id, 'idle');
            addRealtimeLog(
              `✅ ${idleRobot.name} mission terminée (${product.name})`,
              'complete'
            );
          }, 6000 / simulationSpeed);
        }
      }
    }
  });

  return null;
};

/* ==================== MAIN SCENE ==================== */
const WarehouseScene: React.FC = () => {
  const {
    shelves,
    robots,
    products,
    selectedShelf,
    selectedRobot,
    setSelectedShelf,
    setSelectedRobot,
    warehouseAnimating,
    simulationRunning,
    simulationSpeed,
    toggleSimulation,
    setSimulationSpeed,
    stockEvents3D,
    robotMissions,
    realtimeLog,
    syncShelvesWithProducts,
  } = useStore();

  // Sync shelves on mount
  useEffect(() => {
    syncShelvesWithProducts();
  }, [syncShelvesWithProducts]);

  const getShelfProducts = useCallback(
    (shelf: Shelf) => products.filter((p) => shelf.products.includes(p.id)),
    [products]
  );

  const shelfHasEvent = useCallback(
    (shelfId: string) => stockEvents3D.some((e) => e.shelfId === shelfId && e.status !== 'completed'),
    [stockEvents3D]
  );

  const getRobotMission = useCallback(
    (robotId: string) => robotMissions.find((m) => m.robotId === robotId && m.status !== 'completed'),
    [robotMissions]
  );

  // Floating indicators
  const floatingIndicators = useMemo(
    () =>
      stockEvents3D
        .filter((e) => e.status === 'in_progress')
        .map((e) => ({
          id: e.id,
          position: [e.position.x, 2.5, e.position.z] as [number, number, number],
          value: e.quantity,
          productName: e.productName,
        })),
    [stockEvents3D]
  );

  // Summary stats
  const totalStock = useMemo(() => products.reduce((s, p) => s + p.quantity, 0), [products]);
  const criticalCount = useMemo(
    () => products.filter((p) => p.status === 'critical' || p.status === 'out_of_stock').length,
    [products]
  );
  const activeRobots = robots.filter((r) => r.status !== 'idle' && r.status !== 'charging').length;
  const activeMissions = robotMissions.filter((m) => m.status !== 'completed').length;

  return (
    <div className="h-full flex flex-col gap-3 animate-fade-in">
      {/* Controls Bar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-dark-200 flex items-center gap-2">
            <Eye size={16} />
            Vue 3D Temps Réel
          </h3>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
            simulationRunning
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'bg-red-500/20 text-red-400 border border-red-500/30'
          }`}>
            {simulationRunning ? '● LIVE' : '○ PAUSE'}
          </span>
        </div>

        {/* Stats bar */}
        <div className="flex items-center gap-3 text-[10px]">
          <div className="flex items-center gap-1 text-dark-400">
            <Package size={12} />
            <span>{totalStock} unités</span>
          </div>
          {criticalCount > 0 && (
            <div className="flex items-center gap-1 text-red-400">
              <TrendingDown size={12} />
              <span>{criticalCount} critiques</span>
            </div>
          )}
          <div className="flex items-center gap-1 text-emerald-400">
            <Zap size={12} />
            <span>{activeRobots} robots actifs</span>
          </div>
          {activeMissions > 0 && (
            <div className="flex items-center gap-1 text-amber-400">
              <Activity size={12} />
              <span>{activeMissions} missions</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Speed control */}
          <div className="flex items-center gap-1 bg-dark-800 rounded-lg px-2 py-1">
            <span className="text-[10px] text-dark-400">Vitesse:</span>
            {[0.5, 1, 2, 4].map((speed) => (
              <button
                key={speed}
                onClick={() => setSimulationSpeed(speed)}
                className={`text-[10px] px-1.5 py-0.5 rounded ${
                  simulationSpeed === speed
                    ? 'bg-primary-500 text-white'
                    : 'text-dark-400 hover:text-dark-200'
                }`}
              >
                {speed}x
              </button>
            ))}
          </div>

          <button
            onClick={toggleSimulation}
            className={`btn-secondary text-xs ${simulationRunning ? '' : 'opacity-60'}`}
          >
            {simulationRunning ? <Pause size={14} /> : <Play size={14} />}
            {simulationRunning ? 'Pause' : 'Reprendre'}
          </button>
          <button
            onClick={() => {
              setSelectedShelf(null);
              setSelectedRobot(null);
            }}
            className="btn-secondary text-xs"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex gap-3" style={{ minHeight: '500px' }}>
        {/* 3D Canvas */}
        <div className="flex-1 card p-0 overflow-hidden relative">
          <Canvas shadows>
            <PerspectiveCamera makeDefault position={[12, 10, 12]} fov={50} />
            <OrbitControls
              enableDamping
              dampingFactor={0.05}
              minDistance={5}
              maxDistance={30}
              maxPolarAngle={Math.PI / 2.1}
            />

            <ambientLight intensity={0.4} />
            <directionalLight
              position={[10, 15, 5]}
              intensity={0.8}
              castShadow
              shadow-mapSize={[2048, 2048]}
            />
            <pointLight position={[-10, 8, -5]} intensity={0.3} color="#3b82f6" />
            <pointLight position={[10, 8, 5]} intensity={0.3} color="#22c55e" />

            <Suspense fallback={null}>
              <SimulationEngine />
              <Floor />
              <Walls />
              <ZoneLabels />

              {/* Shelves with real product data */}
              {shelves.map((shelf) => (
                <ShelfUnit
                  key={shelf.id}
                  shelf={shelf}
                  products={getShelfProducts(shelf)}
                  selected={selectedShelf === shelf.id}
                  hasActiveEvent={shelfHasEvent(shelf.id)}
                  onClick={() =>
                    setSelectedShelf(selectedShelf === shelf.id ? null : shelf.id)
                  }
                />
              ))}

              {/* Robots with mission data */}
              {robots.map((robot) => {
                const mission = getRobotMission(robot.id);
                const targetShelf = mission?.toShelfId
                  ? shelves.find((s) => s.id === mission.toShelfId)
                  : null;
                return (
                  <RobotModel
                    key={robot.id}
                    position={[robot.position.x, robot.position.y, robot.position.z]}
                    target={
                      targetShelf
                        ? [targetShelf.position.x, 0, targetShelf.position.z]
                        : robot.targetPosition
                        ? [robot.targetPosition.x, robot.targetPosition.y, robot.targetPosition.z]
                        : undefined
                    }
                    name={robot.name.split(' ')[1] || robot.name}
                    status={robot.status}
                    battery={robot.battery}
                    selected={selectedRobot === robot.id}
                    animating={warehouseAnimating && simulationRunning}
                    hasCargo={
                      mission?.status === 'carrying' || mission?.status === 'delivering' || robot.status === 'picking'
                    }
                    mission={mission}
                    onClick={() =>
                      setSelectedRobot(selectedRobot === robot.id ? null : robot.id)
                    }
                  />
                );
              })}

              {/* Floating quantity indicators */}
              {floatingIndicators.map((ind) => (
                <FloatingIndicator
                  key={ind.id}
                  position={ind.position}
                  value={ind.value}
                />
              ))}

              {/* Trucks */}
              <Truck position={[-12, 0, 2]} label="Fournisseur" color="#22c55e" />
              <Truck position={[13, 0, 2]} label="Livraison" color="#3b82f6" />

              <PathLine
                from={new THREE.Vector3(-12, 0, 2)}
                to={new THREE.Vector3(-10, 0, 0)}
                color="#22c55e"
              />
              <PathLine
                from={new THREE.Vector3(12, 0, 0)}
                to={new THREE.Vector3(13, 0, 2)}
                color="#3b82f6"
              />
            </Suspense>
          </Canvas>

          {/* Legend overlay */}
          <div className="absolute bottom-3 left-3 glass rounded-lg p-3 text-xs space-y-1.5">
            <p className="font-semibold text-dark-300 mb-2">Légende</p>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-emerald-500/30 border border-emerald-500/50" />
              <span className="text-dark-400">Réception</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-blue-500/30 border border-blue-500/50" />
              <span className="text-dark-400">Expédition</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-amber-500/30 border border-amber-500/50" />
              <span className="text-dark-400">Mouvement actif</span>
            </div>
            <div className="mt-2 pt-2 border-t border-dark-700 space-y-1">
              <p className="text-dark-500 text-[10px]">Catégories:</p>
              {Object.entries(categoryColors).map(([cat, color]) => (
                <div key={cat} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-sm" style={{ background: color }} />
                  <span className="text-dark-500 text-[10px] capitalize">{cat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Selected info panel */}
          {(selectedShelf || selectedRobot) && (
            <div className="absolute top-3 right-3 glass rounded-lg p-4 w-72 text-xs max-h-[80%] overflow-y-auto custom-scrollbar">
              {selectedShelf && (() => {
                const shelf = shelves.find((s) => s.id === selectedShelf);
                if (!shelf) return null;
                const shelfProducts = getShelfProducts(shelf);
                const avgFill = shelfProducts.length > 0
                  ? Math.round(
                      (shelfProducts.reduce((s, p) => s + p.quantity / p.maxCapacity, 0) / shelfProducts.length) * 100
                    )
                  : 0;
                return (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Box size={14} className="text-primary-400" />
                      <span className="font-semibold text-dark-200">Étagère {shelf.label}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-dark-700 text-dark-400 ml-auto">{shelf.zone}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-dark-400">Remplissage moyen</span>
                        <span className={`font-bold ${avgFill < 30 ? 'text-red-400' : avgFill < 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {avgFill}%
                        </span>
                      </div>
                      <div className="w-full bg-dark-700 rounded-full h-1.5">
                        <div
                          className={`h-1.5 rounded-full transition-all duration-500 ${avgFill < 30 ? 'bg-red-500' : avgFill < 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${avgFill}%` }}
                        />
                      </div>
                      <div className="border-t border-dark-700 pt-2 mt-2">
                        <p className="text-dark-400 mb-1.5">Produits en stock:</p>
                        {shelfProducts.map((p) => (
                          <div key={p.id} className="flex items-center gap-2 py-1 border-b border-dark-800 last:border-0">
                            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: categoryColors[p.category] }} />
                            <span className="text-dark-200 flex-1 truncate">{p.name}</span>
                            <span className={`font-mono font-bold text-[11px] ${
                              p.status === 'critical' ? 'text-red-400' :
                              p.status === 'low' ? 'text-amber-400' :
                              p.status === 'overstock' ? 'text-purple-400' :
                              'text-emerald-400'
                            }`}>{p.quantity}</span>
                            <span className="text-dark-500 text-[10px]">{p.unit}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {selectedRobot && (() => {
                const robot = robots.find((r) => r.id === selectedRobot);
                if (!robot) return null;
                const mission = getRobotMission(robot.id);
                return (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Info size={14} className="text-primary-400" />
                      <span className="font-semibold text-dark-200">{robot.name}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-dark-400">Statut</span>
                        <span className={`font-medium ${
                          robot.status === 'idle' ? 'text-slate-400' :
                          robot.status === 'charging' ? 'text-amber-400' :
                          robot.status === 'maintenance' ? 'text-red-400' :
                          'text-emerald-400'
                        }`}>{robot.status}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-dark-400">Batterie</span>
                        <span className={`font-medium ${robot.battery < 30 ? 'text-red-400' : robot.battery < 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {robot.battery}%
                        </span>
                      </div>
                      <div className="w-full bg-dark-700 rounded-full h-1.5 mt-1">
                        <div
                          className={`h-1.5 rounded-full transition-all duration-500 ${robot.battery < 30 ? 'bg-red-500' : robot.battery < 60 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{ width: `${robot.battery}%` }}
                        />
                      </div>
                      <div className="flex justify-between">
                        <span className="text-dark-400">Tâches effectuées</span>
                        <span className="text-dark-200">{robot.tasksCompleted}</span>
                      </div>
                      {mission && (
                        <div className="border-t border-dark-700 pt-2 mt-2">
                          <p className="text-amber-400 font-medium mb-1">Mission active</p>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-dark-400">Type</span>
                            <span className="text-dark-200">{mission.type}</span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-dark-400">Produit</span>
                            <span className="text-dark-200">{mission.productName}</span>
                          </div>
                          <div className="flex justify-between text-[10px]">
                            <span className="text-dark-400">Phase</span>
                            <span className="text-amber-300">{mission.status}</span>
                          </div>
                          <div className="w-full bg-dark-700 rounded-full h-1 mt-1">
                            <div
                              className="h-1 rounded-full bg-amber-500 transition-all duration-500"
                              style={{ width: `${mission.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Live Activity Feed */}
        <div className="w-72 card flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-dark-700">
            <Activity size={14} className="text-emerald-400" />
            <span className="text-xs font-semibold text-dark-200">Activité Temps Réel</span>
            <span className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-full ${
              simulationRunning
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-dark-700 text-dark-500'
            }`}>
              {simulationRunning ? 'LIVE' : 'PAUSE'}
            </span>
          </div>

          {/* Current stock events */}
          {stockEvents3D.length > 0 && (
            <div className="mb-3 space-y-1">
              {stockEvents3D.slice(0, 3).map((event) => (
                <div
                  key={event.id}
                  className={`text-[10px] px-2 py-1.5 rounded-lg border ${
                    event.type === 'restock'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                  } animate-slide-in`}
                >
                  <div className="flex items-center gap-1.5">
                    {event.type === 'restock' ? (
                      <TrendingUp size={10} />
                    ) : (
                      <TrendingDown size={10} />
                    )}
                    <span className="font-medium">{event.productName}</span>
                  </div>
                  <div className="flex items-center gap-1 mt-0.5 text-[9px] opacity-75">
                    <ArrowRight size={8} />
                    <span>{event.shelfLabel}</span>
                    <span className="ml-auto font-mono font-bold">
                      {event.quantity > 0 ? '+' : ''}{event.quantity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Active robot missions */}
          {robotMissions.filter((m) => m.status !== 'completed').length > 0 && (
            <div className="mb-3">
              <p className="text-[10px] text-dark-500 mb-1 font-medium">MISSIONS ROBOTS</p>
              {robotMissions
                .filter((m) => m.status !== 'completed')
                .map((mission) => {
                  const robot = robots.find((r) => r.id === mission.robotId);
                  return (
                    <div
                      key={mission.id}
                      className="text-[10px] px-2 py-1.5 rounded-lg bg-dark-800 border border-dark-700 mb-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-dark-200 font-medium">
                          {robot?.name || mission.robotId}
                        </span>
                        <span className="text-amber-400 text-[9px]">{mission.status}</span>
                      </div>
                      <div className="text-dark-400 text-[9px]">
                        {mission.type}: {mission.productName} (x{mission.quantity})
                      </div>
                      <div className="w-full bg-dark-700 rounded-full h-0.5 mt-1">
                        <div
                          className="h-0.5 rounded-full bg-amber-500 transition-all"
                          style={{ width: `${mission.progress}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Log feed */}
          <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
            <p className="text-[10px] text-dark-500 font-medium sticky top-0 bg-dark-900/95 py-1">
              JOURNAL
            </p>
            {realtimeLog.length === 0 ? (
              <p className="text-dark-600 text-[10px] text-center py-4">
                {simulationRunning ? 'En attente...' : 'Simulation en pause'}
              </p>
            ) : (
              realtimeLog.map((log) => (
                <div
                  key={log.id}
                  className={`text-[10px] px-2 py-1 rounded border-l-2 ${
                    log.type === 'restock'
                      ? 'border-emerald-500 bg-emerald-500/5 text-emerald-300/80'
                      : log.type === 'consumption'
                      ? 'border-amber-500 bg-amber-500/5 text-amber-300/80'
                      : log.type === 'robot'
                      ? 'border-blue-500 bg-blue-500/5 text-blue-300/80'
                      : log.type === 'complete'
                      ? 'border-emerald-500 bg-emerald-500/5 text-emerald-300/80'
                      : 'border-dark-600 text-dark-400'
                  }`}
                >
                  <span>{log.text}</span>
                  <span className="text-dark-600 ml-1 text-[8px]">
                    {new Date(log.timestamp).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Product summary at bottom */}
          <div className="mt-2 pt-2 border-t border-dark-700">
            <p className="text-[10px] text-dark-500 mb-1 font-medium">STOCK GLOBAL</p>
            <div className="grid grid-cols-2 gap-1">
              {products.slice(0, 6).map((p) => {
                const fill = Math.round((p.quantity / p.maxCapacity) * 100);
                return (
                  <div key={p.id} className="flex items-center gap-1 text-[9px]">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: categoryColors[p.category] }} />
                    <span className="text-dark-400 truncate flex-1">{p.name.split(' ')[0]}</span>
                    <span className={`font-mono font-bold ${
                      p.status === 'critical' ? 'text-red-400' :
                      p.status === 'low' ? 'text-amber-400' :
                      'text-emerald-400'
                    }`}>{fill}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WarehouseScene;

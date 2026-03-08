// ========== Product & Stock Types ==========
export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  sku: string;
  quantity: number;
  minThreshold: number;
  maxCapacity: number;
  unit: string;
  price: number;
  supplier: string;
  shelfLocation: string;
  lastRestocked: string;
  expiryDate?: string;
  weight: number;
  status: StockStatus;
}

export type ProductCategory =
  | 'beverages'
  | 'food'
  | 'dairy'
  | 'bakery'
  | 'cleaning'
  | 'packaging'
  | 'equipment';

export type StockStatus = 'optimal' | 'low' | 'critical' | 'overstock' | 'out_of_stock';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'in' | 'out' | 'adjustment' | 'transfer';
  quantity: number;
  from: string;
  to: string;
  timestamp: string;
  performedBy: 'robot' | 'manual' | 'system';
  orderId?: string;
}

// ========== Order Types ==========
export interface Order {
  id: string;
  clientId: string;
  clientName: string;
  clientType: 'restaurant' | 'cafe' | 'store';
  items: OrderItem[];
  status: OrderStatus;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  updatedAt: string;
  estimatedDelivery: string;
  totalAmount: number;
  robotAssigned?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  picked: boolean;
}

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'robot_picking'
  | 'packing'
  | 'ready_for_shipping'
  | 'in_transit'
  | 'delivered'
  | 'cancelled';

// ========== Supplier Types ==========
export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  categories: ProductCategory[];
  rating: number;
  leadTimeDays: number;
  reliability: number;
  activeOrders: number;
  totalOrders: number;
  status: 'active' | 'inactive' | 'suspended';
}

export interface SupplyOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  items: SupplyOrderItem[];
  status: SupplyOrderStatus;
  createdAt: string;
  expectedDelivery: string;
  totalAmount: number;
  approvedBy?: string;
  triggeredBy: 'ai' | 'manual';
  receivedAt?: string;
  invoiceNumber?: string;
}

export interface SupplyOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export type SupplyOrderStatus =
  | 'pending_approval'
  | 'approved'
  | 'ordered'
  | 'in_transit'
  | 'received'
  | 'cancelled';

// ========== Invoice Archive ==========
export interface Invoice {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  items: SupplyOrderItem[];
  totalAmount: number;
  issuedAt: string;
  paidAt?: string;
  status: 'pending' | 'paid' | 'overdue';
  relatedOrderId: string;
}

// ========== Robot Types ==========
export interface Robot {
  id: string;
  name: string;
  status: RobotStatus;
  battery: number;
  currentTask?: string;
  position: Position3D;
  targetPosition?: Position3D;
  speed: number;
  tasksCompleted: number;
  currentOrderId?: string;
}

export type RobotStatus =
  | 'idle'
  | 'moving'
  | 'picking'
  | 'delivering'
  | 'charging'
  | 'maintenance';

export interface Position3D {
  x: number;
  y: number;
  z: number;
}

// ========== AI / Prediction Types ==========
export interface DemandPrediction {
  productId: string;
  productName: string;
  currentStock: number;
  predictedDemand: number;
  confidence: number;
  timeframe: string;
  recommendation: 'restock' | 'reduce' | 'maintain';
  suggestedQuantity: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface ForecastPoint {
  date: string;
  predicted: number;
  actual?: number;
  lower?: number;
  upper?: number;
}

export interface GlobalForecast {
  model: string;
  horizon_days: number;
  metrics: { rmse: number; mape: number; r2: number };
  forecast: ForecastPoint[];
  feature_importance?: Record<string, number>;
}

export interface ProductForecast {
  product: string;
  model: string;
  horizon_days: number;
  stats: {
    total_sold: number;
    total_revenue: number;
    avg_price: number;
    mean_daily_30d: number;
    std_daily: number;
  };
  forecast: ForecastPoint[];
}

export interface ExpiryRisk {
  product: string;
  total_stock: number;
  min_expiry_days: number;
  avg_expiry_days: number;
  batches: number;
  near_expiry_qty: number;
  near_expiry_ratio: number;
  risk_score: number;
  recommended_discount: number;
  urgency: 'critical' | 'high' | 'medium' | 'low';
}

export interface PredictionSummary {
  total_revenue: number;
  total_units_sold: number;
  unique_products: number;
  total_transactions: number;
  avg_basket_value: number;
  total_stock_units: number;
  stock_at_risk_count: number;
  expired_count: number;
  num_products_catalog: number;
  data_date_range: { start: string; end: string };
}

export interface Anomaly {
  id: string;
  type: AnomalyType;
  severity: 'info' | 'warning' | 'critical';
  description: string;
  productId?: string;
  productName?: string;
  expectedValue: number;
  actualValue: number;
  detectedAt: string;
  resolved: boolean;
  resolvedAt?: string;
}

export type AnomalyType =
  | 'stock_discrepancy'
  | 'unusual_demand'
  | 'delivery_error'
  | 'missing_product'
  | 'expired_product'
  | 'robot_malfunction';

// ========== Notification Types ==========
export interface Notification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionRequired: boolean;
  relatedId?: string;
  relatedType?: 'order' | 'supply' | 'anomaly' | 'robot';
}

// ========== Dashboard Types ==========
export interface DashboardStats {
  totalProducts: number;
  totalValue: number;
  activeOrders: number;
  pendingDeliveries: number;
  robotsActive: number;
  anomaliesDetected: number;
  fillRate: number;
  orderAccuracy: number;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  value2?: number;
  category?: string;
}

// ========== Shelf / Warehouse Types ==========
export type StorageType = 'shelf' | 'fridge' | 'freezer' | 'pallet' | 'rack';

export interface Shelf {
  id: string;
  label: string;
  position: Position3D;
  capacity: number;
  currentLoad: number;
  products: string[];
  zone: WarehouseZone;
  storageType: StorageType;
}

export type WarehouseZone =
  | 'reception'
  | 'storage_a'
  | 'storage_b'
  | 'storage_c'
  | 'cold_storage'
  | 'expedition'
  | 'charging';

// ========== 3D Real-time Event Types ==========
export interface StockEvent3D {
  id: string;
  type: 'pick' | 'restock' | 'transfer' | 'consumption';
  productId: string;
  productName: string;
  shelfId: string;
  shelfLabel: string;
  quantity: number;
  robotId?: string;
  robotName?: string;
  timestamp: number;
  position: Position3D;
  status: 'pending' | 'robot_moving' | 'in_progress' | 'completed';
}

export interface RobotMission {
  id: string;
  robotId: string;
  type: 'pick' | 'restock' | 'transfer';
  fromShelfId?: string;
  toShelfId?: string;
  productId: string;
  productName: string;
  quantity: number;
  status: 'navigating' | 'picking' | 'carrying' | 'delivering' | 'completed';
  progress: number;
}

// ========== WebSocket Event Types ==========
export interface WSEvent {
  type: string;
  payload: unknown;
  timestamp: string;
}

// ========== Navigation ==========
export type PageType =
  | 'dashboard'
  | 'warehouse3d'
  | 'stock'
  | 'orders'
  | 'suppliers'
  | 'predictions'
  | 'anomalies'
  | 'robots'
  | 'notifications';

// ========== Unified Interface Panel Types ==========
export type PanelType =
  | 'none'
  | 'dashboard'
  | 'stock'
  | 'orders'
  | 'suppliers'
  | 'predictions'
  | 'anomalies'
  | 'robots'
  | 'notifications'
  | 'product-detail'
  | 'placement';

export interface ProductPlacement {
  productId: string;
  shelfId: string;
  level: number; // 0, 1, 2 (shelf levels)
  slot: number;  // position on shelf
}

/* ==================== CONTEXT MENU ==================== */
export type ContextMenuTarget = 'floor' | 'shelf' | 'product';

export interface ContextMenuState {
  visible: boolean;
  x: number; // screen X
  y: number; // screen Y
  target: ContextMenuTarget;
  targetId: string | null; // shelfId or productId
  worldPosition: Position3D; // 3D world coords of click
}

/* ==================== DIALOGS ==================== */
export type DialogType =
  | 'none'
  | 'create-shelf'
  | 'create-supplier'
  | 'rename-shelf'
  | 'move-shelf'
  | 'place-product'
  | 'move-product'
  | 'confirm-delete';

export interface DialogState {
  type: DialogType;
  shelfId?: string;
  productId?: string;
  worldPosition?: Position3D;
}

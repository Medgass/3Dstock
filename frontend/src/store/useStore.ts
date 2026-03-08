import { create } from 'zustand';
import {
  Product,
  Order,
  Supplier,
  Robot,
  DemandPrediction,
  Anomaly,
  Notification,
  StockMovement,
  Shelf,
  SupplyOrder,
  Invoice,
  DashboardStats,
  PageType,
  PanelType,
  StockEvent3D,
  RobotMission,
  ProductPlacement,
  ContextMenuState,
  DialogState,
  Position3D,
  WarehouseZone,
  GlobalForecast,
  ProductForecast,
  ExpiryRisk,
  PredictionSummary,
} from '../types';
import {
  mockProducts,
  mockOrders,
  mockSuppliers,
  mockRobots,
  mockPredictions,
  mockAnomalies,
  mockNotifications,
  mockMovements,
  mockShelves,
  mockSupplyOrders,
  mockDashboardStats,
} from '../data/mockData';

interface AppState {
  // Navigation
  currentPage: PageType;
  sidebarOpen: boolean;
  setCurrentPage: (page: PageType) => void;
  toggleSidebar: () => void;

  // Products & Stock
  products: Product[];
  stockMovements: StockMovement[];
  shelves: Shelf[];
  updateProductQuantity: (productId: string, quantity: number) => void;
  addStockMovement: (movement: StockMovement) => void;
  syncShelvesWithProducts: () => void;

  // Orders
  orders: Order[];
  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  addOrder: (order: Order) => void;

  // Suppliers
  suppliers: Supplier[];
  supplyOrders: SupplyOrder[];
  invoices: Invoice[];
  approveSupplyOrder: (orderId: string) => void;
  addSupplyOrder: (order: SupplyOrder) => void;
  addSupplier: (supplier: Supplier) => void;
  removeSupplier: (supplierId: string) => void;
  addInvoice: (invoice: Invoice) => void;
  markInvoicePaid: (invoiceId: string) => void;

  // Robots
  robots: Robot[];
  updateRobotPosition: (robotId: string, x: number, y: number, z: number) => void;
  updateRobotStatus: (robotId: string, status: Robot['status']) => void;

  // AI
  predictions: DemandPrediction[];
  anomalies: Anomaly[];
  resolveAnomaly: (anomalyId: string) => void;
  // ML Prediction Data
  globalForecast: GlobalForecast | null;
  productForecasts: Record<string, ProductForecast>;
  expiryRisks: ExpiryRisk[];
  predictionSummary: PredictionSummary | null;
  predictionsLoading: boolean;
  predictionsError: string | null;
  fetchPredictions: () => Promise<void>;
  fetchGlobalForecast: (horizon?: number) => Promise<void>;
  fetchProductForecast: (productName: string, horizon?: number) => Promise<void>;
  fetchExpiryRisks: () => Promise<void>;
  fetchPredictionSummary: () => Promise<void>;

  // Notifications
  notifications: Notification[];
  markNotificationRead: (notificationId: string) => void;
  addNotification: (notification: Notification) => void;
  unreadCount: () => number;

  // Dashboard
  dashboardStats: DashboardStats;

  // 3D View
  selectedShelf: string | null;
  selectedRobot: string | null;
  selectedSupplier: string | null;
  warehouseAnimating: boolean;
  setSelectedShelf: (id: string | null) => void;
  setSelectedRobot: (id: string | null) => void;
  setSelectedSupplier: (id: string | null) => void;
  setWarehouseAnimating: (animating: boolean) => void;

  // Real-time 3D Stock Events
  stockEvents3D: StockEvent3D[];
  robotMissions: RobotMission[];
  addStockEvent3D: (event: StockEvent3D) => void;
  removeStockEvent3D: (id: string) => void;
  addRobotMission: (mission: RobotMission) => void;
  updateRobotMission: (missionId: string, updates: Partial<RobotMission>) => void;
  completeRobotMission: (missionId: string) => void;
  realtimeLog: { id: string; text: string; type: string; timestamp: number }[];
  addRealtimeLog: (text: string, type: string) => void;

  // Simulation
  simulationSpeed: number;
  simulationRunning: boolean;
  setSimulationSpeed: (speed: number) => void;
  toggleSimulation: () => void;

  // Unified Interface
  activePanel: PanelType;
  setActivePanel: (panel: PanelType) => void;
  selectedProduct: string | null;
  setSelectedProduct: (id: string | null) => void;
  placementMode: boolean;
  setPlacementMode: (mode: boolean) => void;
  productPlacements: ProductPlacement[];
  placeProduct: (placement: ProductPlacement) => void;
  removeProductFromShelf: (productId: string, shelfId: string) => void;
  moveProductToShelf: (productId: string, fromShelfId: string, toShelfId: string) => void;

  // Context Menu & Dialogs
  contextMenu: ContextMenuState;
  openContextMenu: (menu: ContextMenuState) => void;
  closeContextMenu: () => void;
  dialog: DialogState;
  openDialog: (dialog: DialogState) => void;
  closeDialog: () => void;

  // Shelf CRUD
  addShelf: (shelf: Shelf) => void;
  removeShelf: (shelfId: string) => void;
  updateShelfPosition: (shelfId: string, position: Position3D) => void;
  renameShelf: (shelfId: string, label: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Navigation
  currentPage: 'dashboard',
  sidebarOpen: true,
  setCurrentPage: (page) => set({ currentPage: page }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  // Products & Stock
  products: mockProducts,
  stockMovements: mockMovements,
  shelves: mockShelves,
  updateProductQuantity: (productId, quantity) =>
    set((s) => {
      const newProducts = s.products.map((p) =>
        p.id === productId
          ? {
              ...p,
              quantity: Math.max(0, quantity),
              status:
                quantity === 0
                  ? ('out_of_stock' as const)
                  : quantity <= p.minThreshold * 0.5
                  ? ('critical' as const)
                  : quantity <= p.minThreshold
                  ? ('low' as const)
                  : quantity >= p.maxCapacity
                  ? ('overstock' as const)
                  : ('optimal' as const),
            }
          : p
      );
      // Sync shelves with new product quantities
      const newShelves = s.shelves.map((shelf) => {
        const shelfProducts = newProducts.filter((p) =>
          shelf.products.includes(p.id)
        );
        const totalLoad = shelfProducts.reduce(
          (sum, p) => sum + p.quantity * p.weight,
          0
        );
        return { ...shelf, currentLoad: Math.round(totalLoad) };
      });
      return { products: newProducts, shelves: newShelves };
    }),
  addStockMovement: (movement) =>
    set((s) => ({ stockMovements: [movement, ...s.stockMovements].slice(0, 50) })),
  syncShelvesWithProducts: () =>
    set((s) => {
      const newShelves = s.shelves.map((shelf) => {
        const shelfProducts = s.products.filter((p) =>
          shelf.products.includes(p.id)
        );
        const totalLoad = shelfProducts.reduce(
          (sum, p) => sum + p.quantity * p.weight,
          0
        );
        return { ...shelf, currentLoad: Math.round(totalLoad) };
      });
      return { shelves: newShelves };
    }),

  // Orders
  orders: mockOrders,
  updateOrderStatus: (orderId, status) =>
    set((s) => ({
      orders: s.orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
      ),
    })),
  addOrder: (order) => set((s) => ({ orders: [order, ...s.orders] })),

  // Suppliers
  suppliers: mockSuppliers,
  supplyOrders: mockSupplyOrders,
  invoices: [
    {
      id: 'inv-001',
      invoiceNumber: 'FAC-2026-0001',
      supplierId: 's1',
      supplierName: 'TorréFrance',
      items: [{ productId: 'p2', productName: 'Thé Vert Bio', quantity: 80, unitPrice: 14.0 }],
      totalAmount: 1120.0,
      issuedAt: '2026-02-15T10:00:00Z',
      paidAt: '2026-02-20T10:00:00Z',
      status: 'paid',
      relatedOrderId: 'so-old-001',
    },
    {
      id: 'inv-002',
      invoiceNumber: 'FAC-2026-0002',
      supplierId: 's2',
      supplierName: 'LactoPlus',
      items: [
        { productId: 'p3', productName: 'Lait Demi-Écrémé', quantity: 200, unitPrice: 1.2 },
        { productId: 'p5', productName: 'Yaourt Nature', quantity: 150, unitPrice: 0.95 },
      ],
      totalAmount: 382.5,
      issuedAt: '2026-02-20T08:00:00Z',
      paidAt: '2026-02-28T10:00:00Z',
      status: 'paid',
      relatedOrderId: 'so-old-002',
    },
    {
      id: 'inv-003',
      invoiceNumber: 'FAC-2026-0003',
      supplierId: 's3',
      supplierName: 'BoulangerieGros',
      items: [{ productId: 'p4', productName: 'Croissants Surgelés', quantity: 300, unitPrice: 0.35 }],
      totalAmount: 105.0,
      issuedAt: '2026-03-01T07:00:00Z',
      status: 'pending',
      relatedOrderId: 'so-old-003',
    },
    {
      id: 'inv-004',
      invoiceNumber: 'FAC-2026-0004',
      supplierId: 's1',
      supplierName: 'TorréFrance',
      items: [{ productId: 'p1', productName: 'Café Premium Arabica', quantity: 50, unitPrice: 18.5 }],
      totalAmount: 925.0,
      issuedAt: '2026-03-05T10:00:00Z',
      status: 'pending',
      relatedOrderId: 'so-003',
    },
    {
      id: 'inv-005',
      invoiceNumber: 'FAC-2026-0005',
      supplierId: 's4',
      supplierName: 'HygiènePro',
      items: [
        { productId: 'p6', productName: 'Serviettes en Papier', quantity: 100, unitPrice: 2.8 },
      ],
      totalAmount: 280.0,
      issuedAt: '2026-01-25T08:00:00Z',
      paidAt: '2026-02-10T10:00:00Z',
      status: 'paid',
      relatedOrderId: 'so-old-004',
    },
  ],
  approveSupplyOrder: (orderId) =>
    set((s) => ({
      supplyOrders: s.supplyOrders.map((o) =>
        o.id === orderId ? { ...o, status: 'approved', approvedBy: 'Admin' } : o
      ),
    })),
  addSupplyOrder: (order) =>
    set((s) => ({ supplyOrders: [order, ...s.supplyOrders] })),
  addSupplier: (supplier) =>
    set((s) => ({ suppliers: [...s.suppliers, supplier] })),
  removeSupplier: (supplierId) =>
    set((s) => ({
      suppliers: s.suppliers.filter((sup) => sup.id !== supplierId),
      supplyOrders: s.supplyOrders.filter((o) => o.supplierId !== supplierId),
      invoices: s.invoices.filter((inv) => inv.supplierId !== supplierId),
    })),
  addInvoice: (invoice) =>
    set((s) => ({ invoices: [invoice, ...s.invoices] })),
  markInvoicePaid: (invoiceId) =>
    set((s) => ({
      invoices: s.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, status: 'paid', paidAt: new Date().toISOString() } : inv
      ),
    })),

  // Robots
  robots: mockRobots,
  updateRobotPosition: (robotId, x, y, z) =>
    set((s) => ({
      robots: s.robots.map((r) =>
        r.id === robotId ? { ...r, position: { x, y, z } } : r
      ),
    })),
  updateRobotStatus: (robotId, status) =>
    set((s) => ({
      robots: s.robots.map((r) =>
        r.id === robotId ? { ...r, status } : r
      ),
    })),

  // AI
  predictions: mockPredictions,
  anomalies: mockAnomalies,
  resolveAnomaly: (anomalyId) =>
    set((s) => ({
      anomalies: s.anomalies.map((a) =>
        a.id === anomalyId
          ? { ...a, resolved: true, resolvedAt: new Date().toISOString() }
          : a
      ),
    })),

  // ML Prediction Data
  globalForecast: null,
  productForecasts: {},
  expiryRisks: [],
  predictionSummary: null,
  predictionsLoading: false,
  predictionsError: null,

  fetchPredictions: async () => {
    set({ predictionsLoading: true, predictionsError: null });
    try {
      const res = await fetch('/api/predictions');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      set({ predictions: data, predictionsLoading: false });
    } catch (e: any) {
      set({ predictionsLoading: false, predictionsError: e.message });
    }
  },

  fetchGlobalForecast: async (horizon = 30) => {
    try {
      const res = await fetch(`/api/predictions/global?horizon=${horizon}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.success) set({ globalForecast: json.data });
    } catch { /* silent */ }
  },

  fetchProductForecast: async (productName, horizon = 30) => {
    try {
      const res = await fetch(`/api/predictions/product/${encodeURIComponent(productName)}?horizon=${horizon}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.success) {
        set((s) => ({
          productForecasts: { ...s.productForecasts, [productName]: json.data },
        }));
      }
    } catch { /* silent */ }
  },

  fetchExpiryRisks: async () => {
    try {
      const res = await fetch('/api/predictions/expiry');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.success) set({ expiryRisks: json.data });
    } catch { /* silent */ }
  },

  fetchPredictionSummary: async () => {
    try {
      const res = await fetch('/api/predictions/summary');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.success) set({ predictionSummary: json.data });
    } catch { /* silent */ }
  },

  // Notifications
  notifications: mockNotifications,
  markNotificationRead: (notificationId) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    })),
  addNotification: (notification) =>
    set((s) => ({ notifications: [notification, ...s.notifications] })),
  unreadCount: () => get().notifications.filter((n) => !n.read).length,

  // Dashboard
  dashboardStats: mockDashboardStats,

  // 3D View
  selectedShelf: null,
  selectedRobot: null,
  selectedSupplier: null,
  warehouseAnimating: true,
  setSelectedShelf: (id) => set({ selectedShelf: id }),
  setSelectedRobot: (id) => set({ selectedRobot: id }),
  setSelectedSupplier: (id) => set({ selectedSupplier: id }),
  setWarehouseAnimating: (animating) => set({ warehouseAnimating: animating }),

  // Real-time 3D Stock Events
  stockEvents3D: [],
  robotMissions: [],
  realtimeLog: [],

  addStockEvent3D: (event) =>
    set((s) => ({
      stockEvents3D: [event, ...s.stockEvents3D].slice(0, 20),
    })),
  removeStockEvent3D: (id) =>
    set((s) => ({
      stockEvents3D: s.stockEvents3D.filter((e) => e.id !== id),
    })),
  addRobotMission: (mission) =>
    set((s) => ({
      robotMissions: [mission, ...s.robotMissions].slice(0, 10),
    })),
  updateRobotMission: (missionId, updates) =>
    set((s) => ({
      robotMissions: s.robotMissions.map((m) =>
        m.id === missionId ? { ...m, ...updates } : m
      ),
    })),
  completeRobotMission: (missionId) =>
    set((s) => ({
      robotMissions: s.robotMissions.filter((m) => m.id !== missionId),
    })),
  addRealtimeLog: (text, type) =>
    set((s) => ({
      realtimeLog: [
        { id: `log-${Date.now()}-${Math.random()}`, text, type, timestamp: Date.now() },
        ...s.realtimeLog,
      ].slice(0, 15),
    })),

  // Simulation
  simulationSpeed: 1,
  simulationRunning: true,
  setSimulationSpeed: (speed) => set({ simulationSpeed: speed }),
  toggleSimulation: () => set((s) => ({ simulationRunning: !s.simulationRunning })),

  // Unified Interface
  activePanel: 'none',
  setActivePanel: (panel) => set((s) => ({ activePanel: s.activePanel === panel ? 'none' : panel })),
  selectedProduct: null,
  setSelectedProduct: (id) => set({ selectedProduct: id, activePanel: id ? 'product-detail' : 'none' }),
  placementMode: false,
  setPlacementMode: (mode) => set({ placementMode: mode }),
  productPlacements: [],
  placeProduct: (placement) =>
    set((s) => {
      // Add product to target shelf
      const newShelves = s.shelves.map((shelf) => {
        if (shelf.id === placement.shelfId && !shelf.products.includes(placement.productId)) {
          return { ...shelf, products: [...shelf.products, placement.productId] };
        }
        return shelf;
      });
      const newPlacements = [...s.productPlacements.filter((p) => p.productId !== placement.productId), placement];
      // Sync shelf loads
      const newProducts = s.products;
      const syncedShelves = newShelves.map((shelf) => {
        const shelfProducts = newProducts.filter((p) => shelf.products.includes(p.id));
        const totalLoad = shelfProducts.reduce((sum, p) => sum + p.quantity * p.weight, 0);
        return { ...shelf, currentLoad: Math.round(totalLoad) };
      });
      return { shelves: syncedShelves, productPlacements: newPlacements };
    }),
  removeProductFromShelf: (productId, shelfId) =>
    set((s) => {
      const newShelves = s.shelves.map((shelf) => {
        if (shelf.id === shelfId) {
          return { ...shelf, products: shelf.products.filter((pid) => pid !== productId) };
        }
        return shelf;
      });
      const newProducts = s.products;
      const syncedShelves = newShelves.map((shelf) => {
        const shelfProducts = newProducts.filter((p) => shelf.products.includes(p.id));
        const totalLoad = shelfProducts.reduce((sum, p) => sum + p.quantity * p.weight, 0);
        return { ...shelf, currentLoad: Math.round(totalLoad) };
      });
      return {
        shelves: syncedShelves,
        productPlacements: s.productPlacements.filter(
          (p) => !(p.productId === productId && p.shelfId === shelfId)
        ),
      };
    }),
  moveProductToShelf: (productId, fromShelfId, toShelfId) =>
    set((s) => {
      const newShelves = s.shelves.map((shelf) => {
        if (shelf.id === fromShelfId) {
          return { ...shelf, products: shelf.products.filter((pid) => pid !== productId) };
        }
        if (shelf.id === toShelfId && !shelf.products.includes(productId)) {
          return { ...shelf, products: [...shelf.products, productId] };
        }
        return shelf;
      });
      const newProducts = s.products;
      const syncedShelves = newShelves.map((shelf) => {
        const shelfProducts = newProducts.filter((p) => shelf.products.includes(p.id));
        const totalLoad = shelfProducts.reduce((sum, p) => sum + p.quantity * p.weight, 0);
        return { ...shelf, currentLoad: Math.round(totalLoad) };
      });
      return {
        shelves: syncedShelves,
        productPlacements: s.productPlacements.map((p) =>
          p.productId === productId ? { ...p, shelfId: toShelfId } : p
        ),
      };
    }),

  // Context Menu & Dialogs
  contextMenu: { visible: false, x: 0, y: 0, target: 'floor', targetId: null, worldPosition: { x: 0, y: 0, z: 0 } },
  openContextMenu: (menu) => set({ contextMenu: menu }),
  closeContextMenu: () => set((s) => ({ contextMenu: { ...s.contextMenu, visible: false } })),
  dialog: { type: 'none' },
  openDialog: (dialog) => set({ dialog, contextMenu: { visible: false, x: 0, y: 0, target: 'floor', targetId: null, worldPosition: { x: 0, y: 0, z: 0 } } }),
  closeDialog: () => set({ dialog: { type: 'none' } }),

  // Shelf CRUD
  addShelf: (shelf) =>
    set((s) => ({
      shelves: [...s.shelves, shelf],
    })),
  removeShelf: (shelfId) =>
    set((s) => ({
      shelves: s.shelves.filter((shelf) => shelf.id !== shelfId),
      productPlacements: s.productPlacements.filter((p) => p.shelfId !== shelfId),
    })),
  updateShelfPosition: (shelfId, position) =>
    set((s) => ({
      shelves: s.shelves.map((shelf) =>
        shelf.id === shelfId ? { ...shelf, position } : shelf
      ),
    })),
  renameShelf: (shelfId, label) =>
    set((s) => ({
      shelves: s.shelves.map((shelf) =>
        shelf.id === shelfId ? { ...shelf, label } : shelf
      ),
    })),
}));

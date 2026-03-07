import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const PREDICTION_API = process.env.PREDICTION_API || 'http://localhost:5000';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST'],
  },
});

app.use(cors());
app.use(express.json());

// ==================== In-Memory Data ====================
interface Product {
  id: string;
  name: string;
  quantity: number;
  minThreshold: number;
  maxCapacity: number;
  status: string;
}

interface RobotState {
  id: string;
  name: string;
  status: string;
  battery: number;
  x: number;
  y: number;
  z: number;
  tasksCompleted: number;
}

const products: Product[] = [
  { id: 'p1', name: 'Café Arabica Premium', quantity: 145, minThreshold: 50, maxCapacity: 300, status: 'optimal' },
  { id: 'p2', name: 'Thé Vert Bio', quantity: 32, minThreshold: 40, maxCapacity: 200, status: 'low' },
  { id: 'p3', name: 'Lait Entier', quantity: 200, minThreshold: 80, maxCapacity: 500, status: 'optimal' },
  { id: 'p4', name: 'Croissants Surgelés', quantity: 15, minThreshold: 50, maxCapacity: 300, status: 'critical' },
  { id: 'p5', name: 'Sucre en Poudre', quantity: 180, minThreshold: 30, maxCapacity: 200, status: 'optimal' },
  { id: 'p6', name: 'Serviettes en Papier', quantity: 5, minThreshold: 20, maxCapacity: 100, status: 'critical' },
  { id: 'p7', name: 'Chocolat Pâtissier', quantity: 75, minThreshold: 25, maxCapacity: 150, status: 'optimal' },
  { id: 'p8', name: 'Eau Minérale', quantity: 420, minThreshold: 100, maxCapacity: 400, status: 'overstock' },
  { id: 'p9', name: 'Détergent Professionnel', quantity: 0, minThreshold: 10, maxCapacity: 50, status: 'out_of_stock' },
  { id: 'p10', name: 'Beurre Doux', quantity: 60, minThreshold: 30, maxCapacity: 120, status: 'optimal' },
];

const robots: RobotState[] = [
  { id: 'r1', name: 'Alpha', status: 'picking', battery: 78, x: 2, y: 0, z: 3, tasksCompleted: 47 },
  { id: 'r2', name: 'Beta', status: 'idle', battery: 95, x: -3, y: 0, z: -2, tasksCompleted: 52 },
  { id: 'r3', name: 'Gamma', status: 'charging', battery: 22, x: -6, y: 0, z: -5, tasksCompleted: 38 },
];

// ==================== REST API Routes ====================

// Products
app.get('/api/products', (_req, res) => {
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json(product);
});

app.patch('/api/products/:id/quantity', (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  
  const { quantity } = req.body;
  product.quantity = quantity;
  
  // Update status
  if (quantity === 0) product.status = 'out_of_stock';
  else if (quantity <= product.minThreshold * 0.5) product.status = 'critical';
  else if (quantity <= product.minThreshold) product.status = 'low';
  else if (quantity >= product.maxCapacity) product.status = 'overstock';
  else product.status = 'optimal';

  // Broadcast update
  io.emit('stock:update', { productId: product.id, quantity, status: product.status });
  
  res.json(product);
});

// Robots
app.get('/api/robots', (_req, res) => {
  res.json(robots);
});

app.patch('/api/robots/:id/status', (req, res) => {
  const robot = robots.find((r) => r.id === req.params.id);
  if (!robot) return res.status(404).json({ error: 'Robot not found' });
  
  robot.status = req.body.status;
  io.emit('robot:update', robot);
  res.json(robot);
});

// AI Predictions endpoint — proxies to Python prediction microservice
async function fetchPrediction(path: string): Promise<any> {
  const url = `${PREDICTION_API}${path}`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Prediction API error: ${resp.status}`);
  return resp.json();
}

app.get('/api/predictions', async (_req, res) => {
  try {
    const data = await fetchPrediction('/api/predictions/products?horizon=14');
    if (data.success) {
      // Map Python output to DemandPrediction shape used by frontend
      const mapped = (data.data as any[])
        .filter((p: any) => !p.error)
        .map((p: any) => ({
          productId: p.product.replace(/\s+/g, '_').toLowerCase().slice(0, 10),
          productName: p.product,
          currentStock: p.current_stock || 0,
          predictedDemand: Math.round(p.predicted_demand_total || 0),
          confidence: Math.min(0.97, Math.max(0.5, 1 - (p.confidence_upper - p.confidence_lower) / (2 * (p.predicted_demand_daily_avg || 1)))),
          timeframe: '14 jours',
          recommendation: p.recommendation || 'maintain',
          suggestedQuantity: Math.max(0, Math.round((p.predicted_demand_total || 0) - (p.current_stock || 0))),
          riskLevel: p.risk_level || 'low',
        }));
      return res.json(mapped);
    }
    throw new Error(data.error || 'Unknown error');
  } catch {
    // Fallback to simple heuristic if Python service unreachable
    const fallback = products.map((p) => {
      const demand = Math.round(p.quantity * (0.5 + Math.random() * 1.5));
      const confidence = 0.7 + Math.random() * 0.25;
      const deficit = demand - p.quantity;
      return {
        productId: p.id,
        productName: p.name,
        currentStock: p.quantity,
        predictedDemand: demand,
        confidence: Math.round(confidence * 100) / 100,
        timeframe: '7 jours',
        recommendation: deficit > 0 ? 'restock' : p.quantity > p.maxCapacity * 0.9 ? 'reduce' : 'maintain',
        suggestedQuantity: deficit > 0 ? Math.round(deficit * 1.2) : 0,
        riskLevel: p.quantity <= p.minThreshold * 0.5 ? 'high' : p.quantity <= p.minThreshold ? 'medium' : 'low',
      };
    });
    res.json(fallback);
  }
});

// Proxy specific prediction endpoints
app.get('/api/predictions/global', async (req, res) => {
  try {
    const horizon = req.query.horizon || 30;
    const data = await fetchPrediction(`/api/predictions/global?horizon=${horizon}`);
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: e.message }); }
});

app.get('/api/predictions/rf', async (req, res) => {
  try {
    const horizon = req.query.horizon || 30;
    const data = await fetchPrediction(`/api/predictions/rf?horizon=${horizon}`);
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: e.message }); }
});

app.get('/api/predictions/products', async (req, res) => {
  try {
    const horizon = req.query.horizon || 14;
    const data = await fetchPrediction(`/api/predictions/products?horizon=${horizon}`);
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: e.message }); }
});

app.get('/api/predictions/product/:name', async (req, res) => {
  try {
    const horizon = req.query.horizon || 30;
    const data = await fetchPrediction(`/api/predictions/product/${encodeURIComponent(req.params.name)}?horizon=${horizon}`);
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: e.message }); }
});

app.get('/api/predictions/expiry', async (_req, res) => {
  try {
    const data = await fetchPrediction('/api/predictions/expiry');
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: e.message }); }
});

app.get('/api/predictions/anomalies', async (_req, res) => {
  try {
    const data = await fetchPrediction('/api/predictions/anomalies');
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: e.message }); }
});

app.get('/api/predictions/summary', async (_req, res) => {
  try {
    const data = await fetchPrediction('/api/predictions/summary');
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: e.message }); }
});

app.get('/api/predictions/health', async (_req, res) => {
  try {
    const data = await fetchPrediction('/api/predictions/health');
    res.json(data);
  } catch (e: any) { res.status(502).json({ success: false, error: 'Prediction service unavailable' }); }
});

// Anomaly check endpoint
app.get('/api/anomalies/check', (_req, res) => {
  const anomalies: any[] = [];
  
  products.forEach((p) => {
    if (p.quantity === 0) {
      anomalies.push({
        id: uuidv4(),
        type: 'missing_product',
        severity: 'critical',
        description: `Rupture totale de ${p.name}`,
        productId: p.id,
        productName: p.name,
        expectedValue: p.minThreshold,
        actualValue: 0,
        detectedAt: new Date().toISOString(),
        resolved: false,
      });
    } else if (p.quantity <= p.minThreshold * 0.3) {
      anomalies.push({
        id: uuidv4(),
        type: 'stock_discrepancy',
        severity: 'warning',
        description: `Stock critique pour ${p.name} (${p.quantity}/${p.minThreshold})`,
        productId: p.id,
        productName: p.name,
        expectedValue: p.minThreshold,
        actualValue: p.quantity,
        detectedAt: new Date().toISOString(),
        resolved: false,
      });
    }
  });
  
  res.json(anomalies);
});

// Dashboard stats
app.get('/api/dashboard/stats', (_req, res) => {
  const stats = {
    totalProducts: products.length,
    totalValue: products.reduce((sum, p) => sum + p.quantity * 5, 0),
    activeOrders: 4,
    pendingDeliveries: 2,
    robotsActive: robots.filter((r) => ['picking', 'moving', 'delivering'].includes(r.status)).length,
    anomaliesDetected: products.filter((p) => p.status === 'critical' || p.status === 'out_of_stock').length,
    fillRate: Math.round(
      (products.reduce((sum, p) => sum + p.quantity, 0) /
        products.reduce((sum, p) => sum + p.maxCapacity, 0)) *
        100
    ),
    orderAccuracy: 98.5,
  };
  
  res.json(stats);
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() });
});

// ==================== WebSocket ====================
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // Send initial state
  socket.emit('init', {
    products,
    robots,
  });

  // Handle robot movement commands
  socket.on('robot:move', (data: { robotId: string; x: number; y: number; z: number }) => {
    const robot = robots.find((r) => r.id === data.robotId);
    if (robot) {
      robot.x = data.x;
      robot.y = data.y;
      robot.z = data.z;
      io.emit('robot:position', { robotId: robot.id, x: data.x, y: data.y, z: data.z });
    }
  });

  // Handle order processing
  socket.on('order:process', (data: { orderId: string }) => {
    console.log(`Processing order: ${data.orderId}`);
    
    // Simulate robot picking
    const availableRobot = robots.find((r) => r.status === 'idle');
    if (availableRobot) {
      availableRobot.status = 'picking';
      io.emit('robot:update', availableRobot);
      io.emit('order:status', { orderId: data.orderId, status: 'robot_picking', robotId: availableRobot.id });
      
      // Simulate picking completion
      setTimeout(() => {
        availableRobot.status = 'delivering';
        availableRobot.tasksCompleted++;
        io.emit('robot:update', availableRobot);
        io.emit('order:status', { orderId: data.orderId, status: 'packing' });
        
        setTimeout(() => {
          availableRobot.status = 'idle';
          io.emit('robot:update', availableRobot);
          io.emit('order:status', { orderId: data.orderId, status: 'ready_for_shipping' });
        }, 5000);
      }, 8000);
    }
  });

  // Handle supply order approval
  socket.on('supply:approve', (data: { orderId: string }) => {
    io.emit('supply:approved', { orderId: data.orderId, approvedBy: 'Admin', timestamp: new Date().toISOString() });
    io.emit('notification', {
      id: uuidv4(),
      type: 'success',
      title: 'Commande Approuvée',
      message: `La commande fournisseur ${data.orderId} a été approuvée`,
      timestamp: new Date().toISOString(),
      read: false,
      actionRequired: false,
    });
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// ==================== Simulation: Periodic Updates ====================
setInterval(() => {
  // Simulate robot battery drain / charge
  robots.forEach((robot) => {
    if (robot.status === 'charging') {
      robot.battery = Math.min(100, robot.battery + 1);
    } else if (['picking', 'moving', 'delivering'].includes(robot.status)) {
      robot.battery = Math.max(0, robot.battery - 0.2);
      
      // Auto-charge when low
      if (robot.battery < 15) {
        robot.status = 'charging';
        io.emit('notification', {
          id: uuidv4(),
          type: 'warning',
          title: 'Batterie Faible',
          message: `Robot ${robot.name} mis en charge automatique (${Math.round(robot.battery)}%)`,
          timestamp: new Date().toISOString(),
          read: false,
          actionRequired: false,
        });
      }
    }
  });

  // Broadcast robot updates
  io.emit('robots:state', robots);
}, 5000);

// Simulate occasional stock changes
setInterval(() => {
  const randomProduct = products[Math.floor(Math.random() * products.length)];
  if (randomProduct.quantity > 0) {
    const consumed = Math.floor(Math.random() * 3) + 1;
    randomProduct.quantity = Math.max(0, randomProduct.quantity - consumed);
    
    // Auto-update status
    if (randomProduct.quantity === 0) randomProduct.status = 'out_of_stock';
    else if (randomProduct.quantity <= randomProduct.minThreshold * 0.5) randomProduct.status = 'critical';
    else if (randomProduct.quantity <= randomProduct.minThreshold) randomProduct.status = 'low';
    
    io.emit('stock:update', {
      productId: randomProduct.id,
      quantity: randomProduct.quantity,
      status: randomProduct.status,
    });
  }
}, 15000);

// ==================== Start Server ====================
const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════════╗
  ║   🤖 RobotStock Backend Server          ║
  ║   Running on http://localhost:${PORT}       ║
  ║   WebSocket: ws://localhost:${PORT}         ║
  ║   Mode: Development                      ║
  ╚══════════════════════════════════════════╝
  `);
});

export default app;

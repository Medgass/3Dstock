import React from 'react';
import { useStore } from '../../store/useStore';
import {
  Package,
  DollarSign,
  ShoppingCart,
  Truck,
  Bot,
  AlertTriangle,
  TrendingUp,
  Target,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import {
  mockDemandHistory,
  mockCategoryStock,
  mockWeeklyOrders,
} from '../../data/mockData';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const Dashboard: React.FC = () => {
  const { dashboardStats, products, orders, robots, anomalies, setCurrentPage } =
    useStore();

  const stats = [
    {
      label: 'Produits en Stock',
      value: dashboardStats.totalProducts,
      icon: <Package size={20} />,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-500/10',
      textColor: 'text-blue-400',
      change: '+2',
      up: true,
    },
    {
      label: 'Valeur du Stock',
      value: `${(dashboardStats.totalValue / 1000).toFixed(1)}k €`,
      icon: <DollarSign size={20} />,
      color: 'from-emerald-500 to-emerald-600',
      bgColor: 'bg-emerald-500/10',
      textColor: 'text-emerald-400',
      change: '+5.2%',
      up: true,
    },
    {
      label: 'Commandes Actives',
      value: dashboardStats.activeOrders,
      icon: <ShoppingCart size={20} />,
      color: 'from-amber-500 to-orange-600',
      bgColor: 'bg-amber-500/10',
      textColor: 'text-amber-400',
      change: '+3',
      up: true,
    },
    {
      label: 'Livraisons en Cours',
      value: dashboardStats.pendingDeliveries,
      icon: <Truck size={20} />,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-500/10',
      textColor: 'text-purple-400',
      change: '-1',
      up: false,
    },
    {
      label: 'Robots Actifs',
      value: `${dashboardStats.robotsActive}/${robots.length}`,
      icon: <Bot size={20} />,
      color: 'from-cyan-500 to-cyan-600',
      bgColor: 'bg-cyan-500/10',
      textColor: 'text-cyan-400',
      change: '0',
      up: true,
    },
    {
      label: 'Anomalies',
      value: dashboardStats.anomaliesDetected,
      icon: <AlertTriangle size={20} />,
      color: 'from-red-500 to-red-600',
      bgColor: 'bg-red-500/10',
      textColor: 'text-red-400',
      change: '+2',
      up: true,
    },
    {
      label: 'Taux de Remplissage',
      value: `${dashboardStats.fillRate}%`,
      icon: <TrendingUp size={20} />,
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-500/10',
      textColor: 'text-indigo-400',
      change: '+3%',
      up: true,
    },
    {
      label: 'Précision Commandes',
      value: `${dashboardStats.orderAccuracy}%`,
      icon: <Target size={20} />,
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-500/10',
      textColor: 'text-pink-400',
      change: '+0.5%',
      up: true,
    },
  ];

  const criticalProducts = products.filter(
    (p) => p.status === 'critical' || p.status === 'out_of_stock'
  );

  const recentOrders = orders.slice(0, 5);

  const activeAnomalies = anomalies.filter((a) => !a.resolved);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className="card group hover:border-dark-600/50 transition-all duration-300">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-dark-400 font-medium">{stat.label}</p>
                <p className="text-2xl font-bold text-dark-100 mt-1">{stat.value}</p>
              </div>
              <div className={`p-2.5 rounded-xl ${stat.bgColor}`}>
                <span className={stat.textColor}>{stat.icon}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 mt-3">
              {stat.up ? (
                <ArrowUpRight size={14} className="text-emerald-400" />
              ) : (
                <ArrowDownRight size={14} className="text-red-400" />
              )}
              <span
                className={`text-xs font-medium ${
                  stat.up ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {stat.change}
              </span>
              <span className="text-xs text-dark-500 ml-1">vs semaine dernière</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Demand Trend */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-dark-200">
              Tendance de la Demande (7 jours)
            </h3>
            <span className="badge-info">Temps réel</span>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={mockDemandHistory}>
              <defs>
                <linearGradient id="colorDemand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorPredicted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={12} />
              <YAxis stroke="#475569" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                fill="url(#colorDemand)"
                strokeWidth={2}
                name="Réel"
              />
              <Area
                type="monotone"
                dataKey="value2"
                stroke="#22c55e"
                fill="url(#colorPredicted)"
                strokeWidth={2}
                strokeDasharray="5 5"
                name="Prédit"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Stock by Category */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-dark-200">Stock par Catégorie</h3>
            <button
              onClick={() => setCurrentPage('stock')}
              className="text-xs text-primary-400 hover:text-primary-300"
            >
              Voir tout →
            </button>
          </div>
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="50%" height={250}>
              <PieChart>
                <Pie
                  data={mockCategoryStock}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {mockCategoryStock.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex-1 space-y-2">
              {mockCategoryStock.map((cat, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[i] }}
                    />
                    <span className="text-dark-300">{cat.name}</span>
                  </div>
                  <span className="text-dark-200 font-medium">{cat.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Orders */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-dark-200">Commandes Hebdomadaires</h3>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={mockWeeklyOrders}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={12} />
              <YAxis stroke="#475569" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Commandes" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Critical Stock */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-dark-200">Alertes Stock Critique</h3>
            <span className="badge-danger">{criticalProducts.length}</span>
          </div>
          <div className="space-y-3 max-h-[200px] overflow-y-auto">
            {criticalProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-dark-800/40 border border-dark-700/30"
              >
                <div>
                  <p className="text-sm font-medium text-dark-200">{product.name}</p>
                  <p className="text-xs text-dark-400">{product.shelfLocation}</p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-sm font-bold ${
                      product.status === 'out_of_stock' ? 'text-red-400' : 'text-amber-400'
                    }`}
                  >
                    {product.quantity} {product.unit}
                  </p>
                  <p className="text-[10px] text-dark-500">
                    Min: {product.minThreshold}
                  </p>
                </div>
              </div>
            ))}
            {criticalProducts.length === 0 && (
              <p className="text-sm text-dark-500 text-center py-8">
                Aucune alerte critique
              </p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-dark-200">Activité Récente</h3>
            <button
              onClick={() => setCurrentPage('orders')}
              className="text-xs text-primary-400 hover:text-primary-300"
            >
              Tout voir →
            </button>
          </div>
          <div className="space-y-3 max-h-[200px] overflow-y-auto">
            {recentOrders.map((order) => {
              const statusColors: Record<string, string> = {
                pending: 'bg-amber-500',
                processing: 'bg-blue-500',
                robot_picking: 'bg-cyan-500',
                packing: 'bg-indigo-500',
                ready_for_shipping: 'bg-purple-500',
                in_transit: 'bg-orange-500',
                delivered: 'bg-emerald-500',
                cancelled: 'bg-red-500',
              };

              const statusLabels: Record<string, string> = {
                pending: 'En attente',
                processing: 'En traitement',
                robot_picking: 'Robot en collecte',
                packing: 'Emballage',
                ready_for_shipping: 'Prêt à expédier',
                in_transit: 'En transit',
                delivered: 'Livré',
                cancelled: 'Annulé',
              };

              return (
                <div
                  key={order.id}
                  className="flex items-center gap-3 p-2.5 rounded-lg bg-dark-800/40 border border-dark-700/30"
                >
                  <div
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      statusColors[order.status]
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-dark-200 truncate">
                      {order.clientName}
                    </p>
                    <p className="text-xs text-dark-400">
                      {statusLabels[order.status]} • {order.items.length} articles
                    </p>
                  </div>
                  <span className="text-xs text-dark-400 font-medium">
                    {order.totalAmount.toFixed(0)}€
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Anomalies Alert Banner */}
      {activeAnomalies.length > 0 && (
        <div
          className="card border-amber-500/30 bg-amber-500/5 cursor-pointer hover:bg-amber-500/10 transition-all"
          onClick={() => setCurrentPage('anomalies')}
        >
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-amber-400 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-300">
                {activeAnomalies.length} anomalie(s) détectée(s) nécessitant votre attention
              </p>
              <p className="text-xs text-amber-400/70 mt-0.5">
                {activeAnomalies.filter((a) => a.severity === 'critical').length} critique(s) •{' '}
                {activeAnomalies.filter((a) => a.severity === 'warning').length} avertissement(s)
              </p>
            </div>
            <span className="text-xs text-amber-400">Voir les détails →</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;

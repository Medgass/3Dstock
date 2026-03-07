import React, { useState, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Order, OrderStatus } from '../../types';
import {
  ShoppingCart,
  Search,
  Clock,
  CheckCircle2,
  Truck,
  Package,
  Bot,
  ArrowRight,
  AlertCircle,
  Coffee,
  UtensilsCrossed,
  Store,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const statusSteps: OrderStatus[] = [
  'pending',
  'processing',
  'robot_picking',
  'packing',
  'ready_for_shipping',
  'in_transit',
  'delivered',
];

const statusConfig: Record<
  OrderStatus,
  { label: string; icon: React.ReactNode; color: string; bgColor: string }
> = {
  pending: {
    label: 'En attente',
    icon: <Clock size={14} />,
    color: 'text-amber-400',
    bgColor: 'bg-amber-500/20 border-amber-500/30',
  },
  processing: {
    label: 'En traitement',
    icon: <Package size={14} />,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20 border-blue-500/30',
  },
  robot_picking: {
    label: 'Robot en collecte',
    icon: <Bot size={14} />,
    color: 'text-cyan-400',
    bgColor: 'bg-cyan-500/20 border-cyan-500/30',
  },
  packing: {
    label: 'Emballage',
    icon: <Package size={14} />,
    color: 'text-indigo-400',
    bgColor: 'bg-indigo-500/20 border-indigo-500/30',
  },
  ready_for_shipping: {
    label: 'Prêt à expédier',
    icon: <CheckCircle2 size={14} />,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20 border-purple-500/30',
  },
  in_transit: {
    label: 'En transit',
    icon: <Truck size={14} />,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/20 border-orange-500/30',
  },
  delivered: {
    label: 'Livré',
    icon: <CheckCircle2 size={14} />,
    color: 'text-emerald-400',
    bgColor: 'bg-emerald-500/20 border-emerald-500/30',
  },
  cancelled: {
    label: 'Annulé',
    icon: <AlertCircle size={14} />,
    color: 'text-red-400',
    bgColor: 'bg-red-500/20 border-red-500/30',
  },
};

const clientTypeIcon: Record<string, React.ReactNode> = {
  cafe: <Coffee size={16} />,
  restaurant: <UtensilsCrossed size={16} />,
  store: <Store size={16} />,
};

const OrderManagement: React.FC = () => {
  const { orders, updateOrderStatus, robots } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    let result = [...orders];
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(
        (o) =>
          o.clientName.toLowerCase().includes(s) ||
          o.id.toLowerCase().includes(s)
      );
    }
    if (statusFilter !== 'all') {
      result = result.filter((o) => o.status === statusFilter);
    }
    return result.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [orders, search, statusFilter]);

  const summary = useMemo(() => ({
    total: orders.length,
    pending: orders.filter((o) => o.status === 'pending').length,
    inProgress: orders.filter((o) =>
      ['processing', 'robot_picking', 'packing'].includes(o.status)
    ).length,
    ready: orders.filter((o) =>
      ['ready_for_shipping', 'in_transit'].includes(o.status)
    ).length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
    totalRevenue: orders.reduce((sum, o) => sum + o.totalAmount, 0),
  }), [orders]);

  const getNextStatus = (current: OrderStatus): OrderStatus | null => {
    const idx = statusSteps.indexOf(current);
    if (idx < 0 || idx >= statusSteps.length - 1) return null;
    return statusSteps[idx + 1];
  };

  const getCurrentStepIndex = (status: OrderStatus) => {
    if (status === 'cancelled') return -1;
    return statusSteps.indexOf(status);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">{summary.total}</p>
          <p className="text-xs text-dark-400">Total</p>
        </div>
        <div className="card text-center border-amber-500/20">
          <p className="text-2xl font-bold text-amber-400">{summary.pending}</p>
          <p className="text-xs text-dark-400">En attente</p>
        </div>
        <div className="card text-center border-blue-500/20">
          <p className="text-2xl font-bold text-blue-400">{summary.inProgress}</p>
          <p className="text-xs text-dark-400">En cours</p>
        </div>
        <div className="card text-center border-purple-500/20">
          <p className="text-2xl font-bold text-purple-400">{summary.ready}</p>
          <p className="text-xs text-dark-400">Expédition</p>
        </div>
        <div className="card text-center border-emerald-500/20">
          <p className="text-2xl font-bold text-emerald-400">{summary.delivered}</p>
          <p className="text-xs text-dark-400">Livrés</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">
            {summary.totalRevenue.toFixed(0)}€
          </p>
          <p className="text-xs text-dark-400">Revenus</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
            <input
              type="text"
              placeholder="Rechercher par client ou n° commande..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
            className="input w-auto"
          >
            <option value="all">Tous les statuts</option>
            {Object.entries(statusConfig).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filteredOrders.map((order) => {
          const config = statusConfig[order.status];
          const isExpanded = expandedOrder === order.id;
          const nextStatus = getNextStatus(order.status);
          const stepIndex = getCurrentStepIndex(order.status);
          const robot = order.robotAssigned
            ? robots.find((r) => r.id === order.robotAssigned)
            : null;

          return (
            <div key={order.id} className="card">
              {/* Order Header */}
              <div
                className="flex items-center justify-between cursor-pointer"
                onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-2 rounded-lg ${config.bgColor} border`}>
                    <span className={config.color}>{clientTypeIcon[order.clientType]}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold text-dark-200">
                        {order.clientName}
                      </h4>
                      <span className="text-xs text-dark-500 font-mono">{order.id}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className={`badge ${config.bgColor} ${config.color} border`}>
                        {config.icon}
                        <span className="ml-1">{config.label}</span>
                      </span>
                      <span className="text-xs text-dark-400">
                        {order.items.length} articles
                      </span>
                      <span className="text-xs text-dark-400">
                        Priorité:{' '}
                        <span
                          className={
                            order.priority === 'urgent'
                              ? 'text-red-400'
                              : order.priority === 'high'
                              ? 'text-amber-400'
                              : 'text-dark-300'
                          }
                        >
                          {order.priority}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-sm font-bold text-dark-200">
                      {order.totalAmount.toFixed(2)}€
                    </p>
                    <p className="text-xs text-dark-400">
                      {new Date(order.createdAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp size={16} className="text-dark-400" />
                  ) : (
                    <ChevronDown size={16} className="text-dark-400" />
                  )}
                </div>
              </div>

              {/* Expanded Content */}
              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-dark-700/50">
                  {/* Progress Steps */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      {statusSteps.map((step, i) => {
                        const stepConf = statusConfig[step];
                        const isActive = i <= stepIndex;
                        const isCurrent = i === stepIndex;
                        return (
                          <React.Fragment key={step}>
                            <div className="flex flex-col items-center">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
                                  isCurrent
                                    ? `${stepConf.bgColor} border-current ${stepConf.color}`
                                    : isActive
                                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                                    : 'bg-dark-800 border-dark-600 text-dark-500'
                                }`}
                              >
                                {isActive && !isCurrent ? (
                                  <CheckCircle2 size={14} />
                                ) : (
                                  stepConf.icon
                                )}
                              </div>
                              <span
                                className={`text-[10px] mt-1 text-center max-w-[60px] ${
                                  isActive ? 'text-dark-300' : 'text-dark-500'
                                }`}
                              >
                                {stepConf.label}
                              </span>
                            </div>
                            {i < statusSteps.length - 1 && (
                              <div
                                className={`flex-1 h-0.5 mx-1 ${
                                  i < stepIndex ? 'bg-emerald-500' : 'bg-dark-700'
                                }`}
                              />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Items */}
                    <div>
                      <h5 className="text-xs font-semibold text-dark-300 mb-2">Articles</h5>
                      <div className="space-y-2">
                        {order.items.map((item, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between p-2 rounded bg-dark-800/40 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              {item.picked ? (
                                <CheckCircle2 size={12} className="text-emerald-400" />
                              ) : (
                                <div className="w-3 h-3 rounded-full border border-dark-500" />
                              )}
                              <span className="text-dark-200">{item.productName}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-dark-400">x{item.quantity}</span>
                              <span className="text-dark-300 font-medium">
                                {(item.unitPrice * item.quantity).toFixed(2)}€
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Order Details */}
                    <div className="space-y-3">
                      <h5 className="text-xs font-semibold text-dark-300 mb-2">
                        Informations
                      </h5>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-dark-400">Client:</span>
                          <span className="ml-2 text-dark-200">{order.clientName}</span>
                        </div>
                        <div>
                          <span className="text-dark-400">Type:</span>
                          <span className="ml-2 text-dark-200 capitalize">
                            {order.clientType}
                          </span>
                        </div>
                        <div>
                          <span className="text-dark-400">Créée le:</span>
                          <span className="ml-2 text-dark-200">
                            {new Date(order.createdAt).toLocaleString('fr-FR')}
                          </span>
                        </div>
                        <div>
                          <span className="text-dark-400">Livraison estimée:</span>
                          <span className="ml-2 text-dark-200">
                            {new Date(order.estimatedDelivery).toLocaleString('fr-FR')}
                          </span>
                        </div>
                        {robot && (
                          <div className="col-span-2">
                            <span className="text-dark-400">Robot assigné:</span>
                            <span className="ml-2 text-cyan-400">{robot.name}</span>
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      {nextStatus && order.status !== 'cancelled' && (
                        <div className="flex gap-2 mt-3 pt-3 border-t border-dark-700/30">
                          <button
                            onClick={() => updateOrderStatus(order.id, nextStatus)}
                            className="btn-primary text-xs"
                          >
                            <ArrowRight size={14} />
                            Passer à: {statusConfig[nextStatus].label}
                          </button>
                          {order.status === 'pending' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'cancelled')}
                              className="btn-danger text-xs"
                            >
                              Annuler
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredOrders.length === 0 && (
          <div className="card text-center py-12">
            <ShoppingCart size={32} className="mx-auto text-dark-600 mb-2" />
            <p className="text-dark-400 text-sm">Aucune commande trouvée</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderManagement;

import React, { useState, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { SupplyOrderStatus } from '../../types';
import {
  Truck,
  Search,
  Star,
  Clock,
  CheckCircle2,
  Package,
  Phone,
  Mail,
  MapPin,
  TrendingUp,
  AlertCircle,
  ThumbsUp,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
} from 'lucide-react';

const supplyStatusConfig: Record<
  SupplyOrderStatus,
  { label: string; class: string }
> = {
  pending_approval: { label: 'En attente d\'approbation', class: 'badge-warning' },
  approved: { label: 'Approuvé', class: 'badge-info' },
  ordered: { label: 'Commandé', class: 'badge-info' },
  in_transit: { label: 'En transit', class: 'badge-info' },
  received: { label: 'Reçu', class: 'badge-success' },
  cancelled: { label: 'Annulé', class: 'badge-danger' },
};

const SupplierManagement: React.FC = () => {
  const { suppliers, supplyOrders, approveSupplyOrder } = useStore();
  const [activeTab, setActiveTab] = useState<'suppliers' | 'orders'>('suppliers');
  const [search, setSearch] = useState('');
  const [expandedSupplier, setExpandedSupplier] = useState<string | null>(null);

  const filteredSuppliers = useMemo(() => {
    if (!search) return suppliers;
    const s = search.toLowerCase();
    return suppliers.filter(
      (sup) =>
        sup.name.toLowerCase().includes(s) ||
        sup.contact.toLowerCase().includes(s)
    );
  }, [suppliers, search]);

  const pendingApprovals = supplyOrders.filter(
    (o) => o.status === 'pending_approval'
  ).length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Tabs */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setActiveTab('suppliers')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'suppliers'
              ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30'
              : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800/50'
          }`}
        >
          Fournisseurs ({suppliers.length})
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all relative ${
            activeTab === 'orders'
              ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30'
              : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800/50'
          }`}
        >
          Commandes Fournisseur ({supplyOrders.length})
          {pendingApprovals > 0 && (
            <span className="ml-2 bg-amber-500/20 text-amber-400 text-xs font-bold px-1.5 py-0.5 rounded-full border border-amber-500/30">
              {pendingApprovals}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'suppliers' && (
        <>
          {/* Search */}
          <div className="card">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
              <input
                type="text"
                placeholder="Rechercher un fournisseur..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9"
              />
            </div>
          </div>

          {/* Suppliers Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredSuppliers.map((supplier) => {
              const isExpanded = expandedSupplier === supplier.id;
              const supplierOrders = supplyOrders.filter(
                (o) => o.supplierId === supplier.id
              );

              return (
                <div key={supplier.id} className="card">
                  <div
                    className="flex items-start justify-between cursor-pointer"
                    onClick={() =>
                      setExpandedSupplier(isExpanded ? null : supplier.id)
                    }
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500/20 to-blue-500/20 border border-primary-500/30 flex items-center justify-center flex-shrink-0">
                        <Truck size={18} className="text-primary-400" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-dark-200">
                          {supplier.name}
                        </h4>
                        <p className="text-xs text-dark-400">{supplier.contact}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          {/* Rating */}
                          <div className="flex items-center gap-1">
                            <Star size={12} className="text-amber-400 fill-amber-400" />
                            <span className="text-xs text-amber-400 font-medium">
                              {supplier.rating}
                            </span>
                          </div>
                          {/* Reliability */}
                          <div className="flex items-center gap-1">
                            <ShieldCheck size={12} className="text-emerald-400" />
                            <span className="text-xs text-emerald-400">
                              {supplier.reliability}%
                            </span>
                          </div>
                          {/* Lead time */}
                          <div className="flex items-center gap-1">
                            <Clock size={12} className="text-dark-400" />
                            <span className="text-xs text-dark-400">
                              {supplier.leadTimeDays}j
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`badge ${
                          supplier.status === 'active'
                            ? 'badge-success'
                            : 'badge-danger'
                        }`}
                      >
                        {supplier.status === 'active' ? 'Actif' : 'Inactif'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp size={14} className="text-dark-400" />
                      ) : (
                        <ChevronDown size={14} className="text-dark-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-dark-700/30 space-y-3">
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <Mail size={12} className="text-dark-400" />
                          <span className="text-dark-300">{supplier.email}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone size={12} className="text-dark-400" />
                          <span className="text-dark-300">{supplier.phone}</span>
                        </div>
                        <div className="flex items-center gap-2 col-span-2">
                          <MapPin size={12} className="text-dark-400 flex-shrink-0" />
                          <span className="text-dark-300">{supplier.address}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-dark-400">Catégories:</span>
                        {supplier.categories.map((cat) => (
                          <span key={cat} className="badge-neutral capitalize">
                            {cat}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-xs p-2 rounded bg-dark-800/40">
                        <span className="text-dark-400">
                          Commandes actives: {supplier.activeOrders}
                        </span>
                        <span className="text-dark-400">
                          Total: {supplier.totalOrders}
                        </span>
                      </div>

                      {/* Supplier orders */}
                      {supplierOrders.length > 0 && (
                        <div>
                          <h5 className="text-xs font-semibold text-dark-300 mb-2">
                            Commandes récentes
                          </h5>
                          {supplierOrders.map((so) => (
                            <div
                              key={so.id}
                              className="flex items-center justify-between p-2 rounded bg-dark-800/30 text-xs"
                            >
                              <span className="text-dark-300 font-mono">{so.id}</span>
                              <span className={supplyStatusConfig[so.status].class}>
                                {supplyStatusConfig[so.status].label}
                              </span>
                              <span className="text-dark-200 font-medium">
                                {so.totalAmount.toFixed(0)}€
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {/* Pending Approvals Banner */}
          {pendingApprovals > 0 && (
            <div className="card border-amber-500/30 bg-amber-500/5">
              <div className="flex items-center gap-3">
                <AlertCircle size={18} className="text-amber-400" />
                <p className="text-sm text-amber-300">
                  {pendingApprovals} commande(s) en attente de votre approbation
                </p>
              </div>
            </div>
          )}

          {/* Supply Orders List */}
          {supplyOrders.map((order) => (
            <div key={order.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <h4 className="text-sm font-semibold text-dark-200">
                      {order.supplierName}
                    </h4>
                    <span className="text-xs text-dark-500 font-mono">{order.id}</span>
                    <span className={supplyStatusConfig[order.status].class}>
                      {supplyStatusConfig[order.status].label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-dark-400">
                    <span>
                      Créée: {new Date(order.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                    <span>
                      Livraison:{' '}
                      {new Date(order.expectedDelivery).toLocaleDateString('fr-FR')}
                    </span>
                    <span
                      className={
                        order.triggeredBy === 'ai' ? 'text-purple-400' : 'text-dark-400'
                      }
                    >
                      {order.triggeredBy === 'ai' ? '🤖 Déclenchée par IA' : 'Manuelle'}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-dark-200">
                    {order.totalAmount.toFixed(2)}€
                  </p>
                </div>
              </div>

              {/* Items */}
              <div className="mt-3 space-y-1">
                {order.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2 rounded bg-dark-800/30 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Package size={12} className="text-dark-400" />
                      <span className="text-dark-200">{item.productName}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-dark-400">x{item.quantity}</span>
                      <span className="text-dark-300 font-medium">
                        {(item.unitPrice * item.quantity).toFixed(2)}€
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Approval Actions */}
              {order.status === 'pending_approval' && (
                <div className="flex items-center gap-3 mt-4 pt-3 border-t border-dark-700/30">
                  <button
                    onClick={() => approveSupplyOrder(order.id)}
                    className="btn-success text-xs"
                  >
                    <ThumbsUp size={14} />
                    Approuver
                  </button>
                  <button className="btn-danger text-xs">
                    Rejeter
                  </button>
                  <p className="text-xs text-dark-500 ml-auto">
                    Validation requise du gestionnaire
                  </p>
                </div>
              )}

              {order.approvedBy && (
                <div className="mt-2 text-xs text-dark-500">
                  ✓ Approuvé par {order.approvedBy}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SupplierManagement;

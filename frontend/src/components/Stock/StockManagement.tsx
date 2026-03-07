import React, { useState, useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { Product, ProductCategory, StockStatus } from '../../types';
import {
  Package,
  Search,
  Filter,
  ArrowUpDown,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  BarChart3,
  ArrowDown,
  ArrowUp,
} from 'lucide-react';

const categoryLabels: Record<ProductCategory, string> = {
  beverages: 'Boissons',
  food: 'Alimentaire',
  dairy: 'Laitier',
  bakery: 'Boulangerie',
  cleaning: 'Nettoyage',
  packaging: 'Emballage',
  equipment: 'Équipement',
};

const statusConfig: Record<StockStatus, { label: string; class: string }> = {
  optimal: { label: 'Optimal', class: 'badge-success' },
  low: { label: 'Bas', class: 'badge-warning' },
  critical: { label: 'Critique', class: 'badge-danger' },
  overstock: { label: 'Surstock', class: 'badge-info' },
  out_of_stock: { label: 'Rupture', class: 'badge-danger' },
};

const StockManagement: React.FC = () => {
  const { products, stockMovements, updateProductQuantity } = useStore();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ProductCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StockStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'quantity' | 'status'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [expandedProduct, setExpandedProduct] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search) {
      const s = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(s) ||
          p.sku.toLowerCase().includes(s) ||
          p.shelfLocation.toLowerCase().includes(s)
      );
    }

    if (categoryFilter !== 'all') {
      result = result.filter((p) => p.category === categoryFilter);
    }

    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter);
    }

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
        case 'quantity':
          cmp = a.quantity - b.quantity;
          break;
        case 'status': {
          const order: Record<StockStatus, number> = {
            out_of_stock: 0,
            critical: 1,
            low: 2,
            optimal: 3,
            overstock: 4,
          };
          cmp = order[a.status] - order[b.status];
          break;
        }
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [products, search, categoryFilter, statusFilter, sortBy, sortDir]);

  const summary = useMemo(() => {
    const total = products.length;
    const critical = products.filter(
      (p) => p.status === 'critical' || p.status === 'out_of_stock'
    ).length;
    const low = products.filter((p) => p.status === 'low').length;
    const optimal = products.filter((p) => p.status === 'optimal').length;
    const overstock = products.filter((p) => p.status === 'overstock').length;
    const totalValue = products.reduce((sum, p) => sum + p.quantity * p.price, 0);
    return { total, critical, low, optimal, overstock, totalValue };
  }, [products]);

  const toggleSort = (field: 'name' | 'quantity' | 'status') => {
    if (sortBy === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  };

  const getStockPercentage = (p: Product) =>
    Math.min(100, Math.round((p.quantity / p.maxCapacity) * 100));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">{summary.total}</p>
          <p className="text-xs text-dark-400">Total Produits</p>
        </div>
        <div className="card text-center border-emerald-500/20">
          <p className="text-2xl font-bold text-emerald-400">{summary.optimal}</p>
          <p className="text-xs text-dark-400">Optimal</p>
        </div>
        <div className="card text-center border-amber-500/20">
          <p className="text-2xl font-bold text-amber-400">{summary.low}</p>
          <p className="text-xs text-dark-400">Stock Bas</p>
        </div>
        <div className="card text-center border-red-500/20">
          <p className="text-2xl font-bold text-red-400">{summary.critical}</p>
          <p className="text-xs text-dark-400">Critique/Rupture</p>
        </div>
        <div className="card text-center border-blue-500/20">
          <p className="text-2xl font-bold text-blue-400">{summary.overstock}</p>
          <p className="text-xs text-dark-400">Surstock</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">
            {(summary.totalValue / 1000).toFixed(1)}k€
          </p>
          <p className="text-xs text-dark-400">Valeur Totale</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
            <input
              type="text"
              placeholder="Rechercher un produit, SKU, emplacement..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as ProductCategory | 'all')}
            className="input w-auto"
          >
            <option value="all">Toutes catégories</option>
            {Object.entries(categoryLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          {/* Status filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StockStatus | 'all')}
            className="input w-auto"
          >
            <option value="all">Tous statuts</option>
            {Object.entries(statusConfig).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th
                  className="table-header cursor-pointer"
                  onClick={() => toggleSort('name')}
                >
                  <div className="flex items-center gap-1">
                    Produit
                    {sortBy === 'name' &&
                      (sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                  </div>
                </th>
                <th className="table-header">SKU</th>
                <th className="table-header">Catégorie</th>
                <th
                  className="table-header cursor-pointer"
                  onClick={() => toggleSort('quantity')}
                >
                  <div className="flex items-center gap-1">
                    Quantité
                    {sortBy === 'quantity' &&
                      (sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                  </div>
                </th>
                <th className="table-header">Remplissage</th>
                <th
                  className="table-header cursor-pointer"
                  onClick={() => toggleSort('status')}
                >
                  <div className="flex items-center gap-1">
                    Statut
                    {sortBy === 'status' &&
                      (sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                  </div>
                </th>
                <th className="table-header">Emplacement</th>
                <th className="table-header">Prix</th>
                <th className="table-header"></th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const pct = getStockPercentage(product);
                const isExpanded = expandedProduct === product.id;
                const productMovements = stockMovements.filter(
                  (m) => m.productId === product.id
                );

                return (
                  <React.Fragment key={product.id}>
                    <tr className="hover:bg-dark-800/30 transition-colors">
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <Package size={16} className="text-dark-400 flex-shrink-0" />
                          <span className="font-medium text-dark-200">{product.name}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="text-dark-400 font-mono text-xs">{product.sku}</span>
                      </td>
                      <td className="table-cell">
                        <span className="badge-neutral">
                          {categoryLabels[product.category]}
                        </span>
                      </td>
                      <td className="table-cell">
                        <span className="font-semibold text-dark-200">
                          {product.quantity}
                        </span>
                        <span className="text-dark-500 text-xs ml-1">
                          / {product.maxCapacity} {product.unit}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-2">
                          <div className="w-20 bg-dark-700 rounded-full h-1.5">
                            <div
                              className={`h-1.5 rounded-full transition-all ${
                                pct < 20
                                  ? 'bg-red-500'
                                  : pct < 40
                                  ? 'bg-amber-500'
                                  : pct > 90
                                  ? 'bg-blue-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs text-dark-400 w-8">{pct}%</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className={statusConfig[product.status].class}>
                          {statusConfig[product.status].label}
                        </span>
                      </td>
                      <td className="table-cell">
                        <div className="flex items-center gap-1 text-dark-400">
                          <MapPin size={12} />
                          <span className="text-xs">{product.shelfLocation}</span>
                        </div>
                      </td>
                      <td className="table-cell">
                        <span className="text-dark-200 font-medium">
                          {product.price.toFixed(2)}€
                        </span>
                      </td>
                      <td className="table-cell">
                        <button
                          onClick={() =>
                            setExpandedProduct(isExpanded ? null : product.id)
                          }
                          className="p-1 rounded hover:bg-dark-700 transition-colors text-dark-400"
                        >
                          {isExpanded ? (
                            <ChevronUp size={16} />
                          ) : (
                            <ChevronDown size={16} />
                          )}
                        </button>
                      </td>
                    </tr>

                    {/* Expanded details */}
                    {isExpanded && (
                      <tr>
                        <td colSpan={9} className="px-4 py-4 bg-dark-800/20 border-t border-dark-700/30">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Product details */}
                            <div className="space-y-3">
                              <h4 className="text-sm font-semibold text-dark-200">
                                Détails du Produit
                              </h4>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div>
                                  <span className="text-dark-400">Seuil minimum:</span>
                                  <span className="ml-2 text-dark-200">
                                    {product.minThreshold} {product.unit}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-dark-400">Capacité max:</span>
                                  <span className="ml-2 text-dark-200">
                                    {product.maxCapacity} {product.unit}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-dark-400">Poids unitaire:</span>
                                  <span className="ml-2 text-dark-200">
                                    {product.weight} kg
                                  </span>
                                </div>
                                <div>
                                  <span className="text-dark-400">Dernier réstock:</span>
                                  <span className="ml-2 text-dark-200">
                                    {new Date(product.lastRestocked).toLocaleDateString('fr-FR')}
                                  </span>
                                </div>
                                {product.expiryDate && (
                                  <div>
                                    <span className="text-dark-400">Date expiration:</span>
                                    <span className="ml-2 text-amber-400">
                                      {new Date(product.expiryDate).toLocaleDateString('fr-FR')}
                                    </span>
                                  </div>
                                )}
                                <div>
                                  <span className="text-dark-400">Valeur stock:</span>
                                  <span className="ml-2 text-dark-200">
                                    {(product.quantity * product.price).toFixed(2)}€
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Recent movements */}
                            <div className="space-y-3">
                              <h4 className="text-sm font-semibold text-dark-200">
                                Mouvements Récents
                              </h4>
                              {productMovements.length > 0 ? (
                                <div className="space-y-2">
                                  {productMovements.slice(0, 3).map((mv) => (
                                    <div
                                      key={mv.id}
                                      className="flex items-center gap-2 text-xs p-2 rounded bg-dark-800/40"
                                    >
                                      {mv.type === 'in' ? (
                                        <ArrowDown size={12} className="text-emerald-400" />
                                      ) : mv.type === 'out' ? (
                                        <ArrowUp size={12} className="text-red-400" />
                                      ) : (
                                        <ArrowUpDown size={12} className="text-amber-400" />
                                      )}
                                      <span className="text-dark-300 flex-1">
                                        {mv.type === 'in'
                                          ? `+${mv.quantity}`
                                          : mv.type === 'out'
                                          ? `-${mv.quantity}`
                                          : `${mv.quantity}`}{' '}
                                        {product.unit} • {mv.from} → {mv.to}
                                      </span>
                                      <span className="text-dark-500">
                                        {new Date(mv.timestamp).toLocaleTimeString('fr-FR', {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-dark-500">Aucun mouvement récent</p>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredProducts.length === 0 && (
          <div className="p-8 text-center">
            <Package size={32} className="mx-auto text-dark-600 mb-2" />
            <p className="text-dark-400 text-sm">Aucun produit trouvé</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default StockManagement;

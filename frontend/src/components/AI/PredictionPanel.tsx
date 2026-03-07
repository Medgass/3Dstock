import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Package,
  ShoppingCart,
  ArrowRight,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
} from 'recharts';
import { mockDemandHistory } from '../../data/mockData';

const PredictionPanel: React.FC = () => {
  const { predictions, setCurrentPage } = useStore();

  const summary = useMemo(() => ({
    totalPredictions: predictions.length,
    restockNeeded: predictions.filter((p) => p.recommendation === 'restock').length,
    highRisk: predictions.filter((p) => p.riskLevel === 'high').length,
    avgConfidence: Math.round(
      (predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length) * 100
    ),
  }), [predictions]);

  const radarData = predictions.map((p) => ({
    name: p.productName.length > 12 ? p.productName.substring(0, 12) + '...' : p.productName,
    stock: Math.round((p.currentStock / (p.currentStock + p.predictedDemand)) * 100),
    demand: Math.round((p.predictedDemand / (p.currentStock + p.predictedDemand)) * 100),
    confidence: Math.round(p.confidence * 100),
  }));

  const comparisonData = predictions.map((p) => ({
    name: p.productName.length > 10 ? p.productName.substring(0, 10) + '...' : p.productName,
    stock: p.currentStock,
    demande: p.predictedDemand,
  }));

  const getRecommendationConfig = (rec: string) => {
    switch (rec) {
      case 'restock':
        return { label: 'Réapprovisionner', icon: <TrendingUp size={14} />, color: 'text-red-400', bg: 'bg-red-500/10' };
      case 'reduce':
        return { label: 'Réduire', icon: <TrendingDown size={14} />, color: 'text-amber-400', bg: 'bg-amber-500/10' };
      case 'maintain':
        return { label: 'Maintenir', icon: <Minus size={14} />, color: 'text-emerald-400', bg: 'bg-emerald-500/10' };
      default:
        return { label: rec, icon: null, color: 'text-dark-400', bg: 'bg-dark-800' };
    }
  };

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'high':
        return 'badge-danger';
      case 'medium':
        return 'badge-warning';
      case 'low':
        return 'badge-success';
      default:
        return 'badge-neutral';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* AI Header */}
      <div className="card bg-gradient-to-r from-purple-500/10 to-blue-500/10 border-purple-500/20">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-purple-500/20 border border-purple-500/30">
            <Brain size={24} className="text-purple-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-dark-100 flex items-center gap-2">
              Module de Prédiction IA
              <Sparkles size={16} className="text-purple-400" />
            </h3>
            <p className="text-xs text-dark-400">
              Analyse basée sur l'historique des ventes, saisonnalité et tendances
            </p>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">{summary.totalPredictions}</p>
          <p className="text-xs text-dark-400">Analyses Actives</p>
        </div>
        <div className="card text-center border-red-500/20">
          <p className="text-2xl font-bold text-red-400">{summary.restockNeeded}</p>
          <p className="text-xs text-dark-400">Réapprovisionnements</p>
        </div>
        <div className="card text-center border-amber-500/20">
          <p className="text-2xl font-bold text-amber-400">{summary.highRisk}</p>
          <p className="text-xs text-dark-400">Risque Élevé</p>
        </div>
        <div className="card text-center border-emerald-500/20">
          <p className="text-2xl font-bold text-emerald-400">{summary.avgConfidence}%</p>
          <p className="text-xs text-dark-400">Confiance Moyenne</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Stock vs Demand Comparison */}
        <div className="card">
          <h4 className="text-sm font-semibold text-dark-200 mb-4 flex items-center gap-2">
            <BarChart3 size={16} className="text-primary-400" />
            Stock Actuel vs Demande Prédite (7j)
          </h4>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#475569" fontSize={10} angle={-15} />
              <YAxis stroke="#475569" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend />
              <Bar dataKey="stock" name="Stock Actuel" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              <Bar dataKey="demande" name="Demande Prédite" fill="#f59e0b" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar Chart */}
        <div className="card">
          <h4 className="text-sm font-semibold text-dark-200 mb-4">
            Analyse Multi-facteurs
          </h4>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#1e293b" />
              <PolarAngleAxis dataKey="name" stroke="#475569" fontSize={10} />
              <PolarRadiusAxis stroke="#334155" fontSize={10} />
              <Radar
                name="Stock"
                dataKey="stock"
                stroke="#3b82f6"
                fill="#3b82f6"
                fillOpacity={0.2}
              />
              <Radar
                name="Demande"
                dataKey="demand"
                stroke="#f59e0b"
                fill="#f59e0b"
                fillOpacity={0.2}
              />
              <Radar
                name="Confiance"
                dataKey="confidence"
                stroke="#22c55e"
                fill="#22c55e"
                fillOpacity={0.1}
              />
              <Legend />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Predictions List */}
      <div className="card">
        <h4 className="text-sm font-semibold text-dark-200 mb-4">
          Prédictions Détaillées
        </h4>
        <div className="space-y-3">
          {predictions
            .sort((a, b) => {
              const riskOrder = { high: 0, medium: 1, low: 2 };
              return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
            })
            .map((pred) => {
              const recConfig = getRecommendationConfig(pred.recommendation);
              const deficit = pred.predictedDemand - pred.currentStock;

              return (
                <div
                  key={pred.productId}
                  className="p-4 rounded-lg bg-dark-800/40 border border-dark-700/30 hover:border-dark-600/50 transition-all"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg ${recConfig.bg}`}>
                        <Package size={16} className={recConfig.color} />
                      </div>
                      <div>
                        <h5 className="text-sm font-medium text-dark-200">
                          {pred.productName}
                        </h5>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={getRiskBadge(pred.riskLevel)}>
                            Risque: {pred.riskLevel === 'high' ? 'Élevé' : pred.riskLevel === 'medium' ? 'Moyen' : 'Faible'}
                          </span>
                          <span className="text-xs text-dark-400">
                            Confiance: {Math.round(pred.confidence * 100)}%
                          </span>
                          <span className="text-xs text-dark-400">
                            Horizon: {pred.timeframe}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${recConfig.bg}`}>
                        {recConfig.icon}
                        <span className={`text-xs font-medium ${recConfig.color}`}>
                          {recConfig.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Metrics bar */}
                  <div className="grid grid-cols-4 gap-4 mt-3 pt-3 border-t border-dark-700/20">
                    <div>
                      <p className="text-xs text-dark-400">Stock Actuel</p>
                      <p className="text-sm font-semibold text-dark-200">
                        {pred.currentStock}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-dark-400">Demande Prédite</p>
                      <p className="text-sm font-semibold text-amber-400">
                        {pred.predictedDemand}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-dark-400">Écart</p>
                      <p
                        className={`text-sm font-semibold ${
                          deficit > 0 ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {deficit > 0 ? `-${deficit}` : `+${Math.abs(deficit)}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-dark-400">Quantité Suggérée</p>
                      <p className="text-sm font-semibold text-primary-400">
                        {pred.suggestedQuantity > 0 ? `+${pred.suggestedQuantity}` : '—'}
                      </p>
                    </div>
                  </div>

                  {/* Confidence bar */}
                  <div className="mt-2">
                    <div className="w-full bg-dark-700 rounded-full h-1">
                      <div
                        className="h-1 rounded-full bg-gradient-to-r from-primary-500 to-purple-500"
                        style={{ width: `${pred.confidence * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Weekly Demand Trend */}
      <div className="card">
        <h4 className="text-sm font-semibold text-dark-200 mb-4">
          Tendance de la Demande Hebdomadaire
        </h4>
        <p className="text-xs text-dark-400 mb-3">
          Comparaison entre la demande réelle et les prédictions IA sur les 7 derniers jours
        </p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={mockDemandHistory}>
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
            <Legend />
            <Bar dataKey="value" name="Demande Réelle" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            <Bar dataKey="value2" name="Prédiction IA" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PredictionPanel;

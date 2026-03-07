import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { AnomalyType } from '../../types';
import {
  AlertTriangle,
  Shield,
  CheckCircle2,
  AlertCircle,
  Info,
  Package,
  Bot,
  ArrowRight,
  Clock,
  Search,
  Eye,
  XCircle,
} from 'lucide-react';

const anomalyTypeConfig: Record<
  AnomalyType,
  { label: string; icon: React.ReactNode; color: string }
> = {
  stock_discrepancy: {
    label: 'Écart de Stock',
    icon: <Package size={16} />,
    color: 'text-amber-400',
  },
  unusual_demand: {
    label: 'Demande Inhabituelle',
    icon: <AlertTriangle size={16} />,
    color: 'text-blue-400',
  },
  delivery_error: {
    label: 'Erreur de Livraison',
    icon: <XCircle size={16} />,
    color: 'text-red-400',
  },
  missing_product: {
    label: 'Produit Manquant',
    icon: <Search size={16} />,
    color: 'text-red-400',
  },
  expired_product: {
    label: 'Produit Expiré',
    icon: <Clock size={16} />,
    color: 'text-amber-400',
  },
  robot_malfunction: {
    label: 'Dysfonctionnement Robot',
    icon: <Bot size={16} />,
    color: 'text-orange-400',
  },
};

const severityConfig = {
  critical: {
    label: 'Critique',
    class: 'badge-danger',
    borderColor: 'border-red-500/30',
    bgColor: 'bg-red-500/5',
  },
  warning: {
    label: 'Avertissement',
    class: 'badge-warning',
    borderColor: 'border-amber-500/30',
    bgColor: 'bg-amber-500/5',
  },
  info: {
    label: 'Information',
    class: 'badge-info',
    borderColor: 'border-blue-500/30',
    bgColor: 'bg-blue-500/5',
  },
};

const AnomalyDetection: React.FC = () => {
  const { anomalies, resolveAnomaly } = useStore();

  const activeAnomalies = useMemo(
    () => anomalies.filter((a) => !a.resolved),
    [anomalies]
  );

  const resolvedAnomalies = useMemo(
    () => anomalies.filter((a) => a.resolved),
    [anomalies]
  );

  const summary = useMemo(
    () => ({
      total: anomalies.length,
      active: activeAnomalies.length,
      critical: activeAnomalies.filter((a) => a.severity === 'critical').length,
      warning: activeAnomalies.filter((a) => a.severity === 'warning').length,
    }),
    [anomalies, activeAnomalies]
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="card bg-gradient-to-r from-red-500/10 to-amber-500/10 border-red-500/20">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/30">
            <Shield size={24} className="text-red-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-dark-100">
              Détection Intelligente d'Anomalies
            </h3>
            <p className="text-xs text-dark-400">
              Surveillance continue des écarts de stock, erreurs et dysfonctionnements
            </p>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">{summary.total}</p>
          <p className="text-xs text-dark-400">Total Détectées</p>
        </div>
        <div className="card text-center border-red-500/20">
          <p className="text-2xl font-bold text-red-400">{summary.active}</p>
          <p className="text-xs text-dark-400">Non Résolues</p>
        </div>
        <div className="card text-center border-red-500/20">
          <p className="text-2xl font-bold text-red-300">{summary.critical}</p>
          <p className="text-xs text-dark-400">Critiques</p>
        </div>
        <div className="card text-center border-amber-500/20">
          <p className="text-2xl font-bold text-amber-400">{summary.warning}</p>
          <p className="text-xs text-dark-400">Avertissements</p>
        </div>
      </div>

      {/* Active Anomalies */}
      <div>
        <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
          <AlertTriangle size={16} className="text-red-400" />
          Anomalies Actives ({activeAnomalies.length})
        </h4>
        <div className="space-y-3">
          {activeAnomalies
            .sort((a, b) => {
              const sevOrder = { critical: 0, warning: 1, info: 2 };
              return sevOrder[a.severity] - sevOrder[b.severity];
            })
            .map((anomaly) => {
              const typeConf = anomalyTypeConfig[anomaly.type];
              const sevConf = severityConfig[anomaly.severity];

              return (
                <div
                  key={anomaly.id}
                  className={`card ${sevConf.borderColor} ${sevConf.bgColor}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-lg bg-dark-800/50 ${typeConf.color}`}
                      >
                        {typeConf.icon}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="text-sm font-medium text-dark-200">
                            {typeConf.label}
                          </h5>
                          <span className={sevConf.class}>{sevConf.label}</span>
                        </div>
                        <p className="text-xs text-dark-300 mt-1">
                          {anomaly.description}
                        </p>
                        {anomaly.productName && (
                          <p className="text-xs text-dark-400 mt-1">
                            Produit: <span className="text-dark-300">{anomaly.productName}</span>
                          </p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs">
                          <span className="text-dark-400">
                            Détecté:{' '}
                            {new Date(anomaly.detectedAt).toLocaleString('fr-FR')}
                          </span>
                          <span className="text-dark-400">
                            Attendu:{' '}
                            <span className="text-emerald-400">{anomaly.expectedValue}</span>
                          </span>
                          <span className="text-dark-400">
                            Réel:{' '}
                            <span className="text-red-400">{anomaly.actualValue}</span>
                          </span>
                          <span className="text-dark-400">
                            Écart:{' '}
                            <span className="text-amber-400 font-medium">
                              {Math.abs(anomaly.expectedValue - anomaly.actualValue)}
                              {' '}
                              ({Math.round(
                                (Math.abs(anomaly.expectedValue - anomaly.actualValue) /
                                  anomaly.expectedValue) *
                                  100
                              )}%)
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => resolveAnomaly(anomaly.id)}
                      className="btn-success text-xs flex-shrink-0"
                    >
                      <CheckCircle2 size={14} />
                      Résoudre
                    </button>
                  </div>
                </div>
              );
            })}

          {activeAnomalies.length === 0 && (
            <div className="card text-center py-8 border-emerald-500/20 bg-emerald-500/5">
              <CheckCircle2 size={32} className="mx-auto text-emerald-400 mb-2" />
              <p className="text-sm text-emerald-300">Aucune anomalie active</p>
              <p className="text-xs text-dark-400 mt-1">
                Tous les indicateurs sont normaux
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Resolved Anomalies */}
      {resolvedAnomalies.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-400" />
            Anomalies Résolues ({resolvedAnomalies.length})
          </h4>
          <div className="space-y-2">
            {resolvedAnomalies.map((anomaly) => {
              const typeConf = anomalyTypeConfig[anomaly.type];
              return (
                <div
                  key={anomaly.id}
                  className="card opacity-60"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2 size={16} className="text-emerald-400 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm text-dark-300">{typeConf.label}</p>
                      <p className="text-xs text-dark-500">{anomaly.description}</p>
                    </div>
                    <span className="text-xs text-dark-500">
                      Résolu le{' '}
                      {anomaly.resolvedAt
                        ? new Date(anomaly.resolvedAt).toLocaleString('fr-FR')
                        : '—'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnomalyDetection;

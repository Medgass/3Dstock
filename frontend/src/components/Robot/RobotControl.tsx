import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { RobotStatus } from '../../types';
import {
  Bot,
  Battery,
  BatteryCharging,
  BatteryLow,
  BatteryWarning,
  MapPin,
  Activity,
  CheckCircle2,
  Zap,
  Wrench,
  Pause,
  Navigation,
  Package,
  Truck,
  Play,
  RotateCcw,
} from 'lucide-react';

const statusConfig: Record<
  RobotStatus,
  { label: string; icon: React.ReactNode; color: string; bg: string }
> = {
  idle: {
    label: 'En veille',
    icon: <Pause size={14} />,
    color: 'text-slate-400',
    bg: 'bg-slate-500/20 border-slate-500/30',
  },
  moving: {
    label: 'En déplacement',
    icon: <Navigation size={14} />,
    color: 'text-blue-400',
    bg: 'bg-blue-500/20 border-blue-500/30',
  },
  picking: {
    label: 'Collecte en cours',
    icon: <Package size={14} />,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/20 border-emerald-500/30',
  },
  delivering: {
    label: 'Livraison',
    icon: <Truck size={14} />,
    color: 'text-purple-400',
    bg: 'bg-purple-500/20 border-purple-500/30',
  },
  charging: {
    label: 'En charge',
    icon: <BatteryCharging size={14} />,
    color: 'text-amber-400',
    bg: 'bg-amber-500/20 border-amber-500/30',
  },
  maintenance: {
    label: 'Maintenance',
    icon: <Wrench size={14} />,
    color: 'text-red-400',
    bg: 'bg-red-500/20 border-red-500/30',
  },
};

const RobotControl: React.FC = () => {
  const { robots, orders, setCurrentPage } = useStore();

  const summary = useMemo(
    () => ({
      total: robots.length,
      active: robots.filter((r) => ['moving', 'picking', 'delivering'].includes(r.status)).length,
      idle: robots.filter((r) => r.status === 'idle').length,
      charging: robots.filter((r) => r.status === 'charging').length,
      avgBattery: Math.round(robots.reduce((sum, r) => sum + r.battery, 0) / robots.length),
      totalTasks: robots.reduce((sum, r) => sum + r.tasksCompleted, 0),
    }),
    [robots]
  );

  const getBatteryIcon = (level: number) => {
    if (level < 20) return <BatteryLow size={16} className="text-red-400" />;
    if (level < 50) return <BatteryWarning size={16} className="text-amber-400" />;
    return <Battery size={16} className="text-emerald-400" />;
  };

  const getBatteryColor = (level: number) => {
    if (level < 20) return 'bg-red-500';
    if (level < 50) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="card bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border-cyan-500/20">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-cyan-500/20 border border-cyan-500/30">
            <Bot size={24} className="text-cyan-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-dark-100">
              Contrôle des Robots Logistiques
            </h3>
            <p className="text-xs text-dark-400">
              Supervision en temps réel des robots AMR dans l'entrepôt
            </p>
          </div>
          <button
            onClick={() => setCurrentPage('warehouse3d')}
            className="btn-primary text-xs ml-auto"
          >
            <Navigation size={14} />
            Voir en 3D
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">{summary.total}</p>
          <p className="text-xs text-dark-400">Total Robots</p>
        </div>
        <div className="card text-center border-emerald-500/20">
          <p className="text-2xl font-bold text-emerald-400">{summary.active}</p>
          <p className="text-xs text-dark-400">Actifs</p>
        </div>
        <div className="card text-center border-slate-500/20">
          <p className="text-2xl font-bold text-slate-400">{summary.idle}</p>
          <p className="text-xs text-dark-400">En Veille</p>
        </div>
        <div className="card text-center border-amber-500/20">
          <p className="text-2xl font-bold text-amber-400">{summary.charging}</p>
          <p className="text-xs text-dark-400">En Charge</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">{summary.avgBattery}%</p>
          <p className="text-xs text-dark-400">Batterie Moy.</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-dark-100">{summary.totalTasks}</p>
          <p className="text-xs text-dark-400">Tâches Total</p>
        </div>
      </div>

      {/* Robot Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {robots.map((robot) => {
          const conf = statusConfig[robot.status];
          const assignedOrder = robot.currentOrderId
            ? orders.find((o) => o.id === robot.currentOrderId)
            : null;

          return (
            <div key={robot.id} className="card space-y-4">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-xl ${conf.bg} border`}>
                    <Bot size={24} className={conf.color} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-dark-200">{robot.name}</h4>
                    <span className={`badge ${conf.bg} ${conf.color} border mt-1`}>
                      {conf.icon}
                      <span className="ml-1">{conf.label}</span>
                    </span>
                  </div>
                </div>
                <div
                  className={`status-dot ${
                    ['moving', 'picking', 'delivering'].includes(robot.status)
                      ? 'active'
                      : robot.status === 'charging'
                      ? 'warning'
                      : robot.status === 'maintenance'
                      ? 'error'
                      : 'idle'
                  }`}
                />
              </div>

              {/* Battery */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 text-xs text-dark-400">
                    {getBatteryIcon(robot.battery)}
                    <span>Batterie</span>
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      robot.battery < 20
                        ? 'text-red-400'
                        : robot.battery < 50
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {robot.battery}%
                  </span>
                </div>
                <div className="w-full bg-dark-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${getBatteryColor(
                      robot.battery
                    )}`}
                    style={{ width: `${robot.battery}%` }}
                  />
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 rounded-lg bg-dark-800/50">
                  <div className="flex items-center gap-1.5 text-xs text-dark-400 mb-1">
                    <MapPin size={12} />
                    Position
                  </div>
                  <p className="text-xs text-dark-200 font-mono">
                    ({robot.position.x.toFixed(1)}, {robot.position.y.toFixed(1)},{' '}
                    {robot.position.z.toFixed(1)})
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-dark-800/50">
                  <div className="flex items-center gap-1.5 text-xs text-dark-400 mb-1">
                    <Zap size={12} />
                    Vitesse
                  </div>
                  <p className="text-xs text-dark-200 font-mono">{robot.speed} m/s</p>
                </div>
                <div className="p-2.5 rounded-lg bg-dark-800/50">
                  <div className="flex items-center gap-1.5 text-xs text-dark-400 mb-1">
                    <CheckCircle2 size={12} />
                    Tâches
                  </div>
                  <p className="text-sm text-dark-200 font-semibold">
                    {robot.tasksCompleted}
                  </p>
                </div>
                <div className="p-2.5 rounded-lg bg-dark-800/50">
                  <div className="flex items-center gap-1.5 text-xs text-dark-400 mb-1">
                    <Activity size={12} />
                    Activité
                  </div>
                  <p className={`text-xs font-medium ${conf.color}`}>
                    {conf.label}
                  </p>
                </div>
              </div>

              {/* Current task */}
              {robot.currentTask && (
                <div className="p-3 rounded-lg bg-primary-500/10 border border-primary-500/20">
                  <p className="text-xs text-primary-400 font-medium mb-1">
                    Tâche en cours
                  </p>
                  <p className="text-sm text-dark-200">{robot.currentTask}</p>
                  {assignedOrder && (
                    <p className="text-xs text-dark-400 mt-1">
                      Client: {assignedOrder.clientName} •{' '}
                      {assignedOrder.items.length} articles
                    </p>
                  )}
                </div>
              )}

              {/* Target position */}
              {robot.targetPosition && (
                <div className="flex items-center gap-2 text-xs text-dark-400">
                  <Navigation size={12} />
                  <span>
                    Destination: ({robot.targetPosition.x}, {robot.targetPosition.y},{' '}
                    {robot.targetPosition.z})
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2 pt-2 border-t border-dark-700/30">
                {robot.status === 'idle' && (
                  <button className="btn-primary text-xs flex-1">
                    <Play size={14} />
                    Démarrer
                  </button>
                )}
                {['moving', 'picking', 'delivering'].includes(robot.status) && (
                  <button className="btn-secondary text-xs flex-1">
                    <Pause size={14} />
                    Pause
                  </button>
                )}
                {robot.battery < 30 && robot.status !== 'charging' && (
                  <button className="btn-secondary text-xs flex-1">
                    <BatteryCharging size={14} />
                    Charger
                  </button>
                )}
                <button className="btn-secondary text-xs">
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RobotControl;

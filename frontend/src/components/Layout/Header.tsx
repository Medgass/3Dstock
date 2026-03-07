import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import {
  Bell,
  Search,
  Settings,
  User,
  Wifi,
  WifiOff,
  Clock,
} from 'lucide-react';

const Header: React.FC = () => {
  const { currentPage, notifications, setCurrentPage } = useStore();
  const [connected] = useState(true);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const pageTitle: Record<string, string> = {
    dashboard: 'Tableau de Bord',
    warehouse3d: 'Entrepôt 3D',
    stock: 'Gestion du Stock',
    orders: 'Commandes Clients',
    suppliers: 'Fournisseurs',
    predictions: 'Prédictions IA',
    anomalies: 'Détection d\'Anomalies',
    robots: 'Contrôle des Robots',
    notifications: 'Centre de Notifications',
  };

  const now = new Date();
  const timeStr = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateStr = now.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <header className="h-16 flex items-center justify-between px-6 border-b border-dark-700/50 bg-dark-900/40 backdrop-blur-sm flex-shrink-0">
      {/* Left: Page Title */}
      <div>
        <h2 className="text-lg font-semibold text-dark-100">
          {pageTitle[currentPage] || 'RobotStock'}
        </h2>
        <div className="flex items-center gap-2 text-xs text-dark-400">
          <Clock size={12} />
          <span>{dateStr} - {timeStr}</span>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative hidden md:block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
          <input
            type="text"
            placeholder="Rechercher..."
            className="bg-dark-800/60 border border-dark-700/50 rounded-lg pl-9 pr-4 py-2 text-sm
              text-dark-200 placeholder-dark-500 focus:outline-none focus:ring-2 focus:ring-primary-500/30 
              focus:border-primary-500/50 w-64 transition-all"
          />
        </div>

        {/* Connection Status */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium
            ${
              connected
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}
        >
          {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
          <span className="hidden sm:inline">{connected ? 'Connecté' : 'Déconnecté'}</span>
        </div>

        {/* Notifications */}
        <button
          onClick={() => setCurrentPage('notifications')}
          className="relative p-2 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800/50 transition-all"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 rounded-full text-[10px] flex items-center justify-center text-white font-bold animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Settings */}
        <button className="p-2 rounded-lg text-dark-400 hover:text-dark-200 hover:bg-dark-800/50 transition-all">
          <Settings size={20} />
        </button>

        {/* User */}
        <div className="flex items-center gap-2 pl-3 border-l border-dark-700/50">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
            <User size={16} className="text-white" />
          </div>
          <div className="hidden lg:block">
            <p className="text-sm font-medium text-dark-200">Admin</p>
            <p className="text-[10px] text-dark-400">Gestionnaire</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

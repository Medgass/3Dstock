import React from 'react';
import { useStore } from '../../store/useStore';
import { PageType } from '../../types';
import {
  LayoutDashboard,
  Box,
  Package,
  ShoppingCart,
  Truck,
  Brain,
  AlertTriangle,
  Bot,
  Bell,
  ChevronLeft,
  ChevronRight,
  Warehouse,
} from 'lucide-react';

interface NavItem {
  id: PageType;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

const Sidebar: React.FC = () => {
  const { currentPage, setCurrentPage, sidebarOpen, toggleSidebar, anomalies, orders } =
    useStore();

  const activeAnomalies = anomalies.filter((a) => !a.resolved).length;
  const pendingOrders = orders.filter(
    (o) => o.status === 'pending' || o.status === 'processing'
  ).length;

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Tableau de Bord', icon: <LayoutDashboard size={20} /> },
    { id: 'warehouse3d', label: 'Entrepôt 3D', icon: <Warehouse size={20} /> },
    { id: 'stock', label: 'Gestion Stock', icon: <Package size={20} /> },
    {
      id: 'orders',
      label: 'Commandes',
      icon: <ShoppingCart size={20} />,
      badge: pendingOrders,
    },
    { id: 'suppliers', label: 'Fournisseurs', icon: <Truck size={20} /> },
    { id: 'predictions', label: 'Prédictions IA', icon: <Brain size={20} /> },
    {
      id: 'anomalies',
      label: 'Anomalies',
      icon: <AlertTriangle size={20} />,
      badge: activeAnomalies,
    },
    { id: 'robots', label: 'Robots', icon: <Bot size={20} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={20} /> },
  ];

  return (
    <aside
      className={`fixed left-0 top-0 h-full z-40 flex flex-col bg-dark-900/95 backdrop-blur-xl 
        border-r border-dark-700/50 transition-all duration-300 ${
          sidebarOpen ? 'w-64' : 'w-20'
        }`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-dark-700/50">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-blue-600 flex items-center justify-center flex-shrink-0">
          <Box size={22} className="text-white" />
        </div>
        {sidebarOpen && (
          <div className="animate-fade-in">
            <h1 className="text-lg font-bold text-gradient">RobotStock</h1>
            <p className="text-[10px] text-dark-400 -mt-0.5">Gestion Intelligente</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = currentPage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200
                ${
                  isActive
                    ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30'
                    : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800/50'
                }
                ${!sidebarOpen ? 'justify-center' : ''}
              `}
              title={!sidebarOpen ? item.label : undefined}
            >
              <span className="flex-shrink-0 relative">
                {item.icon}
                {!sidebarOpen && item.badge && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full text-[9px] flex items-center justify-center text-white font-bold">
                    {item.badge}
                  </span>
                )}
              </span>
              {sidebarOpen && (
                <>
                  <span className="text-sm font-medium truncate">{item.label}</span>
                  {item.badge && item.badge > 0 && (
                    <span className="ml-auto bg-red-500/20 text-red-400 text-xs font-bold px-2 py-0.5 rounded-full border border-red-500/30">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </nav>

      {/* Toggle */}
      <div className="px-3 py-4 border-t border-dark-700/50">
        <button
          onClick={toggleSidebar}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg
            text-dark-400 hover:text-dark-200 hover:bg-dark-800/50 transition-all"
        >
          {sidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          {sidebarOpen && <span className="text-sm">Réduire</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

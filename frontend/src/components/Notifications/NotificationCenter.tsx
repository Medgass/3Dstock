import React, { useMemo, useState } from 'react';
import { useStore } from '../../store/useStore';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Info,
  Check,
  Trash2,
  Filter,
} from 'lucide-react';

const NotificationCenter: React.FC = () => {
  const { notifications, markNotificationRead, setCurrentPage } = useStore();
  const [filter, setFilter] = useState<'all' | 'unread' | 'action'>('all');

  const filtered = useMemo(() => {
    switch (filter) {
      case 'unread':
        return notifications.filter((n) => !n.read);
      case 'action':
        return notifications.filter((n) => n.actionRequired);
      default:
        return notifications;
    }
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const actionCount = notifications.filter((n) => n.actionRequired && !n.read).length;

  const getIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <AlertCircle size={18} className="text-red-400" />;
      case 'warning':
        return <AlertTriangle size={18} className="text-amber-400" />;
      case 'success':
        return <CheckCircle2 size={18} className="text-emerald-400" />;
      default:
        return <Info size={18} className="text-blue-400" />;
    }
  };

  const getBgColor = (type: string, read: boolean) => {
    if (read) return 'bg-dark-800/20';
    switch (type) {
      case 'error':
        return 'bg-red-500/5 border-red-500/20';
      case 'warning':
        return 'bg-amber-500/5 border-amber-500/20';
      case 'success':
        return 'bg-emerald-500/5 border-emerald-500/20';
      default:
        return 'bg-blue-500/5 border-blue-500/20';
    }
  };

  const handleNotificationClick = (n: typeof notifications[0]) => {
    markNotificationRead(n.id);
    if (n.relatedType === 'order') setCurrentPage('orders');
    else if (n.relatedType === 'supply') setCurrentPage('suppliers');
    else if (n.relatedType === 'anomaly') setCurrentPage('anomalies');
    else if (n.relatedType === 'robot') setCurrentPage('robots');
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 60) return `Il y a ${diffMins}min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    return date.toLocaleDateString('fr-FR');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary-500/20 border border-primary-500/30">
            <Bell size={20} className="text-primary-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-dark-100">Notifications</h3>
            <p className="text-xs text-dark-400">
              {unreadCount} non lue(s) • {actionCount} action(s) requise(s)
            </p>
          </div>
        </div>
        <button
          onClick={() =>
            notifications.forEach((n) => !n.read && markNotificationRead(n.id))
          }
          className="btn-secondary text-xs"
        >
          <Check size={14} />
          Tout marquer comme lu
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2">
        {[
          { id: 'all', label: 'Toutes', count: notifications.length },
          { id: 'unread', label: 'Non lues', count: unreadCount },
          { id: 'action', label: 'Actions requises', count: actionCount },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id as typeof filter)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === f.id
                ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30'
                : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800/50'
            }`}
          >
            {f.label} ({f.count})
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="space-y-2">
        {filtered.map((notification) => (
          <div
            key={notification.id}
            onClick={() => handleNotificationClick(notification)}
            className={`card cursor-pointer transition-all hover:translate-x-1 ${getBgColor(
              notification.type,
              notification.read
            )} ${!notification.read ? 'border' : ''}`}
          >
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                {getIcon(notification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4
                    className={`text-sm font-medium ${
                      notification.read ? 'text-dark-400' : 'text-dark-200'
                    }`}
                  >
                    {notification.title}
                  </h4>
                  {notification.actionRequired && !notification.read && (
                    <span className="badge-warning text-[10px]">Action requise</span>
                  )}
                  {!notification.read && (
                    <div className="w-2 h-2 rounded-full bg-primary-500 flex-shrink-0" />
                  )}
                </div>
                <p
                  className={`text-xs mt-0.5 ${
                    notification.read ? 'text-dark-500' : 'text-dark-300'
                  }`}
                >
                  {notification.message}
                </p>
                <p className="text-[10px] text-dark-500 mt-1">
                  {formatTime(notification.timestamp)}
                </p>
              </div>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="card text-center py-12">
            <Bell size={32} className="mx-auto text-dark-600 mb-2" />
            <p className="text-sm text-dark-400">Aucune notification</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NotificationCenter;

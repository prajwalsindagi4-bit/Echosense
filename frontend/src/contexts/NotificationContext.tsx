import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
}

interface NotificationContextType {
  notify: (type: NotificationType, title: string, message?: string) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const notify = useCallback((type: NotificationType, title: string, message?: string) => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    setNotifications((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 4000);
  }, []);

  const dismiss = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const icons: Record<NotificationType, React.ReactNode> = {
    success: <CheckCircle className="w-5 h-5 text-success" />,
    error: <AlertCircle className="w-5 h-5 text-danger" />,
    info: <Info className="w-5 h-5 text-accent-secondary" />,
    warning: <AlertTriangle className="w-5 h-5 text-warning" />,
  };

  const borderColors: Record<NotificationType, string> = {
    success: 'border-l-success',
    error: 'border-l-danger',
    info: 'border-l-accent-secondary',
    warning: 'border-l-warning',
  };

  return (
    <NotificationContext.Provider value={{ notify }}>
      {children}
      {/* Notification container */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`pointer-events-auto bg-bg-elevated border border-border ${borderColors[n.type]} border-l-4 rounded-lg p-4 shadow-lg animate-in slide-in-from-right fade-in duration-300`}
          >
            <div className="flex items-start gap-3">
              {icons[n.type]}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary">{n.title}</p>
                {n.message && (
                  <p className="text-xs text-text-secondary mt-1">{n.message}</p>
                )}
              </div>
              <button
                onClick={() => dismiss(n.id)}
                className="text-text-muted hover:text-text-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}


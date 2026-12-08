import React, { useState, useEffect } from 'react';
import {
  LifeBuoy,
  BookOpen,
  BarChart3,
  Settings,
  Phone,
  Building2,
  Bell,
  Ticket as TicketIcon,
} from 'lucide-react';
import { User } from '../../types';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';
import { helpdeskApi } from '../../services/helpdesk/helpdeskApi';
import { CustomerPortal } from './CustomerPortal';
import { AgentDeskView } from './AgentDeskView';
import { KnowledgeBaseView } from './KnowledgeBaseView';
import { HelpDeskAnalyticsView } from './HelpDeskAnalyticsView';
import { CallLogsView } from './CallLogsView';
import { CustomerOrgsView } from './CustomerOrgsView';
import { HelpDeskAdminSettings } from './HelpDeskAdminSettings';

interface HelpDeskShellProps {
  user: User;
}

type HelpDeskTab = 'tickets' | 'kb' | 'customers' | 'calls' | 'analytics' | 'settings';

export const HelpDeskShell: React.FC<HelpDeskShellProps> = ({ user }) => {
  const isAgent = user.role === 'admin' || user.role === 'staff';
  const [activeTab, setActiveTab] = useState<HelpDeskTab>('tickets');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);
  const [serverOnline, setServerOnline] = useState<boolean>(false);
  const [, setTick] = useState(0);

  const refresh = () => setTick((n) => n + 1);

  useEffect(() => {
    void (async () => {
      const ok = await helpdeskApi.checkHealth();
      setServerOnline(ok);
      if (ok) {
        await helpdeskStore.hydrateFromServer();
        refresh();
      }
    })();
  }, []);

  const notifications = helpdeskStore.listNotifications(user.id);
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const allTabs: Array<{ id: HelpDeskTab; label: string; icon: any; agentOnly?: boolean }> = [
    { id: 'tickets', label: isAgent ? 'Agent Desk' : 'My Tickets', icon: TicketIcon },
    { id: 'kb', label: 'Knowledge Base', icon: BookOpen },
    { id: 'customers', label: 'Customers', icon: Building2, agentOnly: true },
    { id: 'calls', label: 'Call Logs', icon: Phone, agentOnly: true },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, agentOnly: true },
    { id: 'settings', label: 'Settings', icon: Settings, agentOnly: true },
  ];
  const tabs = allTabs.filter((t) => !t.agentOnly || isAgent);

  return (
    <div className="shell py-8 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-box border border-line flex items-center justify-center">
            <LifeBuoy className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h1 className="font-display text-xl uppercase tracking-[0.14em] text-white font-bold">
              {isAgent ? 'HelpDesk Operations' : 'Client Support Center'}
            </h1>
            <p className="text-xs text-muted">
              {isAgent
                ? 'Manage client tickets, SLAs, teams, and knowledge base'
                : 'Submit support tickets, track SLA progress, and browse help articles'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`px-2.5 py-1 text-[10px] font-mono uppercase border ${
              serverOnline
                ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                : 'border-line text-muted bg-box'
            }`}
          >
            {serverOnline ? 'API Synced' : 'Local Mode'}
          </span>

          <div className="relative">
            <button
              onClick={() => setShowNotifs(!showNotifs)}
              className="relative p-2 bg-surface border border-line text-muted hover:text-white hover:border-accent"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 py-0.2 bg-accent text-white text-[10px] font-mono">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 mt-2 w-80 bg-surface border border-line shadow-xl z-40 max-h-80 overflow-y-auto">
                <div className="px-3 py-2 border-b border-line text-[10px] font-mono uppercase text-muted">
                  Notifications ({unreadCount} unread)
                </div>
                {notifications.length === 0 ? (
                  <div className="p-4 text-xs text-muted text-center">No notifications</div>
                ) : (
                  notifications.slice(0, 15).map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        helpdeskStore.markNotificationRead(n.id, user.id);
                        if (n.ticketId) {
                          setActiveTab('tickets');
                          setSelectedTicketId(n.ticketId);
                        }
                        setShowNotifs(false);
                        refresh();
                      }}
                      className={`w-full text-left px-3 py-2.5 border-b border-line text-xs hover:bg-box ${
                        n.isRead ? 'opacity-60' : 'bg-accent/5'
                      }`}
                    >
                      <div className="font-semibold text-white">{n.title}</div>
                      <div className="text-muted truncate">{n.message}</div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1 bg-surface border border-line p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setActiveTab(t.id);
              if (t.id !== 'tickets') setSelectedTicketId(null);
            }}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-display uppercase tracking-[0.14em] transition-colors ${
              activeTab === t.id
                ? 'bg-accent text-white font-semibold'
                : 'text-muted hover:text-white hover:bg-box'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      {activeTab === 'tickets' &&
        (isAgent ? (
          <AgentDeskView
            user={user}
            selectedTicketId={selectedTicketId}
            onSelectTicket={setSelectedTicketId}
            onRefresh={refresh}
          />
        ) : (
          <CustomerPortal
            user={user}
            selectedTicketId={selectedTicketId}
            onSelectTicket={setSelectedTicketId}
            onRefresh={refresh}
          />
        ))}

      {activeTab === 'kb' && <KnowledgeBaseView user={user} onRefresh={refresh} />}
      {activeTab === 'customers' && isAgent && <CustomerOrgsView user={user} onRefresh={refresh} />}
      {activeTab === 'calls' && isAgent && <CallLogsView user={user} onRefresh={refresh} />}
      {activeTab === 'analytics' && isAgent && <HelpDeskAnalyticsView />}
      {activeTab === 'settings' && isAgent && <HelpDeskAdminSettings user={user} onRefresh={refresh} />}
    </div>
  );
};

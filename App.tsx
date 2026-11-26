import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert } from 'lucide-react';
import { CoreApp, buildGeneratedContentFromProject } from './components/CoreApp';
import { Auth } from './components/Auth';
import { AdminConsole } from './components/admin/AdminConsole';
import { ClientBillingPage } from './components/ClientBillingPage';
import { UserProfilePage } from './components/UserProfilePage';
import { LicenseActivationModal } from './components/LicenseActivationModal';
import { ProductActivationGate } from './components/ProductActivationGate';
import { AppState, GeneratedContent, User, SubscriptionTier, ProjectSession } from './types';
import { authService } from './services/authService';
import { projectStore } from './services/projectStore';
import { sessionStore } from './services/sessionStore';
import { saasStore } from './services/saasStore';
import { licenseService } from './services/licenseService';
import { apiService } from './services/apiService';
import { auditLogger } from './services/auditLogger';
import { registerAiConfigAdapter } from './services/aiConfigService';
import { registerMcpStoreAdapter } from './services/mcpStoreService';
import { registerProjectSyncAdapter } from './services/projectSyncService';

// Wire SaaS store & server sync into core adapters
registerAiConfigAdapter(saasStore);
registerMcpStoreAdapter(saasStore);
registerProjectSyncAdapter({
  fetchProjectsWithStatus: () => apiService.fetchProjectsWithStatus(),
  saveProject: payload => apiService.saveProject(payload),
  deleteProject: id => apiService.deleteProject(id),
  logAudit: event => auditLogger.log(event as any)
});

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const cur = authService.getCurrentUser();
    if (cur) {
      sessionStore.migrateLegacyDraftIfNeeded(cur.id, cur.tenantId);
    }
    return cur;
  });
  const [businessSettings, setBusinessSettings] = useState(() => saasStore.getBusinessSettings());
  const [plans, setPlans] = useState(() => saasStore.getPlans());
  const [licenseInfo, setLicenseInfo] = useState(() => licenseService.getLicenseInfo());
  const [showLicenseModal, setShowLicenseModal] = useState<boolean>(false);

  const initialRestored = React.useMemo(() => {
    const cur = authService.getCurrentUser();
    if (!cur) {
      return {
        appState: AppState.LANDING,
        session: null as ProjectSession | null,
        content: null as GeneratedContent | null,
        interrupted: null as ProjectSession | null
      };
    }
    const active = sessionStore.getActiveSession(cur.id);
    if (!active) {
      try {
        const legacy = sessionStorage.getItem('srs_active_app_state') as AppState;
        if (legacy && Object.values(AppState).includes(legacy)) {
          if (legacy === AppState.ADMIN_CONSOLE && cur.role !== 'admin' && cur.role !== 'staff') {
            return { appState: AppState.DASHBOARD, session: null, content: null, interrupted: null };
          }
          if (legacy !== AppState.RESULT && legacy !== AppState.GENERATING) {
            return { appState: legacy, session: null, content: null, interrupted: null };
          }
        }
      } catch {}
      return { appState: AppState.DASHBOARD, session: null, content: null, interrupted: null };
    }

    if (active.appState === AppState.ADMIN_CONSOLE && cur.role !== 'admin' && cur.role !== 'staff') {
      return { appState: AppState.DASHBOARD, session: active, content: null, interrupted: null };
    }

    if (active.appState === AppState.GENERATING) {
      return { appState: AppState.DASHBOARD, session: active, content: null, interrupted: active };
    }

    if (active.appState === AppState.RESULT) {
      const all = projectStore.getAllProjects(cur);
      const matched =
        (active.projectId ? all.find(p => p.id === active.projectId) : undefined) ||
        all.find(p => p.name.trim().toLowerCase() === active.projectName.trim().toLowerCase());
      if (matched && matched.specsHierarchy && Object.keys(matched.specsHierarchy).length > 0) {
        return {
          appState: AppState.RESULT,
          session: active,
          content: buildGeneratedContentFromProject(matched),
          interrupted: null
        };
      }
      return { appState: AppState.DASHBOARD, session: active, content: null, interrupted: null };
    }

    if (active.appState === AppState.LANDING || active.appState === AppState.AUTH) {
      return { appState: AppState.DASHBOARD, session: active, content: null, interrupted: null };
    }

    return { appState: active.appState, session: active, content: null, interrupted: null };
  }, []);

  const [activeSession, setActiveSession] = useState<ProjectSession | null>(initialRestored.session);
  const [interruptedSession, setInterruptedSession] = useState<ProjectSession | null>(initialRestored.interrupted);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(initialRestored.content);
  const [appState, setAppStateState] = useState<AppState>(initialRestored.appState);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionTier>('pro');
  const [error, setError] = useState<string | null>(null);

  const setAppState = useCallback((nextState: AppState) => {
    setAppStateState(nextState);
    try {
      sessionStorage.setItem('srs_active_app_state', nextState);
    } catch {}
    const curUser = authService.getCurrentUser();
    if (curUser && nextState !== AppState.LANDING && nextState !== AppState.AUTH) {
      const updated = sessionStore.upsertActiveSession(curUser.id, {
        appState: nextState,
        tenantId: curUser.tenantId
      });
      setActiveSession(updated);
    }
  }, []);

  useEffect(() => {
    return saasStore.subscribe(() => {
      setBusinessSettings(saasStore.getBusinessSettings());
      setPlans(saasStore.getPlans());
    });
  }, []);

  useEffect(() => {
    return licenseService.subscribe(info => {
      setLicenseInfo(info);
    });
  }, []);

  useEffect(() => {
    saasStore.syncFromServer();
    projectStore.syncFromServer();
  }, [appState, user]);

  const handleOpenAuth = (mode: 'login' | 'register', plan?: SubscriptionTier) => {
    setAuthMode(mode);
    if (plan) setSelectedPlan(plan);
    setAppState(AppState.AUTH);
    setError(null);
  };

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    sessionStore.migrateLegacyDraftIfNeeded(loggedInUser.id, loggedInUser.tenantId);
    const existing = sessionStore.getActiveSession(loggedInUser.id);
    setActiveSession(existing);
    setAppState(AppState.DASHBOARD);
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setActiveSession(null);
    setInterruptedSession(null);
    try {
      sessionStorage.removeItem('srs_active_app_state');
      sessionStorage.removeItem('srs_admin_active_tab');
    } catch {}
    setAppStateState(AppState.LANDING);
  };

  const handlePlanUpdated = (newPlan: SubscriptionTier) => {
    if (user) {
      setUser({ ...user, plan: newPlan });
    }
  };

  const isAnnouncementVisible =
    Boolean(businessSettings.showAnnouncementBanner) &&
    Boolean(businessSettings.announcementBannerText) &&
    user?.role !== 'admin' &&
    user?.role !== 'staff' &&
    appState !== AppState.ADMIN_CONSOLE;

  const topBanners = (
    <>
      {isAnnouncementVisible && (
        <div className="w-full bg-accent/90 text-white py-2 px-4 text-xs font-display uppercase tracking-wider flex items-center justify-center gap-2 relative z-40 border-b border-accent/40 shadow-sm">
          <span className="font-semibold">{businessSettings.announcementBannerText}</span>
        </div>
      )}

      {businessSettings.maintenanceMode && (
        <div className="w-full bg-amber-500 text-ink py-2 px-4 text-xs font-display uppercase tracking-wider font-bold flex items-center justify-center gap-2 relative z-40">
          <span>⚠️ Maintenance Mode Active: Public account registrations are temporarily paused for platform upgrades.</span>
        </div>
      )}

      {!licenseInfo.isLicensed && !licenseInfo.isLocal && (
        <div className="w-full bg-accent text-white py-2 px-4 text-xs font-display flex flex-col sm:flex-row items-center justify-between gap-2 relative z-40 border-b border-accent/60 shadow-md">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              <strong>UNLICENSED INSTALLATION:</strong> SRS Genie is running in unverified mode on this host. Activate your Envato Purchase Code or Agape License Key to ensure uninterrupted spec synthesis.
            </span>
          </div>
          <button
            onClick={() => setShowLicenseModal(true)}
            className="btn btn-xs bg-white text-ink hover:bg-white/90 uppercase tracking-wider text-[10px] px-3 py-1 font-semibold whitespace-nowrap"
          >
            Activate License
          </button>
        </div>
      )}
    </>
  );

  return (
    <CoreApp
      user={user}
      isOssMode={false}
      editionLabel="SAAS"
      plans={plans}
      appState={appState}
      setAppState={setAppState}
      activeSession={activeSession}
      setActiveSession={setActiveSession}
      interruptedSession={interruptedSession}
      setInterruptedSession={setInterruptedSession}
      generatedContent={generatedContent}
      setGeneratedContent={setGeneratedContent}
      error={error}
      setError={setError}
      onOpenAuth={handleOpenAuth}
      onLogout={handleLogout}
      onNavigateToAdmin={() => {
        if (user?.role === 'admin' || user?.role === 'staff') {
          setAppState(AppState.ADMIN_CONSOLE);
        } else {
          setError('Access Denied: The Admin Console is restricted to Business Owners and Staff.');
        }
      }}
      onOpenClientSubscription={() => setAppState(AppState.BILLING)}
      onNavigateToProfile={() => setAppState(AppState.PROFILE)}
      topBanners={topBanners}
      gateOverlay={
        !licenseInfo.isLicensed ? (
          <ProductActivationGate
            onActivationSuccess={() => {
              licenseService.fetchLicenseStatus();
            }}
          />
        ) : undefined
      }
      extraStateRenderer={({ appState: curState, handleBackToDash, handleSelectExistingProject }) => (
        <>
          {curState === AppState.AUTH && (
            <div className="w-full animate-in fade-in duration-500 py-12">
              <Auth
                onLogin={handleLogin}
                initialMode={authMode}
                initialPlan={selectedPlan}
                onCancel={() => setAppState(AppState.LANDING)}
              />
            </div>
          )}

          {curState === AppState.ADMIN_CONSOLE && (
            <div className="w-full animate-in fade-in duration-500">
              {user?.role === 'admin' || user?.role === 'staff' ? (
                <AdminConsole onBackToDashboard={handleBackToDash} />
              ) : (
                <div className="p-10 agape-card max-w-md mx-auto text-center my-12">
                  <div className="eyebrow mb-2">Restricted Access</div>
                  <h3 className="font-display text-xl font-semibold text-white uppercase tracking-[0.06em] mb-2">
                    Access Restricted
                  </h3>
                  <p className="font-body text-xs text-muted mb-6">
                    The Admin Console is reserved exclusively for the Business Owner and authorized Staff members.
                  </p>
                  <button onClick={handleBackToDash} className="btn btn-sm btn--accent">
                    Return to Dashboard
                  </button>
                </div>
              )}
            </div>
          )}

          {curState === AppState.BILLING && user && (
            <div className="w-full animate-in fade-in duration-500">
              <ClientBillingPage
                user={user}
                onBack={handleBackToDash}
                onPlanUpdated={handlePlanUpdated}
                onNavigateToAdmin={() => setAppState(AppState.ADMIN_CONSOLE)}
              />
            </div>
          )}

          {curState === AppState.PROFILE && user && (
            <div className="w-full animate-in fade-in duration-500">
              <UserProfilePage
                user={user}
                onUpdateUser={updated => setUser(updated)}
                onNavigateToDashboard={handleBackToDash}
                onNavigateToBilling={() => setAppState(AppState.BILLING)}
                onOpenProject={proj => handleSelectExistingProject(proj)}
                onLogout={handleLogout}
              />
            </div>
          )}
        </>
      )}
      globalModals={
        <LicenseActivationModal
          isOpen={showLicenseModal}
          onClose={() => setShowLicenseModal(false)}
          isMandatory={!licenseInfo.isLicensed}
          onSuccess={() => {
            licenseService.fetchLicenseStatus();
          }}
        />
      }
    />
  );
}

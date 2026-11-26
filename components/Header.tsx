import React from 'react';
import { ScrollText, LogOut, User as UserIcon, ShieldAlert, Network, LayoutDashboard, Crown, CreditCard, BookmarkCheck, Cpu } from 'lucide-react';
import { User, AppState } from '../types';

interface HeaderProps {
  user?: User | null;
  currentAppState?: AppState;
  isOssMode?: boolean;
  editionLabel?: string;
  onOpenAiSettings?: () => void;
  onLogout?: () => void;
  onNavigateToAdmin?: () => void;
  onNavigateToMcp?: () => void;
  onNavigateToDashboard?: () => void;
  onNavigateToLanding?: () => void;
  onOpenClientSubscription?: () => void;
  onNavigateToProfile?: () => void;
  onOpenAuth?: (mode: 'login' | 'register') => void;
  onSaveSession?: () => void;
  sessionSavedAt?: string | null;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  currentAppState,
  isOssMode = false,
  editionLabel = isOssMode ? 'OSS' : 'SAAS',
  onOpenAiSettings,
  onLogout,
  onNavigateToAdmin,
  onNavigateToMcp,
  onNavigateToDashboard,
  onNavigateToLanding,
  onOpenClientSubscription,
  onNavigateToProfile,
  onOpenAuth,
  onSaveSession,
  sessionSavedAt
}) => {
  const isBusinessOwnerOrStaff = user?.role === 'admin' || user?.role === 'staff';
  const isClient = user?.role === 'client';

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-ink/95 backdrop-blur-md border-b border-line no-print">
      {/* Decorative top accent line */}
      <div className="h-0.5 bg-gradient-to-r from-accent via-accent to-transparent opacity-80" />

      <div className="shell h-16 flex items-center justify-between">
        {/* Brand */}
        <div
          onClick={user ? onNavigateToDashboard : onNavigateToLanding}
          className="flex items-center space-x-3 cursor-pointer group select-none"
        >
          <div className="w-8 h-8 bg-box border border-line flex items-center justify-center group-hover:border-accent transition-colors">
            <ScrollText className="w-4 h-4 text-accent" />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-lg tracking-[0.16em] text-white uppercase font-bold">
              SRS <span className="text-accent">GENIE</span>
            </span>
            <span className="badge--on text-[10px]">
              {editionLabel}
            </span>
          </div>
        </div>

        {/* Center Navigation Links for Authenticated Users or OSS Local Mode */}
        {(user || isOssMode) ? (
          <nav className="hidden md:flex items-center gap-1 bg-surface border border-line p-1">
            <button
              onClick={onNavigateToDashboard}
              className={`flex items-center gap-2 px-3 py-1.5 font-display text-xs tracking-[0.16em] uppercase transition-all ${
                currentAppState === AppState.DASHBOARD
                  ? 'bg-accent text-white font-semibold'
                  : 'text-muted hover:text-white hover:bg-box'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              {isClient || isOssMode ? 'Specifications' : 'Projects'}
            </button>

            <button
              onClick={onNavigateToMcp}
              className={`flex items-center gap-2 px-3 py-1.5 font-display text-xs tracking-[0.16em] uppercase transition-all ${
                currentAppState === AppState.MCP_HUB
                  ? 'bg-accent text-white font-semibold'
                  : 'text-muted hover:text-white hover:bg-box'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              MCP Gateway
            </button>

            {onOpenAiSettings && (
              <button
                onClick={onOpenAiSettings}
                className="flex items-center gap-2 px-3 py-1.5 font-display text-xs tracking-[0.16em] uppercase transition-all border-l border-line text-muted hover:text-white hover:bg-box"
              >
                <Cpu className="w-3.5 h-3.5 text-accent" />
                AI Settings
              </button>
            )}

            {/* ONLY Business Owner / Staff see Admin Console */}
            {isBusinessOwnerOrStaff && (
              <button
                onClick={onNavigateToAdmin}
                className={`flex items-center gap-2 px-3 py-1.5 font-display text-xs tracking-[0.16em] uppercase transition-all ${
                  currentAppState === AppState.ADMIN_CONSOLE
                    ? 'bg-accent text-white font-semibold'
                    : 'text-white hover:bg-accent/20 border-l border-line'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 text-accent" />
                Console
              </button>
            )}

            {/* Subscription & Billing Page Link */}
            {onOpenClientSubscription && (
              <button
                onClick={onOpenClientSubscription}
                className={`flex items-center gap-2 px-3 py-1.5 font-display text-xs tracking-[0.16em] uppercase transition-all border-l border-line ${
                  currentAppState === AppState.BILLING
                    ? 'bg-accent text-white font-semibold'
                    : 'text-muted hover:text-white hover:bg-box'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5 text-accent" />
                Billing
              </button>
            )}

            {/* Profile Page Link */}
            {onNavigateToProfile && (
              <button
                onClick={onNavigateToProfile}
                className={`flex items-center gap-2 px-3 py-1.5 font-display text-xs tracking-[0.16em] uppercase transition-all border-l border-line ${
                  currentAppState === AppState.PROFILE
                    ? 'bg-accent text-white font-semibold'
                    : 'text-muted hover:text-white hover:bg-box'
                }`}
              >
                <UserIcon className="w-3.5 h-3.5 text-accent" />
                Profile
              </button>
            )}
          </nav>
        ) : (
          /* Public Storefront Navigation for Visitors */
          <nav className="hidden md:flex items-center gap-6 font-display text-xs uppercase tracking-[0.16em] text-muted">
            <a
              href="#specs-architecture"
              className="hover:text-white transition-colors"
            >
              6-Tier Architecture
            </a>
            <a
              href="#mcp"
              className="hover:text-white transition-colors"
            >
              MCP Protocol
            </a>
            {!isOssMode && (
              <a
                href="#pricing"
                className="hover:text-white transition-colors"
              >
                Pricing Plans
              </a>
            )}
          </nav>
        )}

        {/* User Profile / Auth Action Buttons */}
        <div className="flex items-center space-x-3">
          {user ? (
            <div className="flex items-center gap-3">
              {/* Save Session Button during active workspace states */}
              {onSaveSession &&
                (currentAppState === AppState.WIZARD ||
                  currentAppState === AppState.RESULT ||
                  currentAppState === AppState.MCP_HUB ||
                  currentAppState === AppState.GENERATING) && (
                  <button
                    onClick={onSaveSession}
                    className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-box border border-line hover:border-accent text-white font-display text-[11px] uppercase tracking-[0.12em] transition-colors"
                    title={sessionSavedAt ? `Last saved at ${sessionSavedAt}` : 'Save current session to resume anytime'}
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 text-accent" />
                    <span>{sessionSavedAt ? `Saved ${sessionSavedAt}` : 'Save Session'}</span>
                  </button>
                )}

              {/* Role Indicator Badge */}
              <div className="hidden sm:flex items-center">
                {user.role === 'admin' && (
                  <span className="badge--on flex items-center gap-1.5">
                    <Crown className="w-3 h-3 text-accent" />
                    Business Owner
                  </span>
                )}
                {user.role === 'staff' && (
                  <span className="badge--off flex items-center gap-1.5 text-body">
                    <ShieldAlert className="w-3 h-3 text-accent" />
                    Staff Team
                  </span>
                )}
                {user.role === 'client' && (
                  <span className="badge--off flex items-center gap-1.5">
                    <UserIcon className="w-3 h-3 text-muted" />
                    Client
                  </span>
                )}
              </div>

              {/* User Identity (Clickable to open Profile) */}
              <div
                onClick={onNavigateToProfile}
                className="flex items-center gap-2 pl-3 border-l border-line cursor-pointer group select-none hover:opacity-90 transition-opacity"
                title="View & Edit Profile"
              >
                <div className="text-right hidden sm:block">
                  <div className="font-display text-xs font-semibold tracking-[0.08em] text-white uppercase leading-tight group-hover:text-accent transition-colors">
                    {user.name}
                  </div>
                  <div className="font-body text-[11px] text-muted tracking-normal">
                    {user.email}
                  </div>
                </div>
                <div className="w-8 h-8 bg-surface border border-line group-hover:border-accent flex items-center justify-center overflow-hidden transition-colors">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="User" className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon className="w-4 h-4 text-muted group-hover:text-white" />
                  )}
                </div>
              </div>

              <button
                onClick={onLogout}
                className="p-2 text-muted hover:text-accent hover:bg-box border border-transparent hover:border-line transition-all"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : isOssMode ? (
            <div className="flex items-center gap-3">
              {onSaveSession &&
                (currentAppState === AppState.WIZARD ||
                  currentAppState === AppState.RESULT ||
                  currentAppState === AppState.MCP_HUB ||
                  currentAppState === AppState.GENERATING) && (
                  <button
                    onClick={onSaveSession}
                    className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-box border border-line hover:border-accent text-white font-display text-[11px] uppercase tracking-[0.12em] transition-colors"
                    title={sessionSavedAt ? `Last saved at ${sessionSavedAt}` : 'Save current session to resume anytime'}
                  >
                    <BookmarkCheck className="w-3.5 h-3.5 text-accent" />
                    <span>{sessionSavedAt ? `Saved ${sessionSavedAt}` : 'Save Session'}</span>
                  </button>
                )}
              {onOpenAiSettings && (
                <button
                  onClick={onOpenAiSettings}
                  className="btn btn-sm btn--ghost flex items-center gap-1.5"
                >
                  <Cpu className="w-3.5 h-3.5 text-accent" />
                  <span className="hidden sm:inline">AI Keys</span>
                </button>
              )}
              <button
                onClick={onNavigateToDashboard}
                className="btn btn-sm btn--accent"
              >
                Open Workspace
              </button>
            </div>
          ) : (
            /* Unauthenticated Visitor CTA Buttons */
            <div className="flex items-center gap-3">
              <button
                onClick={() => onOpenAuth?.('login')}
                className="btn btn-sm btn--ghost"
              >
                Sign In
              </button>
              <button
                onClick={() => onOpenAuth?.('register')}
                className="btn btn-sm btn--accent"
              >
                Get Started
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

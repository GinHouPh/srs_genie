import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Database,
  Key,
  UserPlus,
  Settings,
  Rocket,
  Server,
  ShieldCheck,
  ShieldAlert,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Lock,
  Trash2
} from 'lucide-react';
import { InstallStatusResponse } from '../types';
import { apiService } from '../services/apiService';
import { licenseService } from '../services/licenseService';

interface SetupWizardProps {
  initialStatus: InstallStatusResponse;
  onInstallComplete: (installerDeleted: boolean) => void;
}

const STEPS = [
  { id: 1, title: 'Server Check', icon: Server },
  { id: 2, title: 'Database', icon: Database },
  { id: 3, title: 'License Key', icon: Key },
  { id: 4, title: 'Admin Account', icon: UserPlus },
  { id: 5, title: 'Quick Config', icon: Settings },
  { id: 6, title: 'Finish', icon: Rocket }
];

export const SetupWizard: React.FC<SetupWizardProps> = ({
  initialStatus,
  onInstallComplete
}) => {
  const [status, setStatus] = useState<InstallStatusResponse>(initialStatus);
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Step 2: Database
  const [dbHost, setDbHost] = useState('localhost');
  const [dbName, setDbName] = useState('');
  const [dbUser, setDbUser] = useState('');
  const [dbPass, setDbPass] = useState('');
  const [dbVerified, setDbVerified] = useState(Boolean(initialStatus.configExists));

  // Step 3: Mandatory License
  const [licenseKey, setLicenseKey] = useState('');
  const [licenseVerified, setLicenseVerified] = useState(Boolean(initialStatus.licenseActive));
  const [licenseDetails, setLicenseDetails] = useState<string | null>(null);

  // Step 4: Admin Account
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminCompany, setAdminCompany] = useState('SRS Genie Inc.');
  const [adminCreated, setAdminCreated] = useState(Boolean(initialStatus.adminConfigured));

  // Step 5: Optional Quick Config
  const [appName, setAppName] = useState('SRS Genie');
  const [geminiApiKey, setGeminiApiKey] = useState('');

  // Step 6: Finalize
  const [deleteInstaller, setDeleteInstaller] = useState(true);

  const currentDomain = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  const reqs = status.requirements;
  const extensionsOk = reqs
    ? Object.values(reqs.extensions || {}).every(Boolean)
    : false;
  const serverReady = Boolean(reqs?.phpOk && reqs?.apiWritable && extensionsOk);

  const clearAlerts = () => {
    setError(null);
    setInfoMsg(null);
  };

  const handleRecheckServer = async () => {
    clearAlerts();
    setLoading(true);
    const fresh = await apiService.getInstallStatus();
    setStatus(fresh);
    setLoading(false);
  };

  const handleTestDb = async () => {
    clearAlerts();
    setLoading(true);
    const res = await apiService.installerPost('test_db', {
      db_host: dbHost,
      db_name: dbName,
      db_user: dbUser,
      db_pass: dbPass
    });
    setLoading(false);
    if (res.success) {
      setInfoMsg(res.message || 'Database connection successful.');
    } else {
      setError(res.message || 'Database connection failed.');
    }
  };

  const handleSetupDb = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    setLoading(true);
    const res = await apiService.installerPost('setup_db', {
      db_host: dbHost,
      db_name: dbName,
      db_user: dbUser,
      db_pass: dbPass
    });
    setLoading(false);
    if (res.success) {
      setDbVerified(true);
      setInfoMsg(res.message || 'Database configured and migrated.');
      setStep(3);
    } else {
      setError(res.message || 'Failed to configure database.');
    }
  };

  const handleActivateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    const cleanKey = licenseKey.trim();
    if (!cleanKey) {
      setError('A valid Envato Purchase Code or Agape License Key is required.');
      return;
    }
    setLoading(true);
    const res = await apiService.installerPost('activate_license', {
      license_key: cleanKey
    });
    setLoading(false);
    if (res.success && res.valid) {
      setLicenseVerified(true);
      setLicenseDetails(`${res.tier?.toUpperCase() || 'ACTIVE'} • ${res.buyer || 'Verified Buyer'} (${res.boundDomain || currentDomain})`);
      setInfoMsg(res.message || 'License activated.');
      await licenseService.fetchLicenseStatus();
      setStep(4);
    } else {
      setError(res.message || 'License verification failed. A valid license is mandatory to install.');
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAlerts();
    if (adminPassword.length < 8) {
      setError('Admin password must be at least 8 characters.');
      return;
    }
    if (adminPassword !== adminConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    const res = await apiService.installerPost('create_admin', {
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      company: adminCompany
    });
    setLoading(false);
    if (res.success) {
      setAdminCreated(true);
      setInfoMsg(res.message || 'Super-admin account created.');
      setStep(5);
    } else {
      setError(res.message || 'Failed to create admin account.');
    }
  };

  const handleSaveSettings = async (skip: boolean) => {
    clearAlerts();
    if (skip) {
      setStep(6);
      return;
    }
    setLoading(true);
    const res = await apiService.installerPost('save_settings', {
      app_name: appName,
      gemini_api_key: geminiApiKey
    });
    setLoading(false);
    if (res.success) {
      setStep(6);
    } else {
      setError(res.message || 'Failed to save initial settings.');
    }
  };

  const handleFinalize = async () => {
    clearAlerts();
    setLoading(true);
    const res = await apiService.installerPost('finalize', {
      delete_installer: deleteInstaller
    });
    setLoading(false);
    if (res.success) {
      await licenseService.fetchLicenseStatus();
      onInstallComplete(Boolean(res.installerDeleted));
    } else {
      setError(res.message || 'Finalization failed.');
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-8 bg-canvas">
      <div className="w-full max-w-3xl bg-surface border-2 border-line shadow-2xl relative overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-accent via-rose-500 to-amber-500" />

        {/* Header */}
        <div className="p-6 sm:p-8 border-b border-line flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="eyebrow text-accent">FIRST-RUN INSTALLATION WIZARD</div>
            <h1 className="font-display text-2xl font-bold text-white uppercase tracking-wider mt-1">
              SRS Genie Setup
            </h1>
          </div>
          <div className="text-xs font-mono text-muted bg-box border border-line px-3 py-1.5">
            Host: <span className="text-white font-semibold">{currentDomain}</span>
          </div>
        </div>

        {/* Stepper */}
        <div className="px-6 sm:px-8 py-4 border-b border-line bg-box/60 grid grid-cols-3 sm:grid-cols-6 gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = s.id === step;
            const done = s.id < step;
            return (
              <div
                key={s.id}
                className={`flex items-center gap-2 px-2.5 py-2 border text-[11px] font-display uppercase tracking-wider ${
                  active
                    ? 'border-accent bg-accent/10 text-white'
                    : done
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                      : 'border-line text-muted'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{s.title}</span>
              </div>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-4 bg-accent/10 border-l-4 border-accent text-accent text-xs flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <div>{error}</div>
            </div>
          )}

          {infoMsg && (
            <div className="p-4 bg-emerald-500/10 border-l-4 border-emerald-500 text-emerald-400 text-xs flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <div>{infoMsg}</div>
            </div>
          )}

          {/* STEP 1: SERVER CHECK */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-white uppercase tracking-wider">
                  1. Environment Pre-Flight Check
                </h2>
                <p className="text-xs text-muted mt-1">
                  Verify PHP runtime, extensions, and write permissions for <code className="text-white">api/</code> before configuring the database.
                </p>
              </div>

              <div className="divide-y divide-line border border-line bg-box">
                <div className="px-4 py-3 flex items-center justify-between text-xs">
                  <span className="text-white">PHP Version (&ge; 8.1)</span>
                  <span className={`flex items-center gap-1.5 font-mono ${reqs?.phpOk ? 'text-emerald-400' : 'text-accent'}`}>
                    {reqs?.phpOk ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {reqs?.phpVersion || 'Unknown'}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between text-xs">
                  <span className="text-white">Directory Writable (<code className="text-muted">api/</code>)</span>
                  <span className={`flex items-center gap-1.5 font-mono ${reqs?.apiWritable ? 'text-emerald-400' : 'text-accent'}`}>
                    {reqs?.apiWritable ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {reqs?.apiWritable ? 'Writable' : 'Read-Only'}
                  </span>
                </div>
                {reqs?.extensions && Object.entries(reqs.extensions).map(([ext, ok]) => (
                  <div key={ext} className="px-4 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-muted font-mono">ext-{ext}</span>
                    <span className={`flex items-center gap-1.5 ${ok ? 'text-emerald-400' : 'text-accent'}`}>
                      {ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      {ok ? 'Loaded' : 'Missing'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleRecheckServer}
                  disabled={loading}
                  className="btn btn-sm btn--ghost flex items-center gap-2"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Re-check
                </button>
                <button
                  type="button"
                  onClick={() => { clearAlerts(); setStep(2); }}
                  disabled={!serverReady}
                  className="btn btn-sm btn--accent flex items-center gap-2 disabled:opacity-50"
                >
                  Continue to Database
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: DATABASE SETUP */}
          {step === 2 && (
            <form onSubmit={handleSetupDb} className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white uppercase tracking-wider">
                  2. MySQL Database Configuration
                </h2>
                <p className="text-xs text-muted mt-1">
                  Enter your MySQL credentials. The wizard will generate <code className="text-white">api/config.php</code> and initialize all tables.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Database Host</label>
                  <input
                    type="text"
                    required
                    value={dbHost}
                    onChange={(e) => setDbHost(e.target.value)}
                    placeholder="localhost"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Database Name</label>
                  <input
                    type="text"
                    required
                    value={dbName}
                    onChange={(e) => setDbName(e.target.value)}
                    placeholder="srs_genie"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Database User</label>
                  <input
                    type="text"
                    required
                    value={dbUser}
                    onChange={(e) => setDbUser(e.target.value)}
                    placeholder="db_user"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Database Password</label>
                  <input
                    type="password"
                    value={dbPass}
                    onChange={(e) => setDbPass(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { clearAlerts(); setStep(1); }}
                  className="btn btn-sm btn--ghost flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleTestDb}
                    disabled={loading}
                    className="btn btn-sm btn--ghost"
                  >
                    Test Connection
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-sm btn--accent flex items-center gap-2"
                  >
                    {loading ? 'Migrating...' : 'Save & Migrate Tables'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* STEP 3: MANDATORY LICENSE ACTIVATION */}
          {step === 3 && (
            <form onSubmit={handleActivateLicense} className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-display uppercase tracking-widest text-accent mb-1">
                    <Lock className="w-3 h-3" />
                    Mandatory Step — Cannot Be Skipped
                  </div>
                  <h2 className="font-display text-lg font-semibold text-white uppercase tracking-wider">
                    3. Activate Software License
                  </h2>
                  <p className="text-xs text-muted mt-1">
                    Enter your Envato Purchase Code or Agape License Key to bind this installation to <strong className="text-white">{currentDomain}</strong>.
                  </p>
                </div>
              </div>

              {licenseVerified && licenseDetails && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/40 text-emerald-400 text-xs flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Active License: {licenseDetails}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">
                  Envato Purchase Code / Agape License Key
                </label>
                <input
                  type="text"
                  required
                  value={licenseKey}
                  onChange={(e) => setLicenseKey(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx or AGAPE-XXXX-XXXX"
                  className="w-full bg-box border border-line px-3 py-2.5 text-xs font-mono text-white focus:border-accent outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => { clearAlerts(); setStep(2); }}
                  className="btn btn-sm btn--ghost flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <div className="flex items-center gap-3">
                  {licenseVerified && (
                    <button
                      type="button"
                      onClick={() => { clearAlerts(); setStep(4); }}
                      className="btn btn-sm btn--ghost flex items-center gap-1.5"
                    >
                      Continue
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn btn-sm btn--accent flex items-center gap-2"
                  >
                    {loading ? 'Verifying...' : 'Verify & Activate License'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* STEP 4: ADMIN ACCOUNT */}
          {step === 4 && (
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white uppercase tracking-wider">
                  4. Create Super-Admin Account
                </h2>
                <p className="text-xs text-muted mt-1">
                  Replace default credentials with your own owner account for the Admin Console.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Company / Organization</label>
                  <input
                    type="text"
                    value={adminCompany}
                    onChange={(e) => setAdminCompany(e.target.value)}
                    placeholder="Acme Corp"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="owner@yourdomain.com"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminConfirmPassword}
                    onChange={(e) => setAdminConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => { clearAlerts(); setStep(3); }}
                  className="btn btn-sm btn--ghost flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-sm btn--accent flex items-center gap-2"
                >
                  {loading ? 'Creating...' : 'Create Admin Account'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 5: OPTIONAL QUICK CONFIG */}
          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white uppercase tracking-wider">
                  5. Quick Configuration (Optional)
                </h2>
                <p className="text-xs text-muted mt-1">
                  Optionally set your workspace brand name and Gemini API key now, or configure all providers later in the Admin Console.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Application / Brand Name</label>
                  <input
                    type="text"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                    placeholder="SRS Genie"
                    className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-display uppercase tracking-widest text-muted mb-1.5">Gemini API Key (Optional)</label>
                  <input
                    type="password"
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    placeholder="AIza..."
                    className="w-full bg-box border border-line px-3 py-2 text-xs font-mono text-white focus:border-accent outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => { clearAlerts(); setStep(4); }}
                  className="btn btn-sm btn--ghost flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleSaveSettings(true)}
                    className="btn btn-sm btn--ghost"
                  >
                    Skip for Now
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveSettings(false)}
                    disabled={loading}
                    className="btn btn-sm btn--accent flex items-center gap-2"
                  >
                    Save & Continue
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: FINALIZE & DELETE INSTALLER */}
          {step === 6 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-lg font-semibold text-white uppercase tracking-wider">
                  6. Finalize Installation & Lock Installer
                </h2>
                <p className="text-xs text-muted mt-1">
                  Review your setup checklist below, lock the installation, and remove the installer endpoint.
                </p>
              </div>

              <div className="divide-y divide-line border border-line bg-box text-xs">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-white">Database Configured & Migrated</span>
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {dbVerified ? 'Ready' : 'Pending'}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-white">Mandatory License Activated</span>
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {licenseVerified ? 'Verified' : 'Required'}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-white">Super-Admin Account Created</span>
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {adminCreated ? adminEmail || 'Configured' : 'Ready'}
                  </span>
                </div>
              </div>

              <label className="flex items-start gap-3 p-4 bg-box border border-line cursor-pointer">
                <input
                  type="checkbox"
                  checked={deleteInstaller}
                  onChange={(e) => setDeleteInstaller(e.target.checked)}
                  className="mt-0.5 accent-rose-600"
                />
                <div className="text-xs">
                  <div className="text-white font-semibold flex items-center gap-1.5">
                    <Trash2 className="w-3.5 h-3.5 text-accent" />
                    Automatically delete <code className="text-accent">api/install.php</code> after locking (Recommended)
                  </div>
                  <p className="text-muted mt-1">
                    Writes <code className="text-white">api/.installed</code> to permanently disable the wizard and removes the installer script from disk.
                  </p>
                </div>
              </label>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => { clearAlerts(); setStep(5); }}
                  className="btn btn-sm btn--ghost flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleFinalize}
                  disabled={loading}
                  className="btn btn-sm btn--accent flex items-center gap-2"
                >
                  <Rocket className="w-4 h-4" />
                  {loading ? 'Finalizing...' : 'Complete Setup & Launch App'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

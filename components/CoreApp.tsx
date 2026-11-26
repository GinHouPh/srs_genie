import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './Header';
import { LandingPage } from './LandingPage';
import { WizardForm } from './WizardForm';
import { DocumentPreview } from './DocumentPreview';
import { Dashboard } from './Dashboard';
import { McpHub } from './McpHub';
import { AgentGenerationViewport } from './AgentGenerationViewport';
import {
  AppState,
  ProjectInput,
  GeneratedContent,
  User,
  SubscriptionTier,
  PricingPlan,
  GenerationProgressState,
  GenerationPhase,
  GenerationPhaseId,
  ProjectSession,
  PreviewSessionState,
  SRSFormData
} from '../types';
import { generateComprehensiveSpecPackage, downloadSpecsZip } from '../services/specGeneratorService';
import { aiConfigService } from '../services/aiConfigService';
import { projectStore, SavedProjectRecord } from '../services/projectStore';
import { sessionStore } from '../services/sessionStore';

export function buildGeneratedContentFromProject(proj: SavedProjectRecord): GeneratedContent {
  return {
    srsMarkdown: (proj.specsHierarchy?.['foundation/brief.md'] || '') + '\n\n' + (proj.specsHierarchy?.['architecture/system_design.md'] || ''),
    agentContext: proj.specsHierarchy?.['_index.md'] || '',
    implementationTasks:
      proj.vibeTasks && proj.vibeTasks.length > 0
        ? proj.vibeTasks
        : [
            {
              id: 'TASK-001',
              title: 'Initialize Project Repository & Configuration',
              description: 'Base framework setup, linters, tsconfig, and containerization configs.',
              prompt: 'Initialize the repository using .specs/implementation/coding_standards.md and .specs/implementation/infrastructure.md.',
              type: 'setup',
              status: 'done',
              complexity: 'XS'
            },
            {
              id: 'TASK-002',
              title: 'Configure Database & Run Initial Migrations',
              description: 'Create database tables, indexes, triggers, and migrations from database_schema.md.',
              prompt: 'Execute SQL migrations specified in .specs/contracts/database_schema.md.',
              type: 'database',
              status: 'todo',
              complexity: 'S'
            },
            {
              id: 'TASK-003',
              title: 'Implement Authentication & RBAC Middleware',
              description: 'Build JWT registration, login, and permission verification guards.',
              prompt: 'Implement auth routes per .specs/contracts/api_contracts.md.',
              type: 'backend',
              status: 'todo',
              complexity: 'M'
            }
          ],
    specsHierarchy: proj.specsHierarchy || {},
    strategicPlans: proj.strategicPlans,
    projectMeta: {
      projectName: proj.name,
      description: `Specification suite for ${proj.name}`,
      techStack: ['Node.js', 'PostgreSQL', 'React 19', 'Tailwind CSS'],
      timeline: (proj.formData?.['project_overview']?.['expected_timeline'] as string) || '3-4 months',
      budget: (proj.formData?.['project_overview']?.['budget_range'] as string) || '$25,000'
    }
  };
}

export interface CoreAppExtraContext {
  appState: AppState;
  setAppState: (next: AppState) => void;
  handleBackToDash: () => void;
  handleSelectExistingProject: (proj: SavedProjectRecord) => Promise<void>;
}

export interface CoreAppProps {
  user: User | null;
  isOssMode?: boolean;
  editionLabel?: string;
  plans?: PricingPlan[];
  appState: AppState;
  setAppState: (next: AppState) => void;
  activeSession: ProjectSession | null;
  setActiveSession: (sess: ProjectSession | null) => void;
  interruptedSession: ProjectSession | null;
  setInterruptedSession: (sess: ProjectSession | null) => void;
  generatedContent: GeneratedContent | null;
  setGeneratedContent: (content: GeneratedContent | null) => void;
  error: string | null;
  setError: (err: string | null) => void;
  onOpenAuth?: (mode: 'login' | 'register', plan?: SubscriptionTier) => void;
  onLogout?: () => void;
  onNavigateToAdmin?: () => void;
  onOpenClientSubscription?: () => void;
  onNavigateToProfile?: () => void;
  onOpenAiSettings?: () => void;
  topBanners?: React.ReactNode;
  gateOverlay?: React.ReactNode;
  extraStateRenderer?: (ctx: CoreAppExtraContext) => React.ReactNode;
  globalModals?: React.ReactNode;
}

export const CoreApp: React.FC<CoreAppProps> = ({
  user,
  isOssMode = false,
  editionLabel,
  plans = [],
  appState,
  setAppState,
  activeSession,
  setActiveSession,
  interruptedSession,
  setInterruptedSession,
  generatedContent,
  setGeneratedContent,
  error,
  setError,
  onOpenAuth,
  onLogout,
  onNavigateToAdmin,
  onOpenClientSubscription,
  onNavigateToProfile,
  onOpenAiSettings,
  topBanners,
  gateOverlay,
  extraStateRenderer,
  globalModals
}) => {
  const [sessionSavedAt, setSessionSavedAt] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(activeSession?.projectId);
  const [activeProjectName, setActiveProjectName] = useState<string>(activeSession?.projectName || 'My Project');
  const [activeModelId, setActiveModelId] = useState<string>(activeSession?.selectedModelId || 'gemini-2.5-flash');

  const initialPhases: GenerationPhase[] = [
    { id: 'intake', name: 'Form Intake & Requirements Consolidation', description: 'Consolidate 15-section questionnaire', status: 'completed' },
    { id: 'strategic_planning', name: '9 Staging Plans Synthesis', description: 'Agent drafts Parent Project Plan, PRD, designs, architecture, tech specs, roadmap, risk, QA, deploy', status: 'pending' },
    { id: 'reading_specs', name: 'Reading .specs Architecture & Rules', description: 'Agent inspects multi-agent hierarchy, AGENTS.md & cascade rules', status: 'pending' },
    { id: 'updating_specs', name: 'Compiling 33 .specs & Multi-Agent Suite', description: 'Agent derives dynamic tasks, coordination manifests & updates canonical specs', status: 'pending' },
    { id: 'finalizing', name: 'Verification & Package Finalization', description: 'Package .specs suite for download and MCP', status: 'pending' }
  ];

  const [generationProgress, setGenerationProgress] = useState<GenerationProgressState>({
    phases: initialPhases,
    currentPhaseId: 'intake',
    logs: [],
    draftText: '',
    filesGeneratedCount: 0,
    tasksExtractedCount: 0,
    tokensStreamed: 28500,
    isComplete: false
  });

  useEffect(() => {
    return projectStore.subscribe(() => {
      const all = projectStore.getAllProjects();
      if (activeProjectName) {
        const stillExists = all.some(p => p.name.trim().toLowerCase() === activeProjectName.trim().toLowerCase());
        if (!stillExists && generatedContent) {
          setGeneratedContent(null);
          setActiveProjectName('');
          if (appState === AppState.RESULT) {
            setAppState(AppState.DASHBOARD);
          }
        }
      }
    });
  }, [activeProjectName, generatedContent, appState, setAppState, setGeneratedContent]);

  const handleDeleteProject = (deletedId: string, deletedName: string) => {
    projectStore.deleteProject(deletedId);

    const isActiveProject =
      (activeProjectName && activeProjectName.trim().toLowerCase() === deletedName.trim().toLowerCase()) ||
      (generatedContent?.projectMeta?.projectName &&
        generatedContent.projectMeta.projectName.trim().toLowerCase() === deletedName.trim().toLowerCase());

    if (isActiveProject) {
      setGeneratedContent(null);
      setActiveProjectName('');
      setGenerationProgress({
        phases: initialPhases,
        currentPhaseId: 'intake',
        logs: [],
        draftText: '',
        filesGeneratedCount: 0,
        tasksExtractedCount: 0,
        tokensStreamed: 0,
        isComplete: false
      });
      if (appState === AppState.RESULT) {
        setAppState(AppState.DASHBOARD);
      }
    }
  };

  useEffect(() => {
    const hasUnsavedEdits = Boolean(
      appState === AppState.RESULT &&
        activeSession?.previewState?.unsavedEdits &&
        Object.keys(activeSession.previewState.unsavedEdits).length > 0
    );
    const isActivelyGenerating = appState === AppState.GENERATING && !generationProgress.isComplete;

    if (!hasUnsavedEdits && !isActivelyGenerating) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [appState, generationProgress.isComplete, activeSession]);

  const handleManualSaveSession = useCallback(() => {
    if (!user) return;
    const saved = sessionStore.upsertActiveSession(user.id, {
      appState,
      tenantId: user.tenantId,
      projectId: activeProjectId,
      projectName: activeProjectName || 'Untitled Project',
      selectedModelId: activeModelId,
      isPinned: true
    });
    setActiveSession(saved);
    setSessionSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }, [user, appState, activeProjectId, activeProjectName, activeModelId, setActiveSession]);

  const handleWizardSessionChange = useCallback(
    (patch: { formData: SRSFormData; selectedModelId: string; wizardStep: number; projectName: string }) => {
      if (!user) return;
      const updated = sessionStore.upsertActiveSession(user.id, {
        appState: AppState.WIZARD,
        tenantId: user.tenantId,
        projectName: patch.projectName,
        selectedModelId: patch.selectedModelId,
        wizardStep: patch.wizardStep,
        formData: patch.formData
      });
      setActiveSession(updated);
      setActiveProjectName(patch.projectName);
      setActiveModelId(patch.selectedModelId);
    },
    [user, setActiveSession]
  );

  const handlePreviewStateChange = useCallback(
    (previewState: PreviewSessionState) => {
      if (!user) return;
      const updated = sessionStore.upsertActiveSession(user.id, {
        appState: AppState.RESULT,
        tenantId: user.tenantId,
        projectId: activeProjectId,
        projectName: activeProjectName || 'My Project',
        selectedModelId: activeModelId,
        previewState
      });
      setActiveSession(updated);
    },
    [user, activeProjectId, activeProjectName, activeModelId, setActiveSession]
  );

  const handleResumeSession = useCallback(
    async (sess: ProjectSession) => {
      if (!user) return;
      sessionStore.setActiveSessionId(user.id, sess.sessionId);
      setActiveSession(sess);
      setActiveProjectName(sess.projectName || 'My Project');
      setActiveProjectId(sess.projectId);
      setActiveModelId(sess.selectedModelId || 'gemini-2.5-flash');
      setError(null);

      if (sess.appState === AppState.RESULT) {
        const all = projectStore.getAllProjects(user);
        const matched =
          (sess.projectId ? all.find(p => p.id === sess.projectId) : undefined) ||
          all.find(p => p.name.trim().toLowerCase() === sess.projectName.trim().toLowerCase());
        if (matched && matched.specsHierarchy && Object.keys(matched.specsHierarchy).length > 0) {
          setGeneratedContent(buildGeneratedContentFromProject(matched));
          setAppState(AppState.RESULT);
          return;
        }
      }

      if (sess.appState === AppState.GENERATING) {
        setInterruptedSession(sess);
        setAppState(AppState.DASHBOARD);
        return;
      }

      setAppState(sess.appState || AppState.WIZARD);
    },
    [user, setAppState, setActiveSession, setError, setGeneratedContent, setInterruptedSession]
  );

  const handleStartNew = () => {
    if (!user) {
      onOpenAuth?.('register', 'free');
      return;
    }
    const fresh = sessionStore.createSession(user.id, {
      appState: AppState.WIZARD,
      tenantId: user.tenantId,
      projectName: 'Untitled Project',
      selectedModelId: activeModelId,
      wizardStep: 0
    });
    setActiveSession(fresh);
    setActiveProjectId(undefined);
    setActiveProjectName('Untitled Project');
    setAppState(AppState.WIZARD);
    setError(null);
  };

  const handleBackToDash = () => {
    if (!user && !isOssMode) {
      setAppState(AppState.LANDING);
    } else {
      setAppState(AppState.DASHBOARD);
    }
    setError(null);
  };

  const handleSelectExistingProject = async (proj: SavedProjectRecord) => {
    setAppState(AppState.GENERATING);
    try {
      setActiveProjectName(proj.name);
      setActiveProjectId(proj.id);

      if (proj.specsHierarchy && Object.keys(proj.specsHierarchy).length > 0) {
        setGeneratedContent(buildGeneratedContentFromProject(proj));
      } else {
        const pkg = await generateComprehensiveSpecPackage(proj);
        projectStore.saveFullProject(proj, pkg.specsHierarchy, user, pkg.strategicPlans, pkg.implementationTasks);
        setGeneratedContent(pkg);
      }
      if (user) {
        const existingSess = sessionStore
          .getSessions(user.id)
          .find(s => s.projectId === proj.id || (s.projectName === proj.name && s.appState === AppState.RESULT));
        if (existingSess) {
          sessionStore.setActiveSessionId(user.id, existingSess.sessionId);
          const updated = sessionStore.updateSession(user.id, existingSess.sessionId, {
            appState: AppState.RESULT,
            projectId: proj.id,
            projectName: proj.name
          });
          setActiveSession(updated);
        } else {
          const created = sessionStore.createSession(user.id, {
            appState: AppState.RESULT,
            tenantId: user.tenantId,
            projectId: proj.id,
            projectName: proj.name,
            selectedModelId: activeModelId
          });
          setActiveSession(created);
        }
      }
      setAppState(AppState.RESULT);
    } catch (err: any) {
      setError(err?.message || 'Failed to load project specs.');
      setAppState(AppState.DASHBOARD);
    }
  };

  const handleFormSubmit = async (data: ProjectInput, chosenModelArg?: string) => {
    if (!user) {
      onOpenAuth?.('register');
      return;
    }

    const chosenModel = chosenModelArg || 'gemini-2.5-flash';
    setActiveModelId(chosenModel);
    setAppState(AppState.GENERATING);
    setActiveProjectName(data.name);
    setActiveProjectId(data.id);

    const genSession = sessionStore.upsertActiveSession(user.id, {
      appState: AppState.GENERATING,
      tenantId: user.tenantId,
      projectId: data.id,
      projectName: data.name,
      selectedModelId: chosenModel,
      formData: data.formData,
      generationCheckpoint: {
        currentPhaseId: 'strategic_planning',
        completedPhases: ['intake'],
        filesGeneratedCount: 0,
        tasksExtractedCount: 0,
        wasInterrupted: true,
        lastUpdatedAt: new Date().toISOString()
      }
    });
    setActiveSession(genSession);

    setGenerationProgress({
      phases: [
        { id: 'intake', name: 'Form Intake & Requirements Consolidation', description: 'Consolidate 15-section questionnaire', status: 'completed' },
        { id: 'strategic_planning', name: '9 Staging Plans Synthesis', description: 'Agent drafts Parent Project Plan, PRD, designs, architecture, tech specs, roadmap, risk, QA, deploy', status: 'in_progress' },
        { id: 'reading_specs', name: 'Reading .specs Architecture & Rules', description: 'Agent inspects multi-agent hierarchy, AGENTS.md & cascade rules', status: 'pending' },
        { id: 'updating_specs', name: 'Compiling 33 .specs & Multi-Agent Suite', description: 'Agent derives dynamic tasks, coordination manifests & updates canonical specs', status: 'pending' },
        { id: 'finalizing', name: 'Verification & Package Finalization', description: 'Package .specs suite for download and MCP', status: 'pending' }
      ],
      currentPhaseId: 'strategic_planning',
      logs: [
        {
          id: crypto.randomUUID(),
          timestamp: new Date().toLocaleTimeString(),
          type: 'thought',
          title: 'Initializing SpecAgent Micro-Agent',
          content: `Ingested 15-section questionnaire for "${data.name}". Beginning 8 Staging Planning Documents synthesis.`
        }
      ],
      draftText: '',
      strategicPlans: {},
      filesGeneratedCount: 0,
      tasksExtractedCount: 0,
      tokensStreamed: 28500,
      isComplete: false
    });

    try {
      const projectPayload = {
        ...data,
        userId: user.id
      };

      const packageResult = await generateComprehensiveSpecPackage(
        projectPayload,
        chosenModel,
        logEntry => {
          setGenerationProgress(prev => {
            const nextLogs = [...prev.logs, logEntry];
            let currentPhaseId: GenerationPhaseId = prev.currentPhaseId;
            let filesCount = prev.filesGeneratedCount;
            let tasksCount = prev.tasksExtractedCount;
            let draftText = prev.draftText;
            const nextPlans = { ...(prev.strategicPlans || {}) };

            if (logEntry.type === 'draft_chunk' && logEntry.meta?.file) {
              nextPlans[logEntry.meta.file] = logEntry.content;
            }

            if (logEntry.type === 'file_created') {
              filesCount = filesCount + 1;
              currentPhaseId = 'updating_specs';
            } else if (logEntry.type === 'task_extracted') {
              tasksCount = logEntry.meta?.taskCount || tasksCount;
              currentPhaseId = 'updating_specs';
            } else if (logEntry.title?.toLowerCase().includes('reading .specs') || logEntry.title?.toLowerCase().includes('dependency dag')) {
              currentPhaseId = 'reading_specs';
            } else if (logEntry.type === 'draft_chunk' || (logEntry.type === 'thought' && logEntry.title?.toLowerCase().includes('plan'))) {
              if (logEntry.type === 'draft_chunk') {
                draftText = logEntry.content;
              }
            } else if (logEntry.title?.toLowerCase().includes('finaliz') || logEntry.title?.toLowerCase().includes('complete')) {
              currentPhaseId = 'finalizing';
            }

            const updatedPhases = prev.phases.map(p => {
              if (p.id === currentPhaseId) return { ...p, status: 'in_progress' as const };
              if (currentPhaseId === 'reading_specs' && (p.id === 'intake' || p.id === 'strategic_planning')) {
                return { ...p, status: 'completed' as const };
              }
              if (currentPhaseId === 'updating_specs' && (p.id === 'intake' || p.id === 'strategic_planning' || p.id === 'reading_specs')) {
                return { ...p, status: 'completed' as const };
              }
              if (currentPhaseId === 'finalizing') return { ...p, status: 'completed' as const };
              return p;
            });

            return {
              ...prev,
              logs: nextLogs,
              currentPhaseId,
              filesGeneratedCount: filesCount,
              tasksExtractedCount: tasksCount,
              draftText: draftText || prev.draftText,
              strategicPlans: nextPlans,
              phases: updatedPhases
            };
          });
        }
      );

      const savedProj = projectStore.saveFullProject(
        projectPayload,
        packageResult.specsHierarchy,
        user,
        packageResult.strategicPlans,
        packageResult.implementationTasks
      );
      setActiveProjectId(savedProj.id);
      setGeneratedContent(packageResult);

      const completedSess = sessionStore.upsertActiveSession(user.id, {
        appState: AppState.RESULT,
        tenantId: user.tenantId,
        projectId: savedProj.id,
        projectName: savedProj.name,
        selectedModelId: chosenModel,
        generationCheckpoint: {
          currentPhaseId: 'finalizing',
          completedPhases: ['intake', 'strategic_planning', 'reading_specs', 'updating_specs', 'finalizing'],
          filesGeneratedCount: Object.keys(packageResult.specsHierarchy || {}).length || 33,
          tasksExtractedCount: packageResult.implementationTasks.length,
          wasInterrupted: false,
          lastUpdatedAt: new Date().toISOString()
        }
      });
      setActiveSession(completedSess);
      setInterruptedSession(null);

      setGenerationProgress(prev => ({
        ...prev,
        isComplete: true,
        currentPhaseId: 'finalizing',
        strategicPlans: packageResult.strategicPlans || prev.strategicPlans,
        filesGeneratedCount: Object.keys(packageResult.specsHierarchy || {}).length || 33,
        tasksExtractedCount: packageResult.implementationTasks.length,
        phases: prev.phases.map(p => ({ ...p, status: 'completed' as const }))
      }));
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to generate content. Please try again.');
      setAppState(AppState.WIZARD);
    }
  };

  return (
    <div className="min-h-screen bg-ink flex flex-col pt-16 relative overflow-hidden font-body text-body selection:bg-accent selection:text-white">
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03] z-0"
        style={{
          backgroundImage: 'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '4rem 4rem'
        }}
      />

      <Header
        user={isOssMode ? null : user}
        isOssMode={isOssMode}
        editionLabel={editionLabel}
        currentAppState={appState}
        onOpenAiSettings={onOpenAiSettings}
        onLogout={onLogout}
        onNavigateToAdmin={onNavigateToAdmin}
        onNavigateToMcp={() => setAppState(AppState.MCP_HUB)}
        onNavigateToDashboard={() => {
          if (user || isOssMode) setAppState(AppState.DASHBOARD);
          else setAppState(AppState.LANDING);
        }}
        onNavigateToLanding={() => setAppState(AppState.LANDING)}
        onOpenClientSubscription={onOpenClientSubscription}
        onNavigateToProfile={onNavigateToProfile}
        onOpenAuth={mode => onOpenAuth?.(mode)}
        onSaveSession={handleManualSaveSession}
        sessionSavedAt={sessionSavedAt}
      />

      {topBanners}

      <main className="flex-1 flex flex-col items-center justify-start relative z-10 w-full">
        {gateOverlay ? (
          gateOverlay
        ) : (
          <>
            {interruptedSession && appState === AppState.DASHBOARD && user && (
              <div className="w-full max-w-5xl mx-auto mt-4 px-4">
                <div className="p-4 border border-amber-500/50 bg-amber-500/10 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="font-display text-xs uppercase tracking-[0.14em] text-amber-400 font-semibold">
                      Interrupted Generation Detected
                    </div>
                    <p className="font-body text-xs text-muted mt-1">
                      Spec synthesis for <strong className="text-white">{interruptedSession.projectName}</strong> was interrupted when the tab closed. Your questionnaire answers were preserved.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {interruptedSession.formData && (
                      <button
                        onClick={() => {
                          const projInput: ProjectInput = {
                            id: interruptedSession.projectId || `proj_${Date.now()}`,
                            name: interruptedSession.projectName,
                            version: '1.0.0',
                            lastModified: new Date(),
                            status: 'draft',
                            formData: interruptedSession.formData!,
                            tenantId: user.tenantId,
                            userId: user.id
                          };
                          setInterruptedSession(null);
                          handleFormSubmit(projInput, interruptedSession.selectedModelId);
                        }}
                        className="btn btn-sm btn--accent"
                      >
                        Re-run Generation
                      </button>
                    )}
                    <button
                      onClick={() => {
                        const target = interruptedSession;
                        setInterruptedSession(null);
                        sessionStore.updateSession(user.id, target.sessionId, { appState: AppState.WIZARD });
                        handleResumeSession({ ...target, appState: AppState.WIZARD });
                      }}
                      className="btn btn-sm btn--ghost"
                    >
                      Edit Form
                    </button>
                    <button
                      onClick={() => setInterruptedSession(null)}
                      className="font-display text-[11px] uppercase tracking-wider text-muted hover:text-white px-2"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="w-full max-w-4xl mx-auto my-4 p-4 border-l-2 border-accent bg-box border border-line text-white text-xs flex items-center justify-between">
                <span>{error}</span>
                <button onClick={() => setError(null)} className="font-display uppercase tracking-[0.1em] text-accent hover:text-white text-xs ml-4">
                  Dismiss
                </button>
              </div>
            )}

            {appState === AppState.LANDING && (
              <LandingPage
                isOssMode={isOssMode}
                plans={plans}
                onStartFree={() => {
                  if (isOssMode) {
                    setAppState(AppState.DASHBOARD);
                  } else {
                    onOpenAuth?.('register', 'free');
                  }
                }}
                onSignIn={() => onOpenAuth?.('login')}
                onSelectPlan={planId => onOpenAuth?.('register', planId)}
              />
            )}

            {appState === AppState.DASHBOARD && (user || isOssMode) && (
              <div className="w-full animate-in fade-in duration-500">
                <Dashboard
                  user={user}
                  isOssMode={isOssMode}
                  onNewProject={handleStartNew}
                  onSelectProject={handleSelectExistingProject}
                  onDeleteProject={handleDeleteProject}
                  onOpenMcpHub={() => setAppState(AppState.MCP_HUB)}
                  onOpenAdmin={onNavigateToAdmin}
                  onOpenSubscription={onOpenClientSubscription}
                  onOpenAiSettings={onOpenAiSettings}
                  onResumeSession={handleResumeSession}
                />
              </div>
            )}

            {appState === AppState.MCP_HUB && (
              <div className="w-full animate-in fade-in duration-500">
                <McpHub
                  currentSpecs={generatedContent?.specsHierarchy || {}}
                  strategicPlans={generatedContent?.strategicPlans}
                  projectName={activeProjectName}
                  onBack={handleBackToDash}
                />
              </div>
            )}

            {appState === AppState.WIZARD && (
              user ? (
                <div className="w-full animate-in fade-in duration-500">
                  <WizardForm
                    key={activeSession?.sessionId || 'wizard_default'}
                    onSubmit={handleFormSubmit}
                    onBack={handleBackToDash}
                    initialSession={activeSession}
                    onSessionChange={handleWizardSessionChange}
                  />
                </div>
              ) : (
                <div className="p-10 agape-card max-w-md mx-auto text-center my-12">
                  <div className="eyebrow mb-2">Account Required</div>
                  <h3 className="font-display text-xl font-semibold text-white uppercase tracking-[0.06em] mb-2">
                    Sign In to Create Specifications
                  </h3>
                  <p className="font-body text-xs text-muted mb-6">
                    Please create a free client account or sign in to build and save 6-tier .specs packages.
                  </p>
                  <button onClick={() => onOpenAuth?.('register')} className="btn btn-sm btn--accent">
                    Create Free Account
                  </button>
                </div>
              )
            )}

            {appState === AppState.GENERATING && (
              <div className="w-full animate-in fade-in duration-500">
                <AgentGenerationViewport
                  projectName={activeProjectName || 'Project'}
                  selectedModelName={aiConfigService.getAvailableModels().find(m => m.id === activeModelId)?.name || 'Gemini 2.5 Flash'}
                  progressState={generationProgress}
                  onExploreSpecs={() => setAppState(AppState.RESULT)}
                  onDownloadZip={() => {
                    if (generatedContent?.specsHierarchy) {
                      downloadSpecsZip(generatedContent.specsHierarchy, activeProjectName || 'project', generatedContent.strategicPlans);
                    }
                  }}
                  onOpenMcpHub={() => setAppState(AppState.MCP_HUB)}
                  onCancel={() => setAppState(AppState.WIZARD)}
                />
              </div>
            )}

            {appState === AppState.RESULT && generatedContent && (
              <div className="w-full animate-in fade-in duration-700">
                <DocumentPreview
                  key={activeSession?.sessionId || activeProjectName}
                  content={generatedContent}
                  onReset={handleBackToDash}
                  onOpenMcpHub={() => setAppState(AppState.MCP_HUB)}
                  onDeleteProject={handleDeleteProject}
                  initialPreviewState={activeSession?.previewState}
                  onPreviewStateChange={handlePreviewStateChange}
                />
              </div>
            )}

            {extraStateRenderer?.({
              appState,
              setAppState,
              handleBackToDash,
              handleSelectExistingProject
            })}
          </>
        )}
      </main>

      {globalModals}
    </div>
  );
};

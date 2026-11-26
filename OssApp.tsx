import React, { useState, useCallback } from 'react';
import { CoreApp, buildGeneratedContentFromProject } from './components/CoreApp';
import { OssAiSettingsModal } from './components/OssAiSettingsModal';
import { AppState, GeneratedContent, ProjectSession, User } from './types';
import { projectStore } from './services/projectStore';
import { sessionStore } from './services/sessionStore';

const LOCAL_OSS_USER: User = {
  id: 'local_oss_user',
  tenantId: 'local_oss_workspace',
  name: 'Local Architect',
  email: 'local@srs-genie.dev',
  role: 'client',
  plan: 'free'
};

export default function App() {
  const [showAiSettings, setShowAiSettings] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const initialRestored = React.useMemo(() => {
    const active = sessionStore.getActiveSession(LOCAL_OSS_USER.id);
    if (!active) {
      return {
        appState: AppState.LANDING,
        session: null as ProjectSession | null,
        content: null as GeneratedContent | null,
        interrupted: null as ProjectSession | null
      };
    }

    if (active.appState === AppState.GENERATING) {
      return { appState: AppState.DASHBOARD, session: active, content: null, interrupted: active };
    }

    if (active.appState === AppState.RESULT) {
      const all = projectStore.getAllProjects();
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

    return {
      appState: active.appState || AppState.DASHBOARD,
      session: active,
      content: null,
      interrupted: null
    };
  }, []);

  const [activeSession, setActiveSession] = useState<ProjectSession | null>(initialRestored.session);
  const [interruptedSession, setInterruptedSession] = useState<ProjectSession | null>(initialRestored.interrupted);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(initialRestored.content);
  const [appState, setAppStateState] = useState<AppState>(initialRestored.appState);

  const setAppState = useCallback((nextState: AppState) => {
    setAppStateState(nextState);
    if (nextState !== AppState.LANDING) {
      const updated = sessionStore.upsertActiveSession(LOCAL_OSS_USER.id, {
        appState: nextState,
        tenantId: LOCAL_OSS_USER.tenantId
      });
      setActiveSession(updated);
    }
  }, []);

  return (
    <CoreApp
      user={LOCAL_OSS_USER}
      isOssMode={true}
      editionLabel="OSS"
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
      onOpenAiSettings={() => setShowAiSettings(true)}
      globalModals={
        <OssAiSettingsModal isOpen={showAiSettings} onClose={() => setShowAiSettings(false)} />
      }
    />
  );
}

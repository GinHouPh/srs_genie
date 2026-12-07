import React, { useState } from 'react';
import { GateDecisionRecord, HumanGateRequest } from '../types';
import { ShieldCheck, Sparkles, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';

interface HumanGateModalProps {
  projectName: string;
  gateRequest: HumanGateRequest;
  onSubmitDecision: (decision: GateDecisionRecord) => void;
  onSaveAndExit?: () => void;
}

export const HumanGateModal: React.FC<HumanGateModalProps> = ({
  projectName,
  gateRequest,
  onSubmitDecision,
  onSaveAndExit
}) => {
  // Default every question to 'agent_choice' so users with no preference can approve immediately
  const [selections, setSelections] = useState<Record<string, { useAgentChoice: boolean; optionIds: string[] }>>(() => {
    const initial: Record<string, { useAgentChoice: boolean; optionIds: string[] }> = {};
    for (const q of gateRequest.questions) {
      initial[q.id] = {
        useAgentChoice: true,
        optionIds: [q.agentChoice.optionId]
      };
    }
    return initial;
  });

  const selectAgentChoice = (questionId: string, recommendedOptionId: string) => {
    setSelections(prev => ({
      ...prev,
      [questionId]: { useAgentChoice: true, optionIds: [recommendedOptionId] }
    }));
  };

  const toggleOption = (questionId: string, optionId: string, mode: 'single' | 'multiple') => {
    setSelections(prev => {
      const current = prev[questionId] || { useAgentChoice: false, optionIds: [] };
      if (mode === 'single') {
        return {
          ...prev,
          [questionId]: { useAgentChoice: false, optionIds: [optionId] }
        };
      }
      const base = current.useAgentChoice ? [] : current.optionIds;
      const exists = base.includes(optionId);
      const next = exists ? base.filter(id => id !== optionId) : [...base, optionId];
      return {
        ...prev,
        [questionId]: next.length === 0
          ? { useAgentChoice: true, optionIds: [gateRequest.questions.find(q => q.id === questionId)?.agentChoice.optionId || optionId] }
          : { useAgentChoice: false, optionIds: next }
      };
    });
  };

  const buildDecisionRecord = (forceAllAgentChoice: boolean): GateDecisionRecord => {
    const answers: GateDecisionRecord['answers'] = {};
    for (const q of gateRequest.questions) {
      const state = selections[q.id];
      const useAgent = forceAllAgentChoice || !state || state.useAgentChoice || state.optionIds.length === 0;
      const chosenIds = useAgent ? [q.agentChoice.optionId] : state.optionIds;
      const chosenLabels = chosenIds.map(id => q.options.find(o => o.id === id)?.label || id);
      answers[q.id] = {
        question: q.question,
        selectedOptionIds: chosenIds,
        selectedLabels: chosenLabels,
        usedAgentChoice: useAgent
      };
    }
    return {
      gateId: gateRequest.gateId,
      resolvedAt: new Date().toISOString(),
      answers
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-box border border-accent/40 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-line bg-ink/80 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-accent/15 border border-accent/40 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldCheck className="w-5 h-5 text-accent" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] uppercase px-2 py-0.5 bg-accent/20 text-accent border border-accent/30 font-semibold">
                  Human &amp; AI Gate {gateRequest.gateId}
                </span>
                <span className="font-mono text-xs text-muted">{projectName}</span>
              </div>
              <h3 className="font-display text-base uppercase tracking-wider text-white font-bold mt-1">
                {gateRequest.title}
              </h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                {gateRequest.summary}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1">
          {gateRequest.topRisks.length > 0 && (
            <div className="bg-amber-500/5 border border-amber-500/25 p-3">
              <div className="flex items-center gap-1.5 font-display text-[11px] uppercase tracking-wider text-amber-300 font-semibold mb-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Top Risks at {gateRequest.gateId}
              </div>
              <ul className="space-y-1 text-xs text-amber-200/80 list-disc list-inside">
                {gateRequest.topRisks.map((risk, idx) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}

          {gateRequest.questions.map((q, qIdx) => {
            const sel = selections[q.id] || { useAgentChoice: true, optionIds: [q.agentChoice.optionId] };
            const recOpt = q.options.find(o => o.id === q.agentChoice.optionId);

            return (
              <div key={q.id} className="bg-ink/60 border border-line p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] text-accent uppercase tracking-wider">
                      Question {qIdx + 1} · {q.selectionMode === 'multiple' ? 'Multiple Choice' : 'Single Choice'}
                    </div>
                    <h4 className="text-sm font-semibold text-white mt-0.5">{q.question}</h4>
                    <p className="text-xs text-muted mt-0.5">{q.whyItMatters}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  {/* Mandatory Agent Choice Option */}
                  <button
                    type="button"
                    onClick={() => selectAgentChoice(q.id, q.agentChoice.optionId)}
                    className={`w-full text-left p-3 border transition-colors flex items-start gap-3 ${
                      sel.useAgentChoice
                        ? 'bg-accent/10 border-accent text-white'
                        : 'bg-box/60 border-line text-muted hover:border-accent/50'
                    }`}
                  >
                    <Sparkles className={`w-4 h-4 shrink-0 mt-0.5 ${sel.useAgentChoice ? 'text-accent' : 'text-muted'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-white">
                          Agent Choice (Recommended)
                        </span>
                        {recOpt && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 bg-accent/15 text-accent border border-accent/30">
                            {recOpt.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-1">
                        {q.agentChoice.rationale}
                      </p>
                    </div>
                    {sel.useAgentChoice && <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />}
                  </button>

                  {/* Concrete User Options */}
                  {q.options.map((opt) => {
                    const isSelected = !sel.useAgentChoice && sel.optionIds.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleOption(q.id, opt.id, q.selectionMode)}
                        className={`w-full text-left p-3 border transition-colors flex items-start gap-3 ${
                          isSelected
                            ? 'bg-emerald-500/10 border-emerald-400/60 text-white'
                            : 'bg-box/40 border-line text-muted hover:border-white/30'
                        }`}
                      >
                        <div className={`w-4 h-4 mt-0.5 shrink-0 border flex items-center justify-center ${
                          q.selectionMode === 'single' ? 'rounded-full' : 'rounded-sm'
                        } ${isSelected ? 'border-emerald-400 bg-emerald-400/20' : 'border-line'}`}>
                          {isSelected && <div className="w-2 h-2 bg-emerald-400 rounded-full" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">{opt.label}</span>
                            {opt.impact && (
                              <span className="font-mono text-[10px] text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-1.5 py-0.5">
                                {opt.impact}
                              </span>
                            )}
                          </div>
                          {opt.description && (
                            <p className="text-xs text-muted mt-1">{opt.description}</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-line bg-ink/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            {onSaveAndExit && (
              <button
                type="button"
                onClick={onSaveAndExit}
                className="font-display text-xs uppercase tracking-wider text-muted hover:text-white px-2 py-1"
              >
                Save &amp; Exit
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSubmitDecision(buildDecisionRecord(true))}
              className="btn btn-sm btn--ghost flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              Use Agent Choice for All
            </button>
            <button
              type="button"
              onClick={() => onSubmitDecision(buildDecisionRecord(false))}
              className="btn btn-sm btn--accent flex items-center gap-1.5"
            >
              <span>Approve Gate {gateRequest.gateId} &amp; Continue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

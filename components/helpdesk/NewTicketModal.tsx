import React, { useState } from 'react';
import { X, PlusCircle } from 'lucide-react';
import { User } from '../../types';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';

interface NewTicketModalProps {
  user: User;
  onClose: () => void;
  onCreated: (ticketId: string) => void;
}

export const NewTicketModal: React.FC<NewTicketModalProps> = ({ user, onClose, onCreated }) => {
  const state = helpdeskStore.getState();

  const [templateId, setTemplateId] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priorityId, setPriorityId] = useState(state.priorities[1]?.id || state.priorities[0]?.id || 'pri-med');
  const [typeId, setTypeId] = useState(state.types[0]?.id || '');
  const [customFields, setCustomFields] = useState<Record<string, string | boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const selectedTemplate = state.templates.find((t) => t.id === templateId);

  const handleTemplateChange = (id: string) => {
    setTemplateId(id);
    const tpl = state.templates.find((t) => t.id === id);
    if (tpl) {
      if (tpl.defaultPriorityId) setPriorityId(tpl.defaultPriorityId);
      if (tpl.defaultTypeId) setTypeId(tpl.defaultTypeId);
    }
    setCustomFields({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!subject.trim() || !description.trim()) {
      setError('Subject and description are required.');
      return;
    }

    if (selectedTemplate) {
      for (const f of selectedTemplate.fields) {
        if (f.required && !customFields[f.key]) {
          setError(`Field "${f.label}" is required.`);
          return;
        }
      }
    }

    try {
      const created = helpdeskStore.createTicket(
        {
          subject,
          description,
          priorityId,
          typeId: typeId || undefined,
          templateId: templateId || undefined,
          customFields: Object.keys(customFields).length > 0 ? customFields : undefined,
        },
        user
      );
      onCreated(created.id);
    } catch (err: any) {
      setError(err.message || 'Could not create ticket.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface border border-line w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h3 className="font-display text-sm uppercase tracking-wider text-white flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-accent" />
            Raise Support Ticket
          </h3>
          <button onClick={onClose} className="text-muted hover:text-white" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-3 py-2 text-xs">
              {error}
            </div>
          )}

          {state.templates.length > 0 && (
            <div>
              <label className="block text-[10px] font-mono uppercase text-muted mb-1">
                Ticket Template (Optional)
              </label>
              <select
                value={templateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent"
              >
                <option value="">Standard Ticket</option>
                {state.templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[10px] font-mono uppercase text-muted mb-1">Subject *</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of your issue..."
              className="w-full bg-box border border-line px-3 py-2 text-sm text-white focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono uppercase text-muted mb-1">Priority</label>
              <select
                value={priorityId}
                onChange={(e) => setPriorityId(e.target.value)}
                className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent"
              >
                {state.priorities.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase text-muted mb-1">Issue Type</label>
              <select
                value={typeId}
                onChange={(e) => setTypeId(e.target.value)}
                className="w-full bg-box border border-line px-3 py-2 text-xs text-white focus:border-accent"
              >
                <option value="">General</option>
                {state.types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedTemplate?.fields.map((field) => (
            <div key={field.key}>
              <label className="block text-[10px] font-mono uppercase text-muted mb-1">
                {field.label} {field.required ? '*' : ''}
              </label>
              {field.type === 'select' ? (
                <select
                  value={String(customFields[field.key] || '')}
                  onChange={(e) => setCustomFields({ ...customFields, [field.key]: e.target.value })}
                  className="w-full bg-box border border-line px-3 py-2 text-xs text-white"
                >
                  <option value="">Select...</option>
                  {field.options?.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={String(customFields[field.key] || '')}
                  onChange={(e) => setCustomFields({ ...customFields, [field.key]: e.target.value })}
                  className="w-full bg-box border border-line px-3 py-2 text-xs text-white"
                />
              )}
            </div>
          ))}

          <div>
            <label className="block text-[10px] font-mono uppercase text-muted mb-1">
              Description * (Markdown supported)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              placeholder="Describe steps, expected behavior, or questions..."
              className="w-full bg-box border border-line px-3 py-2 text-sm text-white focus:border-accent"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-box border border-line text-xs uppercase tracking-wider text-muted hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-accent text-white text-xs font-display uppercase tracking-wider hover:opacity-90"
            >
              Submit Ticket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

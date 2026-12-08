import React, { useState } from 'react';
import { Building2, Plus } from 'lucide-react';
import { User } from '../../types';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';

interface CustomerOrgsViewProps {
  user: User;
  onRefresh: () => void;
}

export const CustomerOrgsView: React.FC<CustomerOrgsViewProps> = ({ user, onRefresh }) => {
  const state = helpdeskStore.getState();
  const [name, setName] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [domain, setDomain] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !tenantId.trim()) return;
    helpdeskStore.updateAdminConfig((s) => {
      s.customers.push({
        id: `cust-${Date.now()}`,
        name: name.trim(),
        tenantId: tenantId.trim(),
        domain: domain.trim() || undefined,
        memberUserIds: [],
      });
    }, user);
    setName('');
    setTenantId('');
    setDomain('');
    onRefresh();
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} className="bg-surface border border-line p-4 flex flex-wrap items-center gap-3">
        <Building2 className="w-4 h-4 text-accent" />
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Organization Name *" className="bg-box border border-line px-3 py-1.5 text-xs text-white" />
        <input value={tenantId} onChange={(e) => setTenantId(e.target.value)} placeholder="Tenant ID *" className="bg-box border border-line px-3 py-1.5 text-xs text-white" />
        <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domain (optional)" className="bg-box border border-line px-3 py-1.5 text-xs text-white" />
        <button type="submit" className="flex items-center gap-1 px-3 py-1.5 bg-accent text-white text-xs uppercase">
          <Plus className="w-3.5 h-3.5" /> Add Customer Org
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.customers.length === 0 ? (
          <div className="md:col-span-2 bg-surface border border-line p-8 text-center text-xs text-muted">
            No customer organizations configured yet. Tickets automatically group by each user&apos;s <code className="text-accent">tenantId</code>.
          </div>
        ) : (
          state.customers.map((c) => {
            const orgTickets = state.tickets.filter((t) => t.tenantId === c.tenantId);
            return (
              <div key={c.id} className="bg-surface border border-line p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <strong className="text-sm text-white">{c.name}</strong>
                  <span className="font-mono text-[11px] text-accent">{c.tenantId}</span>
                </div>
                {c.domain && <div className="text-xs text-muted">{c.domain}</div>}
                <div className="text-xs text-slate-300 pt-2">
                  Total Tickets: <strong>{orgTickets.length}</strong>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

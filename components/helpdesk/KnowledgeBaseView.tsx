import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  BookOpen,
  Search,
  Plus,
  Pin,
  ThumbsUp,
  ThumbsDown,
  ArrowLeft,
  Folder,
  Lock,
  Archive,
  Edit2,
} from 'lucide-react';
import { User } from '../../types';
import { KBArticle, KBArticleAccess, KBArticleStatus } from '../../types/helpdesk';
import { helpdeskStore } from '../../services/helpdesk/helpdeskStore';

interface KnowledgeBaseViewProps {
  user: User;
  onRefresh: () => void;
}

export const KnowledgeBaseView: React.FC<KnowledgeBaseViewProps> = ({ user, onRefresh }) => {
  const isAgent = user.role === 'admin' || user.role === 'staff';
  const [search, setSearch] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [tab, setTab] = useState<'featured' | 'popular' | 'latest'>('featured');
  const [showEditor, setShowEditor] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Partial<KBArticle> | null>(null);
  const [showCatModal, setShowCatModal] = useState(false);
  const [catName, setCatName] = useState('');
  const [catParentId, setCatParentId] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const categories = helpdeskStore.listKBCategories(user);
  const articles = helpdeskStore.listKBArticles(user, search);

  const activeArticle = selectedArticleId
    ? articles.find((a) => a.id === selectedArticleId)
    : null;

  const hasPinned = articles.some((a) => a.isPinned && a.status === 'Published');

  const displayedArticles = (() => {
    let list = articles;
    if (selectedCatId) {
      const subIds = categories.filter((c) => c.parentCategoryId === selectedCatId).map((c) => c.id);
      const valid = new Set([selectedCatId, ...subIds]);
      list = list.filter((a) => a.categoryId && valid.has(a.categoryId));
      return [...list].sort((a, b) => b.weight - a.weight || b.updatedAt.localeCompare(a.updatedAt));
    }
    if (tab === 'featured' && hasPinned) {
      return list.filter((a) => a.isPinned).sort((a, b) => a.pinOrder - b.pinOrder);
    }
    if (tab === 'popular') {
      return [...list].sort((a, b) => b.views - a.views);
    }
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  })();

  const handleSaveArticle = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!editingArticle?.title?.trim() || !editingArticle?.content?.trim()) {
      setErrorMsg('Title and content are required.');
      return;
    }
    try {
      helpdeskStore.saveKBArticle(
        {
          id: editingArticle.id,
          title: editingArticle.title,
          content: editingArticle.content,
          categoryId: editingArticle.categoryId || 'cat-general',
          access: (editingArticle.access as KBArticleAccess) || 'Public',
          status: (editingArticle.status as KBArticleStatus) || 'Published',
          weight: Number(editingArticle.weight || 0),
          isPinned: Boolean(editingArticle.isPinned),
        },
        user
      );
      setShowEditor(false);
      setEditingArticle(null);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!catName.trim()) return;
    try {
      helpdeskStore.saveKBCategory(
        {
          name: catName.trim(),
          slug: catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          parentCategoryId: catParentId || null,
          isPinned: false,
          pinOrder: 10,
        },
        user
      );
      setCatName('');
      setCatParentId('');
      setShowCatModal(false);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  if (activeArticle) {
    return (
      <div className="bg-surface border border-line p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <button
            onClick={() => setSelectedArticleId(null)}
            className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Knowledge Base
          </button>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-box border border-line text-accent">
              {activeArticle.access}
            </span>
            <span className="px-2 py-0.5 text-[10px] font-mono uppercase bg-box border border-line text-muted">
              {activeArticle.status}
            </span>
            {isAgent && (
              <button
                onClick={() => {
                  setEditingArticle(activeArticle);
                  setShowEditor(true);
                }}
                className="flex items-center gap-1 px-2.5 py-1 text-xs bg-box border border-line text-white hover:border-accent"
              >
                <Edit2 className="w-3 h-3" />
                Edit
              </button>
            )}
          </div>
        </div>

        <h2 className="text-2xl font-display font-bold text-white">{activeArticle.title}</h2>
        <div className="prose prose-invert prose-sm max-w-none text-slate-200">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{activeArticle.content}</ReactMarkdown>
        </div>

        <div className="pt-4 border-t border-line flex items-center justify-between">
          <span className="text-xs text-muted">Was this article helpful?</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                helpdeskStore.voteKBArticle(activeArticle.id, true, user.id);
                onRefresh();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-box border border-line text-xs text-emerald-400 hover:border-emerald-400"
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              Yes ({activeArticle.helpfulCount})
            </button>
            <button
              onClick={() => {
                helpdeskStore.voteKBArticle(activeArticle.id, false, user.id);
                onRefresh();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-box border border-line text-xs text-muted hover:text-white"
            >
              <ThumbsDown className="w-3.5 h-3.5" />
              No ({activeArticle.notHelpfulCount})
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Search & Agent Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-line p-4">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search help articles (supports synonyms like invoice / bill)..."
            className="w-full bg-box border border-line pl-9 pr-3 py-2 text-xs text-white focus:border-accent"
          />
        </div>

        {isAgent && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCatModal(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-box border border-line text-xs uppercase tracking-wider text-white hover:border-accent"
            >
              <Folder className="w-3.5 h-3.5 text-accent" />
              New Category
            </button>
            <button
              onClick={() => {
                setEditingArticle({ access: 'Public', status: 'Published', weight: 0, categoryId: 'cat-general' });
                setShowEditor(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-accent text-white text-xs font-display uppercase tracking-wider"
            >
              <Plus className="w-3.5 h-3.5" />
              New Article
            </button>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-2 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Categories */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedCatId(null)}
          className={`px-3 py-1.5 text-xs font-display uppercase border ${
            selectedCatId === null
              ? 'bg-accent text-white border-accent'
              : 'bg-surface text-muted border-line hover:text-white'
          }`}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCatId(c.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs border ${
              selectedCatId === c.id
                ? 'bg-accent text-white border-accent'
                : 'bg-surface text-slate-200 border-line hover:border-accent'
            }`}
          >
            {c.isPinned && <Pin className="w-3 h-3 text-accent" />}
            {c.parentCategoryId ? `↳ ${c.name}` : c.name}
          </button>
        ))}
      </div>

      {/* Tabs */}
      {!selectedCatId && (
        <div className="flex gap-2 border-b border-line">
          {([hasPinned ? 'featured' : 'latest', 'popular', 'latest'] as const)
            .filter((v, i, arr) => arr.indexOf(v) === i)
            .map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 text-xs font-display uppercase tracking-wider border-b-2 ${
                  tab === t ? 'border-accent text-white' : 'border-transparent text-muted hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
        </div>
      )}

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayedArticles.map((art) => (
          <button
            key={art.id}
            onClick={() => setSelectedArticleId(art.id)}
            className="text-left bg-surface border border-line p-4 hover:border-accent transition-colors space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-accent shrink-0" />
                {art.title}
              </span>
              {art.access === 'Private' && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
              {art.status === 'Archived' && <Archive className="w-3.5 h-3.5 text-muted shrink-0" />}
            </div>
            <p className="text-xs text-muted line-clamp-2">{art.content.replace(/[#*`]/g, '')}</p>
            <div className="flex items-center justify-between text-[10px] font-mono text-muted">
              <span>{art.access} · {art.status}</span>
              <span>👍 {art.helpfulCount}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Article Editor Modal */}
      {showEditor && editingArticle && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSaveArticle} className="bg-surface border border-line p-5 w-full max-w-xl space-y-3 max-h-[90vh] overflow-y-auto">
            <h3 className="font-display text-sm uppercase text-white">
              {editingArticle.id ? 'Edit KB Article' : 'New KB Article'}
            </h3>
            <input
              type="text"
              value={editingArticle.title || ''}
              onChange={(e) => setEditingArticle({ ...editingArticle, title: e.target.value })}
              placeholder="Article Title"
              className="w-full bg-box border border-line px-3 py-2 text-sm text-white"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={editingArticle.categoryId || 'cat-general'}
                onChange={(e) => setEditingArticle({ ...editingArticle, categoryId: e.target.value })}
                className="bg-box border border-line px-2 py-1.5 text-xs text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <select
                value={editingArticle.access || 'Public'}
                onChange={(e) => setEditingArticle({ ...editingArticle, access: e.target.value as KBArticleAccess })}
                className="bg-box border border-line px-2 py-1.5 text-xs text-white"
              >
                <option value="Public">Public</option>
                <option value="Customers">Customers</option>
                <option value="Private">Private (Agents)</option>
              </select>
              <select
                value={editingArticle.status || 'Published'}
                onChange={(e) => setEditingArticle({ ...editingArticle, status: e.target.value as KBArticleStatus })}
                className="bg-box border border-line px-2 py-1.5 text-xs text-white"
              >
                <option value="Draft">Draft</option>
                <option value="Published">Published</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
            <div className="flex items-center gap-4 text-xs text-muted">
              <label className="flex items-center gap-1.5">
                Weight:
                <input
                  type="number"
                  value={editingArticle.weight ?? 0}
                  onChange={(e) => setEditingArticle({ ...editingArticle, weight: Number(e.target.value) })}
                  className="w-16 bg-box border border-line px-2 py-1 text-white"
                />
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(editingArticle.isPinned)}
                  onChange={(e) => setEditingArticle({ ...editingArticle, isPinned: e.target.checked })}
                />
                Pin to Featured
              </label>
            </div>
            <textarea
              value={editingArticle.content || ''}
              onChange={(e) => setEditingArticle({ ...editingArticle, content: e.target.value })}
              rows={8}
              placeholder="Markdown content..."
              className="w-full bg-box border border-line px-3 py-2 text-sm text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowEditor(false)} className="px-3 py-1.5 bg-box border border-line text-xs text-muted">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 bg-accent text-white text-xs uppercase">
                Save Article
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Category Modal */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCategory} className="bg-surface border border-line p-5 w-full max-w-md space-y-3">
            <h3 className="font-display text-sm uppercase text-white">New KB Category</h3>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name"
              className="w-full bg-box border border-line px-3 py-2 text-xs text-white"
            />
            <select
              value={catParentId}
              onChange={(e) => setCatParentId(e.target.value)}
              className="w-full bg-box border border-line px-3 py-2 text-xs text-white"
            >
              <option value="">Top-Level Category</option>
              {categories
                .filter((c) => !c.parentCategoryId && !c.isSystemGeneral)
                .map((c) => (
                  <option key={c.id} value={c.id}>Subcategory under: {c.name}</option>
                ))}
            </select>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCatModal(false)} className="px-3 py-1.5 bg-box border border-line text-xs text-muted">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 bg-accent text-white text-xs uppercase">
                Create Category
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

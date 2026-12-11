import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, FileUp, Loader2, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import aiService from '../services/aiService';
import useAuth from '../hooks/useAuth';
import Loading from '../components/Loading';
import { extractErrorMessage } from '../services/api';
import { SUPPORT_CATEGORIES } from '../utils/constants';

const FAQManagementPage = () => {
  const { addToast } = useAuth();
  const [faqs, setFaqs] = useState([]);
  const [aiStatus, setAiStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [form, setForm] = useState({
    question: '',
    answer: '',
    category: SUPPORT_CATEGORIES[0],
  });
  const [indexInPinecone, setIndexInPinecone] = useState(true);

  const loadFaqs = useCallback(async () => {
    setLoading(true);
    try {
      const [faqRes, statusRes] = await Promise.all([
        aiService.getFaqs({
          search: search || undefined,
          category: categoryFilter || undefined,
        }),
        aiService.getAIStatus(),
      ]);
      setFaqs(faqRes.faqs || []);
      setAiStatus(statusRes.status || null);
    } catch (err) {
      addToast(extractErrorMessage(err, 'Unable to load FAQs.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, addToast]);

  useEffect(() => {
    loadFaqs();
  }, [loadFaqs]);

  const handleCreateOrIngest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (indexInPinecone) {
        await aiService.ingestFaq(form);
        addToast('FAQ saved and indexed into Pinecone vector database!', 'success');
      } else {
        await aiService.createFaq(form);
        addToast('FAQ saved to MongoDB.', 'success');
      }
      setForm({ question: '', answer: '', category: SUPPORT_CATEGORIES[0] });
      loadFaqs();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to save/index FAQ.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await aiService.ingestFaqFile(file);
      addToast(`Uploaded and indexed ${res.count || 0} FAQ entries from ${file.name}.`, 'success');
      loadFaqs();
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to ingest FAQ document.'), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id) => {
    try {
      await aiService.deleteFaq(id);
      addToast('FAQ removed from MongoDB and Pinecone.', 'info');
      setFaqs((prev) => prev.filter((f) => f._id !== id));
    } catch (err) {
      addToast(extractErrorMessage(err, 'Failed to delete FAQ.'), 'error');
    }
  };

  if (loading && faqs.length === 0) {
    return <Loading fullScreen message="Loading FAQ knowledge base..." />;
  }

  return (
    <div className="page-shell space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">RAG Knowledge Base</p>
          <h1 className="page-title mt-1">FAQ & Vector Index Management</h1>
          <p className="mt-2 text-sm text-slate-500">
            Create bus support FAQs or upload policy documents to generate embeddings and index in Pinecone.
          </p>
        </div>

        <label className="secondary-button cursor-pointer">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4 text-blue-600" />}
          <span>Upload FAQ Doc (.txt / .md / .json)</span>
          <input
            type="file"
            accept=".txt,.md,.json"
            onChange={handleFileUpload}
            className="hidden"
            disabled={uploading}
          />
        </label>
      </div>

      {/* AI Integration Banner */}
      {aiStatus && (
        <div className="card p-4 flex flex-wrap items-center justify-between gap-4 bg-slate-50">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="font-semibold text-slate-700">AI Pipeline Status:</span>
            <span className={aiStatus.openaiConfigured ? 'text-emerald-700 font-semibold' : 'text-amber-600 font-semibold'}>
              LLM/Embeddings: {aiStatus.openaiConfigured ? 'Connected' : 'Not Configured'}
            </span>
            <span className={aiStatus.pineconeConfigured ? 'text-emerald-700 font-semibold' : 'text-amber-600 font-semibold'}>
              Pinecone Index ({aiStatus.pineconeIndex || 'unset'}): {aiStatus.pineconeConfigured ? 'Connected' : 'Not Configured'}
            </span>
          </div>
          <span className="text-xs font-mono text-slate-500">
            {aiStatus.chatModel} · {aiStatus.embeddingModel}
          </span>
        </div>
      )}

      {/* Add FAQ Form */}
      <form onSubmit={handleCreateOrIngest} className="card p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-600" />
          Add & Index Bus Support FAQ
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <label className="block sm:col-span-2">
            <span className="text-xs font-semibold text-slate-600">Question</span>
            <input
              required
              minLength={5}
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="e.g., How can I change my boarding point?"
              className="input-field mt-1"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-600">Category</span>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field mt-1"
            >
              {[...SUPPORT_CATEGORIES, 'General'].map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-3">
            <span className="text-xs font-semibold text-slate-600">Verified Policy Answer</span>
            <textarea
              required
              minLength={10}
              rows={3}
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              placeholder="Write clear, accurate bus booking policy guidance..."
              className="input-field mt-1"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={indexInPinecone}
              onChange={(e) => setIndexInPinecone(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            Generate embeddings and index immediately in Pinecone
          </label>
          <button type="submit" disabled={submitting} className="primary-button">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {indexInPinecone ? 'Save & Index FAQ' : 'Save FAQ'}
          </button>
        </div>
      </form>

      {/* Search & List */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search FAQ knowledge base..."
            className="input-field pl-10"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="input-field w-full sm:w-56"
        >
          <option value="">All Categories</option>
          {[...SUPPORT_CATEGORIES, 'General'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4">
        {faqs.map((faq) => (
          <article key={faq._id} className="card p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                  {faq.category}
                </span>
                {faq.vectorId ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Indexed in Pinecone
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                    Not yet vector-indexed
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-slate-900">{faq.question}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
            <button
              type="button"
              onClick={() => handleDelete(faq._id)}
              className="self-start p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
              title="Delete FAQ"
              aria-label="Delete FAQ"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </article>
        ))}

        {faqs.length === 0 && (
          <div className="card p-10 text-center">
            <BookOpen className="w-9 h-9 mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-800">No FAQs found</p>
            <p className="mt-1 text-sm text-slate-500">Add bus booking FAQs above or upload a policy file.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FAQManagementPage;

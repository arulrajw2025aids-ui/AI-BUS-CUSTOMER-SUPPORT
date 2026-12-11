import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Send, Sparkles, Trash2 } from 'lucide-react';
import ChatMessage from './ChatMessage';
import aiService from '../services/aiService';
import { extractErrorMessage } from '../services/api';
import { SAMPLE_CUSTOMER_QUESTIONS } from '../utils/constants';

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hello! I am BusCare AI, your smart bus booking support assistant. Ask me about ticket cancellations, refund timelines, boarding points, seat changes, or payment issues. You can also attach a Booking ID for verified booking context.',
  sources: [],
};

const ChatWindow = ({ bookings = [], compact = false }) => {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [bookingId, setBookingId] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendQuestion = async (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.id !== 'welcome' && !m.isError)
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await aiService.askQuestion({
        question: trimmed,
        bookingId: bookingId.trim(),
        history: historyPayload,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          sources: res.sources || [],
          recommendTicket: Boolean(res.recommendTicket),
          bookingContext: res.bookingContext || null,
          cacheHit: Boolean(res.cacheHit),
          cacheStatus: res.cacheStatus || '',
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: extractErrorMessage(
            err,
            'AI Assistant is temporarily unavailable. Please try again or open a support ticket.'
          ),
          isError: true,
          recommendTicket: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleClear = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-navy-900 to-blue-800 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-semibold text-sm">BusCare AI Support Assistant</h2>
            <p className="text-[11px] text-blue-200">
              RAG-powered answers grounded in verified bus booking FAQs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {bookings.length > 0 ? (
            <select
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              className="text-xs bg-white/10 text-white border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none"
              aria-label="Select booking context"
            >
              <option value="" className="text-slate-900">
                No Booking Selected
              </option>
              {bookings.map((b) => (
                <option key={b._id} value={b.bookingId} className="text-slate-900">
                  {b.bookingId} ({b.source} → {b.destination})
                </option>
              ))}
            </select>
          ) : (
            <input
              type="text"
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              placeholder="Optional Booking ID"
              className="text-xs bg-white/10 placeholder:text-blue-200 text-white border border-white/20 rounded-lg px-2.5 py-1.5 w-36 focus:outline-none"
            />
          )}

          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
            title="Reset conversation"
            aria-label="Reset conversation"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          Try:
        </span>
        {(compact ? SAMPLE_CUSTOMER_QUESTIONS.slice(0, 4) : SAMPLE_CUSTOMER_QUESTIONS.slice(0, 6)).map(
          (q) => (
            <button
              key={q}
              type="button"
              disabled={sending}
              onClick={() => {
                void sendQuestion(q);
              }}
              className="shrink-0 text-xs px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:text-blue-700 transition disabled:opacity-50"
            >
              {q}
            </button>
          )
        )}
      </div>

      {/* Messages */}
      <div
        className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50 ${
          compact ? 'h-80' : 'h-[28rem]'
        }`}
      >
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} />
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 pl-11">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Searching BusCare FAQ knowledge base...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3.5 bg-white border-t border-slate-200 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about bus cancellations, refunds, seat changes, or delays..."
          disabled={sending}
          className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        <button
          type="submit"
          disabled={sending || input.trim().length < 3}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-navy-800 text-white text-sm font-semibold shadow-sm disabled:opacity-50 transition"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;

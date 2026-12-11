import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Bot, PlusCircle, ShieldAlert, User } from 'lucide-react';

const ChatMessage = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-navy-900 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
          <Bot className="w-4 h-4" />
        </div>
      )}

      <div
        className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
          isUser
            ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-br-sm'
            : message.isError
              ? 'bg-rose-50 border border-rose-200 text-rose-800 rounded-bl-sm'
              : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
        }`}
      >
        <p className="whitespace-pre-wrap">{message.content}</p>

        {!isUser && message.cacheHit && (
          <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-700">
            ⚡ Redis Cached
          </div>
        )}

        {message.bookingContext && (
          <div className="mt-3 p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            <span className="font-semibold">Verified Booking:</span>{' '}
            {message.bookingContext.bookingId} • Status:{' '}
            <span className="font-semibold">{message.bookingContext.bookingStatus}</span> • Payment:{' '}
            <span className="font-semibold">{message.bookingContext.paymentStatus}</span>
            {message.bookingContext.isDemoData && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-blue-200/70 text-[10px] font-bold uppercase">
                Demo Data
              </span>
            )}
          </div>
        )}

        {Array.isArray(message.sources) && message.sources.length > 0 && (
          <div className="mt-3 pt-2.5 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1.5">
              <BookOpen className="w-3 h-3 text-blue-600" />
              FAQ Sources
            </p>
            <div className="flex flex-wrap gap-1.5">
              {message.sources.map((src, idx) => (
                <span
                  key={`${src.faqId || idx}`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700"
                >
                  <span className="font-semibold text-blue-700">{src.category}:</span>
                  <span>{src.question}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {message.recommendTicket && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              Need direct agent review?
            </span>
            <Link
              to="/tickets/new"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-navy-900 text-white hover:bg-blue-700 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Create Support Ticket
            </Link>
          </div>
        )}
      </div>

      {isUser && (
        <div className="w-8 h-8 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
          <User className="w-4 h-4" />
        </div>
      )}
    </div>
  );
};

export default ChatMessage;

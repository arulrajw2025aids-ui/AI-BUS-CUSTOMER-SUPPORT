import React, { useEffect, useState } from 'react';
import { Bot, ShieldCheck, Sparkles } from 'lucide-react';
import ChatWindow from '../components/ChatWindow';
import bookingService from '../services/bookingService';

const ChatPage = () => {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    let active = true;
    bookingService.getBookings({ limit: 20 })
      .then((data) => active && setBookings(data.bookings || data.data || []))
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <div className="page-shell">
      <div className="max-w-3xl mb-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
          <Sparkles className="w-3.5 h-3.5" /> BusCare AI workspace
        </div>
        <h1 className="page-title mt-4">How can we help with your journey?</h1>
        <p className="mt-3 text-slate-600">Ask a question, add a booking reference, and get a verified answer grounded in BusCare support policies.</p>
      </div>
      <div className="grid xl:grid-cols-[1fr_280px] gap-6 items-start">
        <ChatWindow bookings={bookings} />
        <aside className="space-y-4">
          <div className="card p-5">
            <Bot className="w-5 h-5 text-blue-600" />
            <h2 className="mt-3 font-semibold text-slate-900">What the assistant can help with</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {['Cancellation policies', 'Refund timelines', 'Payment issues', 'Seat and boarding changes', 'Delays and missed buses'].map((item) => (
                <li key={item} className="flex gap-2"><span className="text-blue-500">•</span>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <h2 className="mt-3 font-semibold text-emerald-950">Verified answers</h2>
            <p className="mt-2 text-xs text-emerald-800 leading-relaxed">Responses are grounded in the BusCare FAQ knowledge base and clearly identify their sources.</p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default ChatPage;

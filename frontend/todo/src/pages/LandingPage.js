import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Bus,
  CheckCircle2,
  Clock3,
  Headphones,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';

const features = [
  {
    icon: Bot,
    title: 'Instant AI assistance',
    copy: 'Get clear answers from verified bus support policies in seconds.',
  },
  {
    icon: Ticket,
    title: 'Human escalation',
    copy: 'Create a structured support ticket when your issue needs an agent.',
  },
  {
    icon: ShieldCheck,
    title: 'Booking-aware help',
    copy: 'Connect a booking ID for accurate, context-aware responses.',
  },
];

const LandingPage = () => (
  <div className="overflow-hidden">
    <section className="relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,rgba(37,99,235,.18),transparent_38%),radial-gradient(circle_at_10%_80%,rgba(14,165,233,.12),transparent_35%)]" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 lg:py-28">
        <div className="grid lg:grid-cols-[1.08fr_.92fr] gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
              <Sparkles className="w-3.5 h-3.5" />
              AI-powered passenger support
            </div>
            <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-navy-950 leading-[1.08]">
              Better journeys start with{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">
                clearer support.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-slate-600 leading-relaxed">
              BusCare AI helps passengers solve booking, payment, refund, and travel issues faster—with
              trusted answers and seamless access to human support.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link to="/register" className="primary-button">
                Start with BusCare <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="secondary-button">
                Sign in to your account
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-600">
              {['24/7 AI answers', 'Secure account', 'Human escalation'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 bg-gradient-to-br from-blue-200/60 to-cyan-100/40 blur-2xl rounded-[2.5rem]" />
            <div className="relative rounded-[2rem] bg-navy-950 p-5 sm:p-7 shadow-2xl shadow-blue-950/20">
              <div className="flex items-center justify-between text-white">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
                    <Bus className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold">BusCare Assistant</p>
                    <p className="text-xs text-blue-200">Online · Average reply 5 sec</p>
                  </div>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20" />
              </div>

              <div className="mt-7 space-y-4">
                <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-blue-600 px-4 py-3 text-sm text-white">
                  My payment succeeded, but my ticket is missing.
                </div>
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-blue-200 shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm text-slate-700 shadow-lg">
                    I can help. Share your booking reference or payment receipt, and I’ll check the status
                    and guide you through the next step.
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-xl bg-white/10 p-2 text-sm text-blue-100">
                <MessageSquareText className="w-4 h-4 ml-2" />
                <span className="flex-1">Ask about your journey...</span>
                <span className="rounded-lg bg-blue-600 p-2 text-white">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="bg-white border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid sm:grid-cols-3 gap-8">
        {[
          ['< 5 sec', 'Average AI response'],
          ['24/7', 'Passenger availability'],
          ['One place', 'Bookings, tickets & support'],
        ].map(([value, label]) => (
          <div key={label} className="text-center">
            <p className="text-3xl font-bold text-navy-950">{value}</p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>
    </section>

    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">Support without friction</p>
        <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-navy-950">
          From question to resolution
        </h2>
        <p className="mt-4 text-slate-600">
          Everything passengers and support teams need, thoughtfully connected in one workspace.
        </p>
      </div>
      <div className="mt-12 grid md:grid-cols-3 gap-6">
        {features.map(({ icon: Icon, title, copy }) => (
          <div key={title} className="card p-6 sm:p-7 hover:-translate-y-1 hover:shadow-lg transition">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="mt-5 text-lg font-semibold text-slate-900">{title}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{copy}</p>
          </div>
        ))}
      </div>
    </section>

    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
      <div className="rounded-3xl bg-gradient-to-br from-navy-950 to-blue-800 px-6 py-10 sm:px-12 sm:py-14 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
        <div>
          <div className="flex items-center gap-2 text-blue-200 text-sm font-semibold">
            <Clock3 className="w-4 h-4" /> Ready whenever you travel
          </div>
          <h2 className="mt-3 text-3xl font-bold">Get help before your journey gets complicated.</h2>
          <p className="mt-3 text-blue-100 max-w-2xl">
            Join BusCare AI and keep every booking question, ticket, and response in one secure place.
          </p>
        </div>
        <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-navy-950 hover:bg-blue-50 transition shrink-0">
          Create free account <Headphones className="w-4 h-4" />
        </Link>
      </div>
    </section>
  </div>
);

export default LandingPage;

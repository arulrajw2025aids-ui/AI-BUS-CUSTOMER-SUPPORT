import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Bus } from 'lucide-react';

const NotFoundPage = () => (
  <div className="min-h-[70vh] flex items-center justify-center px-4 text-center">
    <div>
      <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center"><Bus className="w-8 h-8" /></div>
      <p className="mt-6 text-sm font-bold tracking-widest text-blue-600">404 · OFF ROUTE</p>
      <h1 className="mt-2 text-3xl font-bold text-navy-950">This page missed its stop.</h1>
      <p className="mt-3 text-slate-500">The page you requested does not exist or has moved.</p>
      <Link to="/" className="primary-button mt-7"><ArrowLeft className="w-4 h-4" /> Return home</Link>
    </div>
  </div>
);

export default NotFoundPage;

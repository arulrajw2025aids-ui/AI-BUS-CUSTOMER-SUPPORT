import React from 'react';
import { Bus } from 'lucide-react';
import { APP_NAME, APP_TAGLINE } from '../utils/constants';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-slate-200 py-5 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Bus className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-700">{APP_NAME}</span>
          <span>— {APP_TAGLINE}</span>
        </div>
        <p>© {new Date().getFullYear()} BusCare AI Support Platform. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;

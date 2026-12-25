import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { AppPage, DashboardTab } from '../types';

interface FooterProps {
  onNavigate: (page: AppPage, dashboardTab?: DashboardTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#06102b] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-3xl font-extrabold tracking-tight text-white"
            >
              Bloxi<span className="text-yellow-300">star</span>
            </button>
            <div className="flex items-start gap-2.5 pt-2 text-xs text-blue-100/75 max-w-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Bloxistar never requests Roblox passwords, cookies, or login codes. All trading
                coordination remains within authorized Roblox systems.
              </span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Platform</h3>
            <ul className="space-y-2.5 text-sm text-blue-100/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-sky-300 transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('how-it-works')}
                  className="hover:text-sky-300 transition-colors"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('sell')}
                  className="hover:text-yellow-300 transition-colors font-semibold text-yellow-400"
                >
                  Sell Your Pets
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Account</h3>
            <ul className="space-y-2.5 text-sm text-blue-100/75">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard', 'requests')}
                  className="hover:text-sky-300 transition-colors"
                >
                  My Requests
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard', 'tickets')}
                  className="hover:text-sky-300 transition-colors"
                >
                  My Tickets
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard', 'notifications')}
                  className="hover:text-sky-300 transition-colors"
                >
                  Notifications
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('profile', 'profile')}
                  className="hover:text-sky-300 transition-colors"
                >
                  Profile
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Need Help?</h3>
            <p className="text-sm text-blue-100/80 leading-relaxed">
              Every pet submission opens a private support ticket directly with our team.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="mt-2 inline-flex items-center justify-center rounded-lg border border-blue-300/35 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              Open Support
            </button>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-blue-200/70">
          <p>© {new Date().getFullYear()} Bloxistar. All rights reserved.</p>
          <div className="flex gap-4">
            <button type="button" onClick={() => onNavigate('privacy')} className="underline hover:text-white">Privacy Policy</button>
            <button type="button" onClick={() => onNavigate('terms')} className="underline hover:text-white">Terms</button>
            <a href="https://www.trustpilot.com/review/bloxistar.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Review us on Trustpilot</a>
          </div>
          <p>Not affiliated with or endorsed by Roblox Corporation or Uplift Games.</p>
        </div>
      </div>
    </footer>
  );
};

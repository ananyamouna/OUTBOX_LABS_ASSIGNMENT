import React, { useState } from 'react';
import { User } from '../types';
import {
  LogOut,
  Bell,
  Activity,
  Search,
  ExternalLink,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react';

interface HeaderProps {
  user: User | null;
  onLogout: () => void;
  onOpenSlackModal: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchEngine?: 'elasticsearch' | 'database';
  slackConnected?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onLogout,
  onOpenSlackModal,
  searchQuery,
  onSearchChange,
  searchEngine,
  slackConnected,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-[#14171A]/90 backdrop-blur-md border-b border-[#23272E] px-6 py-3.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <span className="text-black font-extrabold text-lg tracking-tight">R</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-white tracking-tight">ReachInbox</span>
              <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Scheduler
              </span>
            </div>
            <p className="text-xs text-gray-400 font-medium">Outbox Labs Engine</p>
          </div>
        </div>

        {/* Global Search Bar (Elasticsearch backed) */}
        <div className="flex-1 max-w-md mx-4 relative hidden sm:block">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search leads, subjects, or senders..."
              className="w-full bg-[#1A1D21] border border-[#2B3038] hover:border-[#383F4A] focus:border-emerald-500 rounded-xl pl-10 pr-24 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-all"
            />
            <div className="absolute right-2.5 flex items-center gap-1.5 pointer-events-none">
              <span className="text-[10px] font-medium text-gray-400 bg-[#242930] px-1.5 py-0.5 rounded border border-[#333A44]">
                {searchEngine === 'elasticsearch' ? '⚡ Elastic' : 'DB Index'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls & User Profile */}
        <div className="flex items-center gap-3">
          {/* BullMQ Queue Dashboard Link */}
          <a
            href="/admin/queues"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:text-white bg-[#1C2025] hover:bg-[#252B33] border border-[#2B3038] rounded-xl transition-all shadow-sm"
            title="Open real-time BullMQ dashboard"
          >
            <Activity className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="hidden md:inline">BullMQ Board</span>
            <ExternalLink className="w-3 h-3 text-gray-500" />
          </a>

          {/* Slack Integration Button */}
          <button
            onClick={onOpenSlackModal}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border transition-all ${
              slackConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                : 'bg-[#1C2025] border-[#2B3038] text-gray-300 hover:border-gray-600'
            }`}
          >
            {slackConnected ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Slack Connected</span>
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5 text-gray-400" />
                <span className="hidden sm:inline">Connect Slack</span>
              </>
            )}
          </button>

          {/* User Menu */}
          {user && (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-[#20252C] transition-all"
              >
                <img
                  src={
                    user.avatar ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=10b981&color=fff`
                  }
                  alt={user.name}
                  className="w-8 h-8 rounded-lg object-cover border border-[#2E343E]"
                />
                <div className="text-left hidden lg:block">
                  <div className="text-xs font-semibold text-gray-200 leading-tight">{user.name}</div>
                  <div className="text-[11px] text-gray-400 truncate max-w-[130px]">{user.email}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
              </button>

              {dropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 bg-[#1A1D22] border border-[#2A2F37] rounded-xl shadow-2xl py-2 z-50">
                    <div className="px-3.5 py-2 border-b border-[#262B33]">
                      <p className="text-xs font-medium text-gray-400">Signed in as</p>
                      <p className="text-xs font-semibold text-white truncate">{user.email}</p>
                    </div>
                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        onOpenSlackModal();
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-gray-300 hover:bg-[#232830] flex items-center gap-2"
                    >
                      <Bell className="w-3.5 h-3.5 text-emerald-400" />
                      Configure Slack Alerts
                    </button>
                    <a
                      href="/admin/queues"
                      target="_blank"
                      rel="noreferrer"
                      className="w-full text-left px-3.5 py-2 text-xs text-gray-300 hover:bg-[#232830] flex items-center gap-2"
                    >
                      <Activity className="w-3.5 h-3.5 text-amber-400" />
                      View BullMQ Queue
                    </a>
                    <div className="border-t border-[#262B33] mt-1 pt-1">
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          onLogout();
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 font-medium"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Log out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

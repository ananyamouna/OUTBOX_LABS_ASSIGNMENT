import React, { useState } from 'react';
import { GoogleLogin, CredentialResponse } from '@react-oauth/google';
import { authApi } from '../services/api';
import { User } from '../types';
import {
  Zap,
  ShieldCheck,
  Server,
  ArrowRight,
  AlertCircle,
  Clock,
  Bell,
} from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: User, token: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      setError('No credential received from Google login.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await authApi.loginGoogle(credentialResponse.credential);
      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Google authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await authApi.loginDemo();
      onLoginSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0F11] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Main Card */}
      <div className="w-full max-w-md bg-[#14171A] border border-[#23272E] rounded-3xl p-8 shadow-2xl relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-xl shadow-emerald-500/25 mx-auto mb-4">
            <span className="text-black font-extrabold text-2xl tracking-tight">R</span>
          </div>
          <div className="flex items-center justify-center gap-2 mb-1">
            <h1 className="text-2xl font-extrabold text-white tracking-tight">ReachInbox</h1>
            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              v2.0
            </span>
          </div>
          <p className="text-xs text-gray-400">Enterprise Full-Stack Email Job Scheduler</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2.5 text-xs text-rose-400">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Options */}
        <div className="space-y-4">
          <div className="flex justify-center w-full">
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google sign-in encountered an error.')}
              theme="filled_black"
              shape="pill"
              size="large"
              width="100%"
              text="signin_with"
            />
          </div>

          <div className="relative flex items-center justify-center my-4">
            <div className="border-t border-[#262B34] w-full" />
            <span className="bg-[#14171A] px-3 text-[11px] font-medium text-gray-500 uppercase tracking-wider absolute">
              or instant evaluation
            </span>
          </div>

          <button
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full py-3 px-4 bg-[#1B1F24] hover:bg-[#232830] text-gray-200 border border-[#2B3039] hover:border-emerald-500/50 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 transition-all shadow-sm group"
          >
            <Zap className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
            <span>Continue with One-Click Demo Account</span>
            <ArrowRight className="w-3.5 h-3.5 text-gray-400 ml-auto" />
          </button>
        </div>

        {/* Feature Highlights */}
        <div className="mt-8 pt-6 border-t border-[#23272E] grid grid-cols-2 gap-3 text-left">
          <div className="flex items-start gap-2">
            <Server className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-semibold text-gray-200">BullMQ + Redis</p>
              <p className="text-[10px] text-gray-500">Persistent delayed jobs</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-semibold text-gray-200">Rate Limiter</p>
              <p className="text-[10px] text-gray-500">Hourly & provider delays</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-semibold text-gray-200">Idempotency</p>
              <p className="text-[10px] text-gray-500">Zero duplicate sends</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Bell className="w-3.5 h-3.5 text-purple-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-semibold text-gray-200">Slack Alerts</p>
              <p className="text-[10px] text-gray-500">Live rate limit webhook</p>
            </div>
          </div>
        </div>
      </div>

      <footer className="mt-8 text-center text-xs text-gray-500">
        ReachInbox Outbox Labs Intern Assignment • Built with TypeScript, BullMQ & React
      </footer>
    </div>
  );
};

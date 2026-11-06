import React, { useState } from 'react';
import {
  X,
  Bell,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Send,
  Trash2,
} from 'lucide-react';
import { slackApi } from '../services/api';

interface SlackModalProps {
  isOpen: boolean;
  onClose: () => void;
  slackConnected: boolean;
  onStatusChange: (connected: boolean) => void;
}

export const SlackModal: React.FC<SlackModalProps> = ({
  isOpen,
  onClose,
  slackConnected,
  onStatusChange,
}) => {
  const [webhookUrl, setWebhookUrl] = useState('');
  const [channel, setChannel] = useState('#email-alerts');
  const [loading, setLoading] = useState(false);
  const [testSending, setTestSending] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!webhookUrl.startsWith('https://hooks.slack.com/')) {
      setMessage({
        type: 'error',
        text: 'Webhook URL must start with https://hooks.slack.com/',
      });
      return;
    }

    setLoading(true);
    try {
      await slackApi.connect(webhookUrl, channel);
      setMessage({
        type: 'success',
        text: 'Slack connected successfully! Rate limit alerts are now active.',
      });
      onStatusChange(true);
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || err.message || 'Failed to connect Slack',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setLoading(true);
    setMessage(null);
    try {
      await slackApi.disconnect();
      setWebhookUrl('');
      setMessage({ type: 'success', text: 'Slack disconnected successfully.' });
      onStatusChange(false);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to disconnect Slack' });
    } finally {
      setLoading(false);
    }
  };

  const handleSendTest = async () => {
    setTestSending(true);
    setMessage(null);
    try {
      await slackApi.sendTest();
      setMessage({
        type: 'success',
        text: 'Live test message dispatched to your Slack channel! Check your Slack workspace.',
      });
    } catch (err: any) {
      setMessage({
        type: 'error',
        text: err.response?.data?.error || err.message || 'Failed to send test message to Slack',
      });
    } finally {
      setTestSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#14171A] border border-[#272B32] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#23272E]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Bell className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Slack Notifications</h3>
              <p className="text-xs text-gray-400">Live alerts when sender hourly limits are hit</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-[#1E2228] transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {message && (
            <div
              className={`p-3 rounded-xl flex items-center gap-2.5 text-xs ${
                message.type === 'success'
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {/* Connection Status Banner */}
          <div className="p-3.5 bg-[#191D23] border border-[#262C36] rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  slackConnected ? 'bg-emerald-400 shadow-md shadow-emerald-500/50' : 'bg-gray-500'
                }`}
              />
              <span className="text-xs font-semibold text-gray-200">
                {slackConnected ? 'Slack Alerting Active' : 'Slack Not Connected'}
              </span>
            </div>
            {slackConnected && (
              <button
                onClick={handleDisconnect}
                disabled={loading}
                className="text-xs text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1 hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Disconnect
              </button>
            )}
          </div>

          {/* Setup Instructions */}
          <div className="bg-[#181B1F] border border-[#242932] rounded-xl p-3.5 text-xs text-gray-300 space-y-2">
            <p className="font-semibold text-white flex items-center gap-1.5">
              <span>Quick Slack Setup (1 Minute):</span>
            </p>
            <ol className="list-decimal list-inside space-y-1 text-gray-400 text-[11px] leading-relaxed">
              <li>Open your Slack workspace or create an Incoming Webhook app.</li>
              <li>Select your target alert channel (e.g. <code className="text-emerald-400 font-mono">#email-alerts</code>).</li>
              <li>Copy the generated Webhook URL and paste it below.</li>
            </ol>
            <a
              href="https://api.slack.com/messaging/webhooks"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-emerald-400 hover:underline"
            >
              Slack Incoming Webhook Documentation <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Form */}
          <form onSubmit={handleConnect} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Slack Incoming Webhook URL
              </label>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://hooks.slack.com/services/T000/B000/XXXX"
                required
                className="w-full bg-[#1A1D21] border border-[#2B3038] rounded-xl px-3.5 py-2 text-xs text-gray-200 focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">
                Channel Name (Optional)
              </label>
              <input
                type="text"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                placeholder="#email-alerts"
                className="w-full bg-[#1A1D21] border border-[#2B3038] rounded-xl px-3.5 py-2 text-xs text-gray-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-between">
              {slackConnected ? (
                <button
                  type="button"
                  onClick={handleSendTest}
                  disabled={testSending}
                  className="px-3.5 py-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-all flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  {testSending ? 'Sending Live...' : 'Send Live Test Alert'}
                </button>
              ) : <div />}

              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 text-xs font-semibold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all shadow-md shadow-emerald-500/20 disabled:opacity-50"
              >
                {loading ? 'Connecting...' : slackConnected ? 'Update Webhook' : 'Connect Slack'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

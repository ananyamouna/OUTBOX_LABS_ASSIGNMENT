import React, { useState, useRef } from 'react';
import { SchedulePayload } from '../types';
import {
  X,
  Send,
  Upload,
  Gauge,
  Hourglass,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (payload: SchedulePayload) => Promise<void>;
  defaultSender: string;
}

export const ComposeModal: React.FC<ComposeModalProps> = ({
  isOpen,
  onClose,
  onSchedule,
  defaultSender,
}) => {
  const [senderEmail, setSenderEmail] = useState(defaultSender || 'growth@reachinbox.ai');
  const [recipientInput, setRecipientInput] = useState('');
  const [parsedRecipients, setParsedRecipients] = useState<string[]>([]);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState(
    'Hi {{name}},\n\nI noticed your recent work and wanted to reach out. At ReachInbox, we help teams automate personalized outreach effortlessly.\n\nBest regards,\nReachInbox Growth Team'
  );

  const [scheduleType, setScheduleType] = useState<'immediate' | 'future'>('immediate');
  const [startTime, setStartTime] = useState(() => {
    const d = new Date(Date.now() + 5 * 60 * 1000); // 5 mins from now by default
    return d.toISOString().slice(0, 16);
  });
  const [delaySeconds, setDelaySeconds] = useState(2);
  const [hourlyLimit, setHourlyLimit] = useState(200);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  // Extract valid emails from text or CSV
  const parseEmails = (text: string) => {
    const matches = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
    const unique = Array.from(new Set(matches.map((e) => e.toLowerCase().trim())));
    setParsedRecipients(unique);
    return unique;
  };

  const handleRecipientChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setRecipientInput(val);
    parseEmails(val);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const emails = parseEmails(content);
      setRecipientInput(emails.join('\n'));
    };
    reader.readAsText(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emails = parsedRecipients.length > 0 ? parsedRecipients : parseEmails(recipientInput);

    if (emails.length === 0) {
      setError('Please provide at least one valid recipient email address.');
      return;
    }

    if (!subject.trim()) {
      setError('Email subject is required.');
      return;
    }

    if (!body.trim()) {
      setError('Email body is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSchedule({
        senderEmail,
        recipients: emails,
        subject,
        body,
        startTime: scheduleType === 'future' ? new Date(startTime).toISOString() : undefined,
        delaySeconds,
        hourlyLimit,
      });
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to schedule emails');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#14171A] border border-[#272B32] w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#23272E]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Send className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Compose & Schedule Campaign</h3>
              <p className="text-xs text-gray-400">Queue emails with rate limits and persistence</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-[#1E2228] transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2.5 text-xs text-rose-400">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Sender Email */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Sender Email (From)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="sales@outboxlabs.com"
                required
                className="w-full bg-[#1A1D21] border border-[#2B3038] rounded-xl px-3.5 py-2 text-sm text-gray-200 focus:outline-none focus:border-emerald-500"
              />
              <select
                onChange={(e) => setSenderEmail(e.target.value)}
                className="w-full bg-[#1A1D21] border border-[#2B3038] rounded-xl px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-emerald-500"
              >
                <option value={defaultSender || 'growth@reachinbox.ai'}>Preset: {defaultSender || 'growth@reachinbox.ai'}</option>
                <option value="alex.intern@outboxlabs.com">Preset: alex.intern@outboxlabs.com</option>
                <option value="campaigns@reachinbox.ai">Preset: campaigns@reachinbox.ai</option>
                <option value="outreach@partner.reachinbox.com">Preset: outreach@partner.reachinbox.com</option>
              </select>
            </div>
          </div>

          {/* Recipients / Lead Upload */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-gray-300">
                Recipients (Emails or CSV)
              </label>
              {parsedRecipients.length > 0 && (
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  {parsedRecipients.length} valid email{parsedRecipients.length > 1 ? 's' : ''} detected
                </span>
              )}
            </div>
            <textarea
              value={recipientInput}
              onChange={handleRecipientChange}
              placeholder="Paste comma or newline separated emails: lead1@company.com, lead2@startup.io..."
              rows={3}
              className="w-full bg-[#1A1D21] border border-[#2B3038] rounded-xl p-3 text-sm text-gray-200 focus:outline-none focus:border-emerald-500 resize-none font-mono text-xs"
            />
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1F2329] hover:bg-[#272D35] text-gray-300 rounded-xl border border-[#2D333D] transition-all"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
                Upload CSV / Text Leads
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <span className="text-[11px] text-gray-500">Auto-detects email addresses from files</span>
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Quick question regarding your outbound lead flow"
              required
              className="w-full bg-[#1A1D21] border border-[#2B3038] rounded-xl px-3.5 py-2 text-sm text-gray-200 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Body */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">Email Body</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={5}
              required
              className="w-full bg-[#1A1D21] border border-[#2B3038] rounded-xl p-3 text-sm text-gray-200 focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {/* Scheduler Settings (Delay, Rate Limit, Start Time) */}
          <div className="p-4 bg-[#181B1F] border border-[#262A31] rounded-xl space-y-3">
            <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-emerald-400" />
              Scheduling & Rate Limits
            </h4>

            {/* Timing Mode */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setScheduleType('immediate')}
                className={`py-2 px-3 text-xs font-medium rounded-xl border transition-all ${
                  scheduleType === 'immediate'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-[#1C2025] border-[#2A303A] text-gray-400'
                }`}
              >
                Send Immediately
              </button>
              <button
                type="button"
                onClick={() => setScheduleType('future')}
                className={`py-2 px-3 text-xs font-medium rounded-xl border transition-all ${
                  scheduleType === 'future'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-[#1C2025] border-[#2A303A] text-gray-400'
                }`}
              >
                Schedule for Later
              </button>
            </div>

            {scheduleType === 'future' && (
              <div>
                <label className="block text-xs text-gray-400 mb-1">Execution Start Time</label>
                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full bg-[#14171A] border border-[#2B3038] rounded-xl px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center gap-1">
                  <Hourglass className="w-3 h-3 text-amber-400" />
                  Delay Between Sends (seconds)
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={delaySeconds}
                  onChange={(e) => setDelaySeconds(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-[#14171A] border border-[#2B3038] rounded-xl px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-sky-400" />
                  Hourly Limit (emails/hr)
                </label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={hourlyLimit}
                  onChange={(e) => setHourlyLimit(parseInt(e.target.value, 10) || 1)}
                  className="w-full bg-[#14171A] border border-[#2B3038] rounded-xl px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#23272E]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-semibold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  Scheduling...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Schedule {parsedRecipients.length > 0 ? `${parsedRecipients.length} Emails` : 'Campaign'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

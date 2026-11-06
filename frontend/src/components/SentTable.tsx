import React from 'react';
import { EmailJob } from '../types';
import {
  CheckCircle2,
  XCircle,
  MailCheck,
  RefreshCw,
  Send,
  Eye,
} from 'lucide-react';
import { format } from 'date-fns';

interface SentTableProps {
  emails: EmailJob[];
  isLoading: boolean;
  onRefresh: () => void;
  onOpenCompose: () => void;
}

export const SentTable: React.FC<SentTableProps> = ({
  emails,
  isLoading,
  onRefresh,
  onOpenCompose,
}) => {
  if (isLoading) {
    return (
      <div className="bg-[#14171A] border border-[#23272E] rounded-2xl p-8 space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="animate-pulse flex items-center justify-between py-3 border-b border-[#1E2228]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#222730]" />
              <div className="space-y-1.5">
                <div className="w-48 h-3.5 bg-[#222730] rounded" />
                <div className="w-32 h-3 bg-[#1C2026] rounded" />
              </div>
            </div>
            <div className="w-24 h-4 bg-[#222730] rounded" />
            <div className="w-20 h-6 bg-[#222730] rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (emails.length === 0) {
    return (
      <div className="bg-[#14171A] border border-[#23272E] rounded-2xl p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#1D2127] border border-[#2B313B] flex items-center justify-center mx-auto mb-4">
          <MailCheck className="w-8 h-8 text-gray-500" />
        </div>
        <h3 className="text-base font-bold text-white mb-1">No sent emails yet</h3>
        <p className="text-xs text-gray-400 max-w-sm mx-auto mb-6">
          Emails sent by the scheduler will appear here with live Ethereal preview links and delivery timestamps.
        </p>
        <button
          onClick={onOpenCompose}
          className="px-4 py-2 text-xs font-semibold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <Send className="w-3.5 h-3.5" />
          Send First Campaign
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#14171A] border border-[#23272E] rounded-2xl overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-[#23272E] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
            Delivered Emails
          </span>
          <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
            {emails.length} total
          </span>
        </div>
        <button
          onClick={onRefresh}
          className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-[#1E2228] transition-all"
          title="Refresh Table"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#111316] text-gray-400 font-semibold border-b border-[#23272E]">
            <tr>
              <th className="px-6 py-3.5">Recipient</th>
              <th className="px-6 py-3.5">Sender</th>
              <th className="px-6 py-3.5">Subject</th>
              <th className="px-6 py-3.5">Sent Time</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5 text-right">Ethereal Preview</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D2127]">
            {emails.map((job) => {
              const sentDate = job.sentAt ? new Date(job.sentAt) : new Date(job.updatedAt || job.createdAt);
              const isSent = job.status === 'SENT';

              return (
                <tr key={job.id} className="hover:bg-[#181B1F] transition-colors">
                  {/* Recipient */}
                  <td className="px-6 py-4 font-medium text-white">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                        <MailCheck className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <span className="truncate max-w-[200px]">{job.recipientEmail}</span>
                    </div>
                  </td>

                  {/* Sender */}
                  <td className="px-6 py-4 text-gray-400 truncate max-w-[150px]">
                    {job.senderEmail}
                  </td>

                  {/* Subject */}
                  <td className="px-6 py-4 text-gray-300 font-medium">
                    <span className="truncate max-w-[220px] block">{job.subject}</span>
                  </td>

                  {/* Sent Time */}
                  <td className="px-6 py-4 text-gray-300 font-medium">
                    {format(sentDate, 'MMM d, yyyy · HH:mm:ss')}
                  </td>

                  {/* Status Badge */}
                  <td className="px-6 py-4">
                    {isSent ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" />
                        Sent
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        <XCircle className="w-3 h-3" />
                        Failed
                      </span>
                    )}
                  </td>

                  {/* Ethereal Preview Button */}
                  <td className="px-6 py-4 text-right">
                    {job.etherealPreviewUrl ? (
                      <a
                        href={job.etherealPreviewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 rounded-xl transition-all"
                      >
                        <Eye className="w-3 h-3" />
                        View Email ↗
                      </a>
                    ) : (
                      <span className="text-gray-600 text-[11px]">No preview</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

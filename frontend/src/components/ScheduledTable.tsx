import React from 'react';
import { EmailJob } from '../types';
import {
  Clock,
  AlertCircle,
  Trash2,
  Send,
  RefreshCw,
  Mail,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';

interface ScheduledTableProps {
  emails: EmailJob[];
  isLoading: boolean;
  onCancel: (id: string) => void;
  onRefresh: () => void;
  onOpenCompose: () => void;
}

export const ScheduledTable: React.FC<ScheduledTableProps> = ({
  emails,
  isLoading,
  onCancel,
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
          <Clock className="w-8 h-8 text-emerald-400" />
        </div>
        <h3 className="text-base font-bold text-white mb-1">No scheduled emails in queue</h3>
        <p className="text-xs text-gray-400 max-w-sm mx-auto mb-6">
          Your pipeline is clear. Compose and schedule a new email campaign to trigger BullMQ delayed execution.
        </p>
        <button
          onClick={onOpenCompose}
          className="px-4 py-2 text-xs font-semibold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20"
        >
          <Send className="w-3.5 h-3.5" />
          Schedule New Campaign
        </button>
      </div>
    );
  }

  return (
    <div className="bg-[#14171A] border border-[#23272E] rounded-2xl overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-[#23272E] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
            Scheduled Queue
          </span>
          <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
            {emails.length} pending
          </span>
        </div>
        <button
          onClick={onRefresh}
          className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-[#1E2228] transition-all"
          title="Refresh Queue"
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
              <th className="px-6 py-3.5">Scheduled For</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1D2127]">
            {emails.map((job) => {
              const schedDate = new Date(job.scheduledAt);
              const isPast = schedDate.getTime() <= Date.now();

              return (
                <tr key={job.id} className="hover:bg-[#181B1F] transition-colors">
                  {/* Recipient */}
                  <td className="px-6 py-4 font-medium text-white">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center flex-shrink-0">
                        <Mail className="w-3.5 h-3.5 text-emerald-400" />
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

                  {/* Scheduled For */}
                  <td className="px-6 py-4">
                    <div className="text-gray-200 font-medium">
                      {format(schedDate, 'MMM d, yyyy · HH:mm:ss')}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {isPast ? 'Processing shortly' : `in ${formatDistanceToNow(schedDate)}`}
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="px-6 py-4">
                    {job.status === 'RATE_LIMITED' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        <AlertCircle className="w-3 h-3" />
                        Rate Limited (Rescheduled)
                      </span>
                    ) : job.status === 'PROCESSING' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                        Processing
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <Clock className="w-3 h-3" />
                        Scheduled
                      </span>
                    )}
                  </td>

                  {/* Action */}
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => onCancel(job.id)}
                      className="p-1.5 text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                      title="Cancel email send"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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

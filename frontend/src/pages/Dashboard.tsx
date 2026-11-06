import React, { useState, useEffect, useCallback } from 'react';
import { User, EmailJob, DashboardStats, SchedulePayload } from '../types';
import { Header } from '../components/Header';
import { StatCard } from '../components/StatCard';
import { ScheduledTable } from '../components/ScheduledTable';
import { SentTable } from '../components/SentTable';
import { ComposeModal } from '../components/ComposeModal';
import { SlackModal } from '../components/SlackModal';
import { emailApi, statsApi, slackApi } from '../services/api';
import {
  Clock,
  CheckCircle2,
  Layers,
  Plus,
  RefreshCw,
  Sliders,
} from 'lucide-react';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'scheduled' | 'sent'>('scheduled');

  const [scheduledEmails, setScheduledEmails] = useState<EmailJob[]>([]);
  const [sentEmails, setSentEmails] = useState<EmailJob[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  const [loadingScheduled, setLoadingScheduled] = useState(true);
  const [loadingSent, setLoadingSent] = useState(true);

  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [isSlackOpen, setIsSlackOpen] = useState(false);
  const [slackConnected, setSlackConnected] = useState(!!user.slackConnected);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchEngine, setSearchEngine] = useState<'elasticsearch' | 'database'>('elasticsearch');

  // Load stats
  const fetchStats = useCallback(async () => {
    try {
      const data = await statsApi.getStats();
      setStats(data);
      if (data.system?.elasticsearchOnline !== undefined) {
        setSearchEngine(data.system.elasticsearchOnline ? 'elasticsearch' : 'database');
      }
    } catch (err) {
      console.warn('Failed to fetch stats:', err);
    }
  }, []);

  // Load scheduled emails
  const fetchScheduled = useCallback(async () => {
    setLoadingScheduled(true);
    try {
      const data = await emailApi.getScheduledEmails();
      setScheduledEmails(data.emails || []);
    } catch (err) {
      console.error('Error fetching scheduled emails:', err);
    } finally {
      setLoadingScheduled(false);
    }
  }, []);

  // Load sent emails
  const fetchSent = useCallback(async () => {
    setLoadingSent(true);
    try {
      const data = await emailApi.getSentEmails();
      setSentEmails(data.emails || []);
    } catch (err) {
      console.error('Error fetching sent emails:', err);
    } finally {
      setLoadingSent(false);
    }
  }, []);

  // Search emails via Elasticsearch
  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);
      if (!query.trim()) {
        fetchScheduled();
        fetchSent();
        return;
      }

      try {
        const data = await emailApi.searchEmails(query);
        setSearchEngine(data.searchEngine);
        const results = data.results || [];
        setScheduledEmails(
          results.filter((e: EmailJob) =>
            ['SCHEDULED', 'QUEUED', 'PROCESSING', 'RATE_LIMITED'].includes(e.status)
          )
        );
        setSentEmails(results.filter((e: EmailJob) => ['SENT', 'FAILED'].includes(e.status)));
      } catch (err) {
        console.error('Search error:', err);
      }
    },
    [fetchScheduled, fetchSent]
  );

  // Schedule email handler
  const handleScheduleSubmit = async (payload: SchedulePayload) => {
    await emailApi.scheduleEmails(payload);
    await Promise.all([fetchScheduled(), fetchSent(), fetchStats()]);
  };

  // Cancel email handler
  const handleCancelEmail = async (id: string) => {
    try {
      await emailApi.cancelEmail(id);
      await Promise.all([fetchScheduled(), fetchStats()]);
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to cancel job');
    }
  };

  // Initial load and periodic polling
  useEffect(() => {
    fetchScheduled();
    fetchSent();
    fetchStats();

    // Check Slack status
    slackApi.getStatus().then((res) => {
      setSlackConnected(res.connected);
    }).catch(() => {});

    // Live refresh every 4 seconds
    const interval = setInterval(() => {
      fetchStats();
      if (activeTab === 'scheduled') {
        emailApi.getScheduledEmails().then((res) => setScheduledEmails(res.emails || []));
      } else {
        emailApi.getSentEmails().then((res) => setSentEmails(res.emails || []));
      }
    }, 4000);

    return () => clearInterval(interval);
  }, [fetchScheduled, fetchSent, fetchStats, activeTab]);

  return (
    <div className="min-h-screen bg-[#0D0F11] text-[#E6E8EC]">
      {/* Top Header */}
      <Header
        user={user}
        onLogout={onLogout}
        onOpenSlackModal={() => setIsSlackOpen(true)}
        searchQuery={searchQuery}
        onSearchChange={handleSearch}
        searchEngine={searchEngine}
        slackConnected={slackConnected}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Scheduled in Queue"
            value={stats?.database?.scheduled ?? scheduledEmails.length}
            subtitle={`${stats?.queue?.delayed ?? 0} delayed, ${stats?.queue?.waiting ?? 0} waiting`}
            icon={Clock}
            badge="BullMQ Active"
            trendColor="emerald"
          />

          <StatCard
            title="Delivered Emails"
            value={stats?.database?.sent ?? sentEmails.length}
            subtitle={`${stats?.queue?.completed ?? 0} jobs processed via Ethereal`}
            icon={CheckCircle2}
            badge="Verified SMTP"
            trendColor="blue"
          />

          <StatCard
            title="Hourly Rate Limit"
            value={`${stats?.rateLimit?.remainingThisHour ?? 200} left`}
            subtitle={`Window: ${stats?.rateLimit?.currentHourWindow ?? 'Current'}`}
            icon={Sliders}
            trendColor="purple"
            progress={{
              current: stats?.rateLimit?.sentThisHour ?? 0,
              max: stats?.rateLimit?.hourlyLimit ?? 200,
            }}
          />

          <StatCard
            title="Worker Concurrency"
            value={`${stats?.system?.workerConcurrency ?? 5} parallel`}
            subtitle={`Delay: ${stats?.system?.defaultDelaySeconds ?? 2}s between sends`}
            icon={Layers}
            badge={stats?.system?.elasticsearchOnline ? 'Elastic Search' : 'DB Search'}
            trendColor="amber"
          />
        </div>

        {/* Dashboard Navigation & Actions Bar */}
        <div className="bg-[#14171A] border border-[#23272E] rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Tabs */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto bg-[#191D22] p-1 rounded-xl border border-[#262C35]">
            <button
              onClick={() => setActiveTab('scheduled')}
              className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${
                activeTab === 'scheduled'
                  ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Scheduled Emails</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeTab === 'scheduled' ? 'bg-black/20 text-black' : 'bg-[#222730] text-gray-400'
                }`}
              >
                {scheduledEmails.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('sent')}
              className={`flex-1 sm:flex-initial px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-2 ${
                activeTab === 'sent'
                  ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Sent Emails</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeTab === 'sent' ? 'bg-black/20 text-black' : 'bg-[#222730] text-gray-400'
                }`}
              >
                {sentEmails.length}
              </span>
            </button>
          </div>

          {/* Action Button: Compose New Email */}
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={() => {
                fetchScheduled();
                fetchSent();
                fetchStats();
              }}
              className="p-2.5 text-gray-400 hover:text-white bg-[#191D22] hover:bg-[#232932] border border-[#262C35] rounded-xl transition-all"
              title="Refresh Queue"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsComposeOpen(true)}
              className="w-full sm:w-auto px-5 py-2.5 text-xs font-bold text-black bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Compose New Email</span>
            </button>
          </div>
        </div>

        {/* Tab Views */}
        {activeTab === 'scheduled' ? (
          <ScheduledTable
            emails={scheduledEmails}
            isLoading={loadingScheduled}
            onCancel={handleCancelEmail}
            onRefresh={fetchScheduled}
            onOpenCompose={() => setIsComposeOpen(true)}
          />
        ) : (
          <SentTable
            emails={sentEmails}
            isLoading={loadingSent}
            onRefresh={fetchSent}
            onOpenCompose={() => setIsComposeOpen(true)}
          />
        )}
      </main>

      {/* Compose Email Modal */}
      <ComposeModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        onSchedule={handleScheduleSubmit}
        defaultSender={user.email}
      />

      {/* Slack Webhook Modal */}
      <SlackModal
        isOpen={isSlackOpen}
        onClose={() => setIsSlackOpen(false)}
        slackConnected={slackConnected}
        onStatusChange={(status) => setSlackConnected(status)}
      />
    </div>
  );
};

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AudioWaveform,
  Grid3X3,
  Activity,
  Cpu,
  Monitor,
  Plus,
  Library,
  Settings,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { soundsApi, detectionsApi } from '@/services/api';
import { localAgent, type LocalAgentStatus } from '@/services/localAgent';
import { Card, Badge, Button, EmptyState } from '@/components/ui';
import type { SoundProfile, DetectionEvent } from '@/types';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const fullName = user?.user_metadata?.full_name || 'User';

  const [sounds, setSounds] = useState<SoundProfile[]>([]);
  const [detections, setDetections] = useState<DetectionEvent[]>([]);
  const [agentStatus, setAgentStatus] = useState<LocalAgentStatus | null>(null);
  const [togglingMonitor, setTogglingMonitor] = useState(false);

  const refreshAgentStatus = () => {
    localAgent
      .getStatus()
      .then((s) => setAgentStatus(s))
      .catch(() => setAgentStatus(null));
  };

  useEffect(() => {
    soundsApi
      .list()
      .then((res) => {
        if (res?.data?.data) setSounds(res.data.data);
      })
      .catch(() => {});

    detectionsApi
      .list({ per_page: '5' })
      .then((res) => {
        if (res?.data?.data) setDetections(res.data.data);
      })
      .catch(() => {});

    refreshAgentStatus();
    const timer = window.setInterval(refreshAgentStatus, 3000);
    return () => window.clearInterval(timer);
  }, []);

  const handleToggleMonitoring = async () => {
    setTogglingMonitor(true);
    try {
      const next = agentStatus?.monitoring
        ? await localAgent.stopMonitoring()
        : await localAgent.startMonitoring();
      setAgentStatus(next);
      notify(
        'success',
        next.monitoring ? 'Monitoring started' : 'Monitoring stopped',
        next.monitoring
          ? 'EchoSense is now listening through your microphone.'
          : 'Continuous monitoring stopped and volume restored.'
      );
    } catch (err: any) {
      notify('error', 'Desktop Agent error', err?.message);
    } finally {
      setTogglingMonitor(false);
    }
  };

  const enabledCategories = sounds.filter((s) => s.sound_type === 'predefined' && s.is_enabled).length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">
          {getGreeting()}, {fullName}
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Your personalized sound awareness overview.
        </p>
      </div>

      {/* Monitoring Status Card */}
      <Card className="border-accent-primary/30 bg-gradient-to-br from-bg-card to-bg-elevated/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-accent-primary/10 border border-accent-primary/20 flex items-center justify-center text-accent-primary">
              <Monitor className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-semibold text-text-primary">Desktop Agent</h2>
                <Badge variant={agentStatus ? (agentStatus.monitoring ? 'success' : 'info') : 'danger'} dot>
                  {agentStatus
                    ? agentStatus.monitoring
                      ? 'Monitoring Active'
                      : 'Connected'
                    : 'Not Connected'}
                </Badge>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Local Windows monitoring agent status
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {agentStatus ? (
              <Button
                variant={agentStatus.monitoring ? 'danger' : 'primary'}
                size="sm"
                loading={togglingMonitor}
                onClick={handleToggleMonitoring}
              >
                {agentStatus.monitoring ? 'Stop Monitoring' : 'Start Monitoring'}
              </Button>
            ) : (
              <Link to="/dashboard/agent">
                <Button variant="secondary" size="sm">
                  Connect Agent
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
          <div>
            <p className="text-xs text-text-muted">Connection Status</p>
            <p className="text-sm font-medium text-text-primary mt-1">
              {agentStatus ? 'Connected' : 'Disconnected'}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Monitoring</p>
            <p className="text-sm font-medium text-text-secondary mt-1">
              {agentStatus?.monitoring ? 'Active' : 'Inactive'}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Selected Microphone</p>
            <p className="text-sm font-medium text-text-secondary mt-1 truncate">
              {agentStatus?.mic_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Enrolled Classifiers</p>
            <p className="text-sm font-medium text-text-secondary mt-1">
              {agentStatus?.custom_sounds?.length
                ? agentStatus.custom_sounds.join(', ')
                : '—'}
            </p>
          </div>
        </div>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-secondary/10 text-accent-secondary flex items-center justify-center">
              <AudioWaveform className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{sounds.length}</p>
              <p className="text-xs text-text-secondary">Registered Sounds</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-primary/10 text-accent-primary flex items-center justify-center">
              <Grid3X3 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{enabledCategories}</p>
              <p className="text-xs text-text-secondary">Categories Enabled</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-success/10 text-success flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">{detections.length}</p>
              <p className="text-xs text-text-secondary">Detections Today</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-danger/10 text-danger flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-text-primary">
                {agentStatus ? (agentStatus.monitoring ? 'Active' : 'Ready') : 'Offline'}
              </p>
              <p className="text-xs text-text-secondary">Desktop Agent</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Registered Sounds Overview */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">Your Sounds</h2>
          <Link to="/dashboard/sounds" className="text-xs text-accent-primary hover:underline">
            View all
          </Link>
        </div>

        {sounds.length === 0 ? (
          <Card>
            <EmptyState
              icon={<AudioWaveform className="w-7 h-7" />}
              title="No sounds registered"
              description="Start by adding predefined categories or enrolling your own personalized sounds."
              action={
                <Link to="/dashboard/add-sound">
                  <Button icon={<Plus className="w-4 h-4" />}>Add Sound</Button>
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {sounds.slice(0, 6).map((sound) => (
              <Link key={sound.id} to={`/dashboard/sounds/${sound.id}`}>
                <Card hover>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-text-primary">{sound.sound_name}</h3>
                      <p className="text-xs text-text-secondary mt-0.5">{sound.category}</p>
                    </div>
                    <Badge variant={sound.sound_type === 'personalized' ? 'primary' : 'info'}>
                      {sound.sound_type}
                    </Badge>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-text-muted">
                    <span>{sound.is_enabled ? 'Enabled' : 'Disabled'}</span>
                    <span>Status: {sound.status.replace('_', ' ')}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recent Detections */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">Recent Detections</h2>
          <Link to="/dashboard/history" className="text-xs text-accent-primary hover:underline">
            View history
          </Link>
        </div>

        {detections.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Activity className="w-7 h-7" />}
              title="No detections yet"
              description="Detections will appear here once the desktop agent is connected and monitoring."
            />
          </Card>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm text-left">
              <thead className="bg-bg-elevated text-text-secondary text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Sound</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Confidence</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {detections.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-medium">{d.sound_name || d.sound_profile_id}</td>
                    <td className="px-4 py-3 text-text-secondary">
                      {new Date(d.detected_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">{Math.round(d.confidence * 100)}%</td>
                    <td className="px-4 py-3 text-text-secondary">{d.action_performed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </section>

      {/* Quick Actions */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text-primary">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/dashboard/add-sound">
            <Card hover className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent-primary/10 text-accent-primary flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Add New Sound</span>
            </Card>
          </Link>
          <Link to="/dashboard/sounds">
            <Card hover className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent-secondary/10 text-accent-secondary flex items-center justify-center">
                <Library className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Sound Library</span>
            </Card>
          </Link>
          <Link to="/dashboard/actions">
            <Card hover className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/10 text-success flex items-center justify-center">
                <Settings className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Configure Actions</span>
            </Card>
          </Link>
          <Link to="/dashboard/agent">
            <Card hover className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 text-warning flex items-center justify-center">
                <Cpu className="w-5 h-5" />
              </div>
              <span className="text-sm font-medium">Connect Agent</span>
            </Card>
          </Link>
        </div>
      </section>
    </div>
  );
}


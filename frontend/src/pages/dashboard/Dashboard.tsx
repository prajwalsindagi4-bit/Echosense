import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AudioWaveform,
  Monitor,
  Plus,
  Library,
  Zap,
  ArrowRight,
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

  const enabledCategories = sounds.filter(
    (s) => s.sound_type === 'predefined' && s.is_enabled
  ).length;

  return (
    <div className="space-y-10">
      {/* ══════ HERO SPLIT BANNER + OVERLAPPING 3-FEATURE CARDS ══════ */}
      <div>
        <div className="relative rounded-2xl overflow-hidden border border-border bg-bg-sidebar shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center min-h-[300px] sm:min-h-[340px]">
            {/* Left Side: Bespoke 3D Acoustic Artwork */}
            <div className="lg:col-span-6 relative h-56 sm:h-72 lg:h-[360px] overflow-hidden">
              <img
                src="/dashboard-hero.jpg"
                alt="EchoSense 3D acoustic headphones and soundwaves"
                className="w-full h-full object-cover object-center"
              />
              {/* Seamless blend from artwork into right panel */}
              <div className="hidden lg:block absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-bg-sidebar via-bg-sidebar/70 to-transparent pointer-events-none" />
              <div className="lg:hidden absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-bg-sidebar to-transparent pointer-events-none" />
            </div>

            {/* Right Side: Welcome & Live Agent Controls */}
            <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 lg:pb-16 space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge
                  variant={agentStatus ? (agentStatus.monitoring ? 'success' : 'info') : 'danger'}
                  dot
                >
                  {agentStatus
                    ? agentStatus.monitoring
                      ? 'Monitoring Active'
                      : 'Desktop Agent Connected'
                    : 'Agent Disconnected'}
                </Badge>
                {agentStatus?.mic_name && (
                  <span className="text-xs text-text-muted">• {agentStatus.mic_name}</span>
                )}
              </div>

              <div className="space-y-2">
                <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-text-primary">
                  {getGreeting()}, {fullName}
                </h1>
                <p className="text-sm sm:text-base text-text-secondary leading-relaxed max-w-xl">
                  Monitor important ambient sounds in real time with local AI classification and
                  automatic Windows volume ducking — private on your device.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1 pb-4 lg:pb-0">
                {agentStatus ? (
                  <Button
                    variant={agentStatus.monitoring ? 'danger' : 'primary'}
                    loading={togglingMonitor}
                    onClick={handleToggleMonitoring}
                  >
                    {agentStatus.monitoring ? 'Stop Monitoring' : 'Start Monitoring'}
                  </Button>
                ) : (
                  <Link to="/dashboard/agent">
                    <Button variant="primary">Connect Desktop Agent</Button>
                  </Link>
                )}
                <Link to="/dashboard/add-sound">
                  <Button variant="secondary" icon={<Plus className="w-4 h-4" />}>
                    Add Sound
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Floating 3-Column Feature Cards (matching reference layout) */}
        <div className="relative z-10 -mt-8 sm:-mt-10 px-3 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Feature 1: Sound Profiles */}
          <Link to="/dashboard/sounds" className="block group">
            <Card
              hover
              className="h-full bg-bg-card/95 backdrop-blur border-border shadow-[0_14px_34px_rgba(0,0,0,0.4)] p-6 space-y-3"
            >
              <div className="w-11 h-11 rounded-xl bg-accent-secondary/10 border border-accent-secondary/25 text-accent-secondary flex items-center justify-center">
                <Library className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary group-hover:text-accent-secondary transition-colors">
                  {sounds.length} Registered {sounds.length === 1 ? 'Sound' : 'Sounds'}
                </h3>
                <p className="text-xs sm:text-sm text-text-secondary mt-1 leading-relaxed">
                  {agentStatus?.custom_sounds?.length
                    ? `Enrolled classifiers: ${agentStatus.custom_sounds.join(', ')}.`
                    : 'Enroll custom sounds or enable predefined alerts.'}
                </p>
              </div>
              <div className="pt-1 inline-flex items-center gap-1.5 text-xs font-medium text-accent-secondary">
                Manage Sound Library
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Card>
          </Link>

          {/* Feature 2: Local Desktop Agent */}
          <Link to="/dashboard/agent" className="block group">
            <Card
              hover
              className="h-full bg-bg-card/95 backdrop-blur border-border shadow-[0_14px_34px_rgba(0,0,0,0.4)] p-6 space-y-3"
            >
              <div className="w-11 h-11 rounded-xl bg-accent-primary/10 border border-accent-primary/25 text-accent-primary flex items-center justify-center">
                <Monitor className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary group-hover:text-accent-primary transition-colors">
                  Agent: {agentStatus ? (agentStatus.monitoring ? 'Active' : 'Ready') : 'Offline'}
                </h3>
                <p className="text-xs sm:text-sm text-text-secondary mt-1 leading-relaxed">
                  {agentStatus
                    ? `Connected via ${agentStatus.mic_name || 'Windows microphone'} on 127.0.0.1:5055.`
                    : 'Install and start the Windows Desktop Agent to monitor audio.'}
                </p>
              </div>
              <div className="pt-1 inline-flex items-center gap-1.5 text-xs font-medium text-accent-primary">
                Configure Desktop Agent
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Card>
          </Link>

          {/* Feature 3: Detections & Smart Actions */}
          <Link to="/dashboard/history" className="block group">
            <Card
              hover
              className="h-full bg-bg-card/95 backdrop-blur border-border shadow-[0_14px_34px_rgba(0,0,0,0.4)] p-6 space-y-3"
            >
              <div className="w-11 h-11 rounded-xl bg-success/10 border border-success/25 text-success flex items-center justify-center">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary group-hover:text-success transition-colors">
                  {detections.length} {detections.length === 1 ? 'Detection' : 'Detections'} Today
                </h3>
                <p className="text-xs sm:text-sm text-text-secondary mt-1 leading-relaxed">
                  {enabledCategories} predefined {enabledCategories === 1 ? 'category' : 'categories'} enabled with automatic media ducking.
                </p>
              </div>
              <div className="pt-1 inline-flex items-center gap-1.5 text-xs font-medium text-success">
                View Detection History
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Card>
          </Link>
        </div>
      </div>

      {/* ══════ YOUR SOUNDS ══════ */}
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

      {/* ══════ RECENT DETECTIONS ══════ */}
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
    </div>
  );
}

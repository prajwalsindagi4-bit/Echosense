import {
  Monitor,
  Activity,
  Volume2,
  Shield,
  RefreshCw,
  Download,
  Terminal,
} from 'lucide-react';
import { Card, Badge, Button } from '@/components/ui';

const setupSteps = [
  {
    num: 1,
    title: 'Download the Agent',
    description: 'Download the EchoSense Desktop Agent for Windows.',
    badge: 'Coming Soon',
  },
  {
    num: 2,
    title: 'Install & Launch',
    description: 'Install the application and launch it. The agent runs in your system tray.',
  },
  {
    num: 3,
    title: 'Sign In',
    description: 'Sign in with your EchoSense account to pair this device securely.',
  },
  {
    num: 4,
    title: 'Start Monitoring',
    description: 'Select your microphone and start local environmental monitoring.',
  },
];

const agentFeatures = [
  {
    icon: Activity,
    title: 'Continuous Monitoring',
    description: 'Listens for enrolled sounds using your local microphone.',
  },
  {
    icon: Volume2,
    title: 'System Volume Control',
    description: 'Automatically adjusts Windows volume when sounds are detected.',
  },
  {
    icon: Shield,
    title: 'Local Processing',
    description: 'Audio is processed locally and never sent to the cloud by default.',
  },
  {
    icon: RefreshCw,
    title: 'Profile Sync',
    description: 'Syncs your sound profiles and configured actions from your account.',
  },
];

export default function DesktopAgentPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Desktop Agent</h1>
        <p className="text-sm text-text-secondary mt-1">
          Connect and manage the EchoSense Windows desktop application.
        </p>
      </div>

      {/* Connection Status Card */}
      <Card className="border-accent-primary/30 bg-gradient-to-br from-bg-card to-bg-elevated/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-bg-elevated border border-border flex items-center justify-center text-text-secondary">
              <Monitor className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold">Not Installed</h2>
                <Badge variant="danger" dot>
                  Not Connected
                </Badge>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                No Windows desktop agent is currently paired with this account.
              </p>
            </div>
          </div>

          <Button disabled icon={<Download className="w-4 h-4" />}>
            Download Agent (Coming Soon)
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-5">
          <div>
            <p className="text-xs text-text-muted">Device Name</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Operating System</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Agent Version</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Microphone</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Last Heartbeat</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Monitoring State</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
        </div>
      </Card>

      {/* Getting Started */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Connection Flow</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {setupSteps.map((s) => (
            <Card key={s.num} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-full bg-accent-primary text-white text-xs font-bold flex items-center justify-center">
                  {s.num}
                </div>
                {s.badge && <Badge variant="muted">{s.badge}</Badge>}
              </div>
              <h3 className="font-semibold text-sm">{s.title}</h3>
              <p className="text-xs text-text-secondary leading-relaxed">{s.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">What the Desktop Agent Does</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {agentFeatures.map((f) => {
            const Icon = f.icon;
            return (
              <Card key={f.title} className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-primary/10 text-accent-primary flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">{f.title}</h3>
                  <p className="text-xs text-text-secondary mt-1">{f.description}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Technical Details & System Requirements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-accent-secondary" />
            <h3 className="font-semibold text-sm">Planned API Integration</h3>
          </div>
          <div className="space-y-2 text-xs font-mono text-text-secondary">
            <p>POST /api/devices/register — Device registration</p>
            <p>POST /api/devices/heartbeat — Heartbeat &amp; mic status</p>
            <p>GET /api/sounds — Profile synchronization</p>
            <p>GET /api/detections — Detection event history</p>
          </div>
          <p className="text-xs text-text-muted pt-1">
            These endpoints are ready for the desktop agent to connect.
          </p>
        </Card>

        <Card className="space-y-3">
          <h3 className="font-semibold text-sm">System Requirements</h3>
          <ul className="space-y-2 text-xs text-text-secondary list-disc list-inside">
            <li>Windows 10 or later</li>
            <li>Microphone access</li>
            <li>Internet connection for initial setup and profile sync</li>
            <li>Python 3.8+ (for the agent runtime)</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

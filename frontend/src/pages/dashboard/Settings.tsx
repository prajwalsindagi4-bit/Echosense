import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Shield, Bell, Volume2, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { Card, Button, Input, Badge, ConfirmDialog } from '@/components/ui';

type TabId = 'account' | 'privacy' | 'notifications' | 'audio' | 'security';

const tabs: { id: TabId; label: string; icon: any }[] = [
  { id: 'account', label: 'Account', icon: User },
  { id: 'privacy', label: 'Privacy', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'audio', label: 'Audio', icon: Volume2 },
  { id: 'security', label: 'Security', icon: Lock },
];

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>('account');
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || '');
  const email = user?.email || '';

  // Privacy state
  const [cloudBackup, setCloudBackup] = useState(false);
  const [recordingStorage, setRecordingStorage] = useState<'local' | 'cloud'>('local');
  const [deleteSoundsOpen, setDeleteSoundsOpen] = useState(false);
  const [deleteHistoryOpen, setDeleteHistoryOpen] = useState(false);

  // Notifications state
  const [desktopNotifs, setDesktopNotifs] = useState(true);
  const [detectionAlerts, setDetectionAlerts] = useState(true);
  const [notifSound, setNotifSound] = useState(true);

  // Audio state
  const [monitoringMode, setMonitoringMode] = useState('Continuous');
  const [defaultVolume, setDefaultVolume] = useState(20);
  const [duckDuration, setDuckDuration] = useState(5);

  // Security state
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const initials = (fullName || 'ES')
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Settings</h1>
        <p className="text-sm text-text-secondary mt-1">
          Manage your account, privacy, notification, and audio preferences.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-accent-primary/10 text-accent-primary border border-accent-primary/30'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-elevated'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Account */}
      {activeTab === 'account' && (
        <Card className="space-y-6 max-w-2xl">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-accent-primary flex items-center justify-center text-white font-bold text-lg">
              {initials}
            </div>
            <div>
              <p className="font-semibold text-text-primary">{fullName || 'EchoSense User'}</p>
              <p className="text-xs text-text-secondary">{email}</p>
            </div>
          </div>

          <Input
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Input
            label="Email"
            value={email}
            disabled
            hint="Contact support to change your email address."
          />

          <Button onClick={() => notify('success', 'Profile saved', 'Your account settings were updated.')}>
            Save Changes
          </Button>
        </Card>
      )}

      {/* Privacy */}
      {activeTab === 'privacy' && (
        <div className="space-y-4 max-w-2xl">
          <Card className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Cloud Backup</p>
                <p className="text-xs text-text-secondary">
                  Back up sound profile metadata to the cloud.
                </p>
              </div>
              <input
                type="checkbox"
                checked={cloudBackup}
                onChange={(e) => setCloudBackup(e.target.checked)}
                className="accent-accent-primary w-4 h-4"
              />
            </div>

            <div className="pt-3 border-t border-border space-y-2">
              <p className="text-sm font-medium">Recording Storage</p>
              <div className="flex gap-4 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="storage"
                    checked={recordingStorage === 'local'}
                    onChange={() => setRecordingStorage('local')}
                    className="accent-accent-primary"
                  />
                  Local Only (Default)
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="storage"
                    checked={recordingStorage === 'cloud'}
                    onChange={() => setRecordingStorage('cloud')}
                    className="accent-accent-primary"
                  />
                  Cloud Backup
                </label>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="text-sm font-semibold">Data Deletion</p>
            <div className="flex flex-wrap gap-3">
              <Button variant="danger" size="sm" onClick={() => setDeleteSoundsOpen(true)}>
                Delete All Sound Data
              </Button>
              <Button variant="danger" size="sm" onClick={() => setDeleteHistoryOpen(true)}>
                Delete All Detection History
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Notifications */}
      {activeTab === 'notifications' && (
        <Card className="space-y-4 max-w-2xl">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm">Desktop notifications for detected sounds</span>
            <input
              type="checkbox"
              checked={desktopNotifs}
              onChange={(e) => setDesktopNotifs(e.target.checked)}
              className="accent-accent-primary w-4 h-4"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm">Show detection alerts in dashboard</span>
            <input
              type="checkbox"
              checked={detectionAlerts}
              onChange={(e) => setDetectionAlerts(e.target.checked)}
              className="accent-accent-primary w-4 h-4"
            />
          </label>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm text-text-secondary">Email notifications</span>
              <Badge variant="muted">Coming Soon</Badge>
            </div>
            <input type="checkbox" disabled className="w-4 h-4 opacity-40" />
          </div>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm">Play sound when notifications appear</span>
            <input
              type="checkbox"
              checked={notifSound}
              onChange={(e) => setNotifSound(e.target.checked)}
              className="accent-accent-primary w-4 h-4"
            />
          </label>
        </Card>
      )}

      {/* Audio */}
      {activeTab === 'audio' && (
        <Card className="space-y-5 max-w-2xl">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-secondary">
              Preferred Microphone
            </label>
            <select className="w-full bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary">
              <option>No microphones available — connect desktop agent</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-secondary">
              Monitoring Mode
            </label>
            <select
              value={monitoringMode}
              onChange={(e) => setMonitoringMode(e.target.value)}
              className="w-full bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
            >
              <option value="Continuous">Continuous</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Manual">Manual</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-secondary">
              Default Volume Reduction: {defaultVolume}%
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={defaultVolume}
              onChange={(e) => setDefaultVolume(Number(e.target.value))}
              className="w-full accent-accent-primary"
            />
          </div>

          <Input
            label="Audio Ducking Duration (seconds)"
            type="number"
            min={1}
            max={60}
            value={duckDuration}
            onChange={(e) => setDuckDuration(Number(e.target.value))}
          />

          <Button onClick={() => notify('success', 'Audio settings saved')}>Save Preferences</Button>
        </Card>
      )}

      {/* Security */}
      {activeTab === 'security' && (
        <div className="space-y-4 max-w-2xl">
          <Card className="space-y-4">
            <h2 className="text-base font-semibold">Change Password</h2>
            <Input label="Current Password" type="password" />
            <Input label="New Password" type="password" />
            <Input label="Confirm New Password" type="password" />
            <Button onClick={() => notify('info', 'Password update', 'Use Supabase Auth reset or update flow.')}>
              Update Password
            </Button>
          </Card>

          <Card className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Active Session</p>
              <p className="text-xs text-text-secondary">You are currently signed in.</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await signOut();
                navigate('/');
              }}
            >
              Sign Out
            </Button>
          </Card>

          <Card className="border-danger/30 space-y-3">
            <h2 className="text-base font-semibold text-danger">Danger Zone</h2>
            <p className="text-xs text-text-secondary">
              This will permanently delete your account and all associated data.
            </p>
            <Button variant="danger" size="sm" onClick={() => setDeleteAccountOpen(true)}>
              Delete Account
            </Button>
          </Card>
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteSoundsOpen}
        onClose={() => setDeleteSoundsOpen(false)}
        onConfirm={() => {
          setDeleteSoundsOpen(false);
          notify('success', 'Sound data cleared');
        }}
        title="Delete All Sound Data"
        message="Are you sure you want to delete all enrolled sound profiles and samples?"
        confirmLabel="Delete All"
      />

      <ConfirmDialog
        isOpen={deleteHistoryOpen}
        onClose={() => setDeleteHistoryOpen(false)}
        onConfirm={() => {
          setDeleteHistoryOpen(false);
          notify('success', 'Detection history cleared');
        }}
        title="Delete Detection History"
        message="Are you sure you want to delete all detection events?"
        confirmLabel="Delete All"
      />

      <ConfirmDialog
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
        onConfirm={() => {
          setDeleteAccountOpen(false);
          notify('info', 'Account deletion', 'Account deletion requires backend admin confirmation.');
        }}
        title="Delete Account"
        message="This action cannot be undone. All your data will be permanently removed."
        confirmLabel="Delete Account"
      />
    </div>
  );
}


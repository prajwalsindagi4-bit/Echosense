import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Shield, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { Card, Button, Input, ConfirmDialog } from '@/components/ui';

type TabId = 'account' | 'privacy' | 'security';

const tabs: { id: TabId; label: string; icon: any }[] = [
  { id: 'account', label: 'Account', icon: User },
  { id: 'privacy', label: 'Privacy', icon: Shield },
  { id: 'security', label: 'Security', icon: Lock },
];

export default function SettingsPage() {
  const { user, signOut } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>('account');
  const email = user?.email || '';
  const metaName = (user?.user_metadata?.full_name || '').trim();
  const [fullName, setFullName] = useState(
    metaName && metaName.toLowerCase() !== 'admin'
      ? metaName
      : email.split('@')[0] || ''
  );

  // Privacy state
  const [cloudBackup, setCloudBackup] = useState(false);
  const [recordingStorage, setRecordingStorage] = useState<'local' | 'cloud'>('local');
  const [deleteSoundsOpen, setDeleteSoundsOpen] = useState(false);
  const [deleteHistoryOpen, setDeleteHistoryOpen] = useState(false);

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
          Manage your account, privacy, and security preferences.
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


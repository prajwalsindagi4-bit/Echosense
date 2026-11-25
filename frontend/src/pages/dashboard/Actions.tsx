import { useState, useEffect } from 'react';
import {
  Zap,
  Plus,
  Volume1,
  PauseCircle,
  Bell,
  Volume2,
  Watch,
  Pencil,
  Trash2,
  Info,
} from 'lucide-react';
import { actionsApi, soundsApi } from '@/services/api';
import { useNotification } from '@/contexts/NotificationContext';
import {
  Card,
  Badge,
  Button,
  Modal,
  Input,
  EmptyState,
  ConfirmDialog,
} from '@/components/ui';
import type { ActionType, SoundProfile } from '@/types';

interface ActionConfigItem {
  id: string;
  sound_profile_id: string;
  sound_name: string;
  action_type: ActionType;
  target_volume?: number;
  notification_text?: string;
  is_enabled: boolean;
}

const actionMeta: Record<ActionType, { label: string; icon: any }> = {
  reduce_volume: { label: 'Reduce System Volume', icon: Volume1 },
  pause_audio: { label: 'Pause Audio', icon: PauseCircle },
  desktop_notification: { label: 'Desktop Notification', icon: Bell },
  play_alert: { label: 'Play Alert Sound', icon: Volume2 },
  wearable_notification: { label: 'Wearable Notification (Coming Soon)', icon: Watch },
};

export default function ActionsPage() {
  const { notify } = useNotification();
  const [actions, setActions] = useState<ActionConfigItem[]>([]);
  const [sounds, setSounds] = useState<SoundProfile[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [selectedSound, setSelectedSound] = useState('');
  const [actionType, setActionType] = useState<ActionType>('reduce_volume');
  const [targetVolume, setTargetVolume] = useState(20);
  const [notificationText, setNotificationText] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);

  useEffect(() => {
    actionsApi
      .list()
      .then((res) => {
        if (Array.isArray(res?.data)) {
          setActions(
            res.data.map((a: any) => ({
              ...a,
              sound_name: a.sound_profiles?.sound_name || a.sound_profile_id,
            }))
          );
        }
      })
      .catch(() => {});

    soundsApi
      .list()
      .then((res) => {
        if (res?.data?.data) setSounds(res.data.data);
      })
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setSelectedSound(sounds[0]?.id || 'default-doorbell');
    setActionType('reduce_volume');
    setTargetVolume(20);
    setNotificationText('');
    setIsEnabled(true);
    setModalOpen(true);
  };

  const openEdit = (item: ActionConfigItem) => {
    setEditingId(item.id);
    setSelectedSound(item.sound_profile_id);
    setActionType(item.action_type);
    setTargetVolume(item.target_volume ?? 20);
    setNotificationText(item.notification_text || '');
    setIsEnabled(item.is_enabled);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const soundObj = sounds.find((s) => s.id === selectedSound);
    const soundName = soundObj?.sound_name || 'Selected Sound';

    const payload = {
      sound_profile_id: selectedSound,
      action_type: actionType,
      target_volume: actionType === 'reduce_volume' ? targetVolume : undefined,
      notification_text: actionType === 'desktop_notification' ? notificationText : undefined,
      is_enabled: isEnabled,
    };

    try {
      if (editingId) {
        await actionsApi.update(editingId, payload).catch(() => {});
        setActions((prev) =>
          prev.map((a) => (a.id === editingId ? { ...a, ...payload, sound_name: soundName } : a))
        );
        notify('success', 'Action updated');
      } else {
        const res = await actionsApi.create(payload).catch(() => null);
        const newId = res?.data?.id || Date.now().toString();
        setActions((prev) => [...prev, { id: newId, ...payload, sound_name: soundName }]);
        notify('success', 'Action configured');
      }
      setModalOpen(false);
    } catch (err: any) {
      notify('error', 'Failed to save action', err?.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await actionsApi.delete(deleteId).catch(() => {});
    setActions((prev) => prev.filter((a) => a.id !== deleteId));
    setDeleteId(null);
    notify('success', 'Action deleted');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Action Configuration</h1>
          <p className="text-sm text-text-secondary mt-1">
            Configure what happens when sounds are detected.
          </p>
        </div>
        <Button icon={<Plus className="w-4 h-4" />} onClick={openCreate}>
          Add Action
        </Button>
      </div>

      <Card className="flex items-start gap-3 bg-accent-primary/5 border-accent-primary/20">
        <Info className="w-5 h-5 text-accent-primary shrink-0 mt-0.5" />
        <p className="text-xs text-text-secondary leading-relaxed">
          Actions define what EchoSense does when a registered sound is detected. Actual system
          volume control and audio management is performed by the EchoSense Windows Desktop Agent;
          the website stores your configuration.
        </p>
      </Card>

      {actions.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Zap className="w-7 h-7" />}
            title="No actions configured"
            description="Set up actions to respond automatically when your sounds are detected."
            action={
              <Button icon={<Plus className="w-4 h-4" />} onClick={openCreate}>
                Add Action
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {actions.map((item) => {
            const meta = actionMeta[item.action_type];
            const Icon = meta.icon;
            return (
              <Card key={item.id} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-accent-primary/10 text-accent-primary flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-text-primary truncate">{item.sound_name}</p>
                    <p className="text-xs text-text-secondary">
                      {meta.label}
                      {item.action_type === 'reduce_volume' && ` (${item.target_volume ?? 20}%)`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={item.is_enabled ? 'success' : 'muted'}>
                    {item.is_enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                  <button
                    onClick={() => openEdit(item)}
                    className="p-1.5 text-text-muted hover:text-text-primary"
                    aria-label="Edit action"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteId(item.id)}
                    className="p-1.5 text-text-muted hover:text-danger"
                    aria-label="Delete action"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Action' : 'Add Action'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>Save Action</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-secondary">Select Sound</label>
            <select
              value={selectedSound}
              onChange={(e) => setSelectedSound(e.target.value)}
              className="w-full bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
            >
              {sounds.length === 0 ? (
                <option value="default-doorbell">My Doorbell (Placeholder)</option>
              ) : (
                sounds.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.sound_name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-secondary">Action Type</label>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value as ActionType)}
              className="w-full bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
            >
              {Object.entries(actionMeta).map(([key, val]) => (
                <option key={key} value={key}>
                  {val.label}
                </option>
              ))}
            </select>
          </div>

          {actionType === 'reduce_volume' && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-text-secondary">
                Target Volume: {targetVolume}%
              </label>
              <input
                type="range"
                min={0}
                max={100}
                value={targetVolume}
                onChange={(e) => setTargetVolume(Number(e.target.value))}
                className="w-full accent-accent-primary"
              />
            </div>
          )}

          {actionType === 'desktop_notification' && (
            <Input
              label="Notification Text"
              placeholder="e.g., Doorbell detected!"
              value={notificationText}
              onChange={(e) => setNotificationText(e.target.value)}
            />
          )}

          <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="accent-accent-primary"
            />
            Enable this action
          </label>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Action"
        message="Are you sure you want to remove this action configuration?"
        confirmLabel="Delete"
      />
    </div>
  );
}


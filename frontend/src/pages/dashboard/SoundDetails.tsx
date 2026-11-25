import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Mic, Zap } from 'lucide-react';
import { soundsApi, samplesApi } from '@/services/api';
import { useNotification } from '@/contexts/NotificationContext';
import {
  Card,
  Badge,
  Button,
  Input,
  EmptyState,
  ConfirmDialog,
  CardSkeleton,
} from '@/components/ui';
import type { SoundProfile, SoundSample } from '@/types';

export default function SoundDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { notify } = useNotification();

  const [sound, setSound] = useState<SoundProfile | null>(null);
  const [samples, setSamples] = useState<SoundSample[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([soundsApi.get(id), samplesApi.list(id).catch(() => ({ data: [] }))])
      .then(([soundRes, samplesRes]) => {
        const s = soundRes?.data || null;
        setSound(s);
        if (s) {
          setEditName(s.sound_name);
          setEditDesc(s.description || '');
        }
        setSamples(samplesRes?.data || []);
      })
      .catch(() => {
        setSound(null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSaveEdit = async () => {
    if (!id || !editName.trim()) return;
    try {
      const res = await soundsApi.update(id, {
        sound_name: editName.trim(),
        description: editDesc.trim(),
      });
      if (res?.data) setSound(res.data);
      setEditing(false);
      notify('success', 'Sound updated');
    } catch (err: any) {
      notify('error', 'Update failed', err?.message);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    try {
      await soundsApi.delete(id);
      notify('success', 'Sound deleted');
      navigate('/dashboard/sounds');
    } catch (err: any) {
      notify('error', 'Delete failed', err?.message);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (!sound) {
    return (
      <Card>
        <EmptyState
          icon={<Mic className="w-7 h-7" />}
          title="Sound not found"
          description="This sound profile could not be loaded or does not exist."
          action={
            <Link to="/dashboard/sounds">
              <Button variant="secondary" icon={<ArrowLeft className="w-4 h-4" />}>
                Back to Sound Library
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/dashboard/sounds">
            <Button variant="ghost" size="sm" icon={<ArrowLeft className="w-4 h-4" />}>
              Back
            </Button>
          </Link>
          <h1 className="text-2xl font-bold text-text-primary">{sound.sound_name}</h1>
          <Badge variant="info">{sound.status.replace('_', ' ')}</Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Pencil className="w-4 h-4" />}
            onClick={() => setEditing(!editing)}
          >
            Edit
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="w-4 h-4" />}
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Overview */}
      <Card className="space-y-4">
        {editing ? (
          <div className="space-y-4">
            <Input
              label="Sound Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <Input
              label="Description"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSaveEdit}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-text-muted">Category</p>
              <p className="text-sm font-medium mt-1">{sound.category}</p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Type</p>
              <div className="mt-1">
                <Badge variant={sound.sound_type === 'personalized' ? 'primary' : 'info'}>
                  {sound.sound_type}
                </Badge>
              </div>
            </div>
            <div>
              <p className="text-xs text-text-muted">Enrolled</p>
              <p className="text-sm font-medium mt-1">
                {new Date(sound.created_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">Description</p>
              <p className="text-sm text-text-secondary mt-1">
                {sound.description || 'No description'}
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Samples */}
      {sound.sound_type === 'personalized' && (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold">Recorded Samples</h2>
          {samples.length === 0 ? (
            <EmptyState
              icon={<Mic className="w-6 h-6" />}
              title="No samples recorded"
              description="Add audio samples to prepare this sound for ML enrollment."
            />
          ) : (
            <div className="space-y-2">
              {samples.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-bg-elevated border border-border"
                >
                  <div>
                    <p className="text-sm font-medium">Sample #{idx + 1}</p>
                    <p className="text-xs text-text-muted">
                      {s.duration}s • {s.sample_format}
                    </p>
                  </div>
                  <span className="text-xs text-text-muted">
                    {new Date(s.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* ML Status */}
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">Recognition Status</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-text-muted">Recognition Model</p>
            <p className="text-sm font-medium mt-1">Not assigned</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Detection Threshold</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Last Profile Update</p>
            <p className="text-sm font-medium mt-1">—</p>
          </div>
          <div>
            <p className="text-xs text-text-muted">Enrollment Status</p>
            <div className="mt-1">
              <Badge variant="info">{sound.status.replace('_', ' ')}</Badge>
            </div>
          </div>
        </div>
        <p className="text-xs text-text-muted">
          The ML processing service will update this section when available.
        </p>
      </Card>

      {/* Actions */}
      <Card className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Zap className="w-5 h-5 text-accent-primary" />
          <div>
            <p className="text-sm font-semibold">Configured Actions</p>
            <p className="text-xs text-text-secondary">
              Manage what happens when this sound is detected.
            </p>
          </div>
        </div>
        <Link to="/dashboard/actions">
          <Button variant="secondary" size="sm">
            Configure Action
          </Button>
        </Link>
      </Card>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Sound"
        message={`Are you sure you want to delete "${sound.sound_name}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}


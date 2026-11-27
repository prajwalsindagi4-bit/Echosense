import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Mic } from 'lucide-react';
import type { SoundProfile, SoundStatus } from '@/types';
import { soundsApi } from '@/services/api';
import { Card, Badge, Button, EmptyState } from '@/components/ui';

const statusVariants: Record<SoundStatus, 'muted' | 'info' | 'warning' | 'primary' | 'success' | 'danger'> = {
  draft: 'muted',
  recording_saved: 'info',
  awaiting_processing: 'warning',
  processing: 'primary',
  ready: 'success',
  processing_failed: 'danger',
};

export default function SoundLibraryPage() {
  const [search, setSearch] = useState('');
  const [personalizedSounds, setPersonalizedSounds] = useState<SoundProfile[]>([]);

  useEffect(() => {
    soundsApi
      .list({ sound_type: 'personalized' })
      .then((res) => {
        if (res?.data?.data) setPersonalizedSounds(res.data.data);
      })
      .catch(() => {});
  }, []);

  const filteredPersonalized = personalizedSounds.filter((s) => {
    if (search && !s.sound_name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Sound Library</h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your personalized custom sounds.
          </p>
        </div>
        <Link to="/dashboard/add-sound">
          <Button icon={<Plus className="w-4 h-4" />}>Add Sound</Button>
        </Link>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search custom sounds..."
          className="w-full glass-surface rounded-lg pl-9 pr-4 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-primary"
        />
      </div>

      {/* Custom Sounds */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold text-text-primary">My Custom Sounds</h2>
          <Badge variant="default">{filteredPersonalized.length}</Badge>
        </div>

        {filteredPersonalized.length === 0 ? (
          <Card>
            <EmptyState
              icon={<Mic className="w-7 h-7" />}
              title="No custom sounds yet"
              description="Record your own sounds to train EchoSense to recognize them."
              action={
                <Link to="/dashboard/add-sound">
                  <Button icon={<Plus className="w-4 h-4" />}>Enroll a Sound</Button>
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPersonalized.map((sound) => (
              <Link key={sound.id} to={`/dashboard/sounds/${sound.id}`}>
                <Card hover className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-text-primary">{sound.sound_name}</h3>
                      <p className="text-xs text-text-secondary">{sound.category}</p>
                    </div>
                    <Badge variant={statusVariants[sound.status] || 'muted'}>
                      {sound.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-text-muted pt-2 border-t border-border">
                    <span>Enrolled {new Date(sound.created_at).toLocaleDateString()}</span>
                    <span>{sound.is_enabled ? 'Enabled' : 'Disabled'}</span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

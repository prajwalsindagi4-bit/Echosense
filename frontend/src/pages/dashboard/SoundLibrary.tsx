import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Mic,
  Baby,
  Dog,
  Flame,
  Siren,
  Wine,
  DoorOpen,
  Bell,
  Car,
  CloudLightning,
  AlertTriangle,
} from 'lucide-react';
import { PREDEFINED_CATEGORIES } from '@/types';
import type { SoundProfile, SoundStatus } from '@/types';
import { soundsApi } from '@/services/api';
import { Card, Badge, Button, EmptyState } from '@/components/ui';

const categoryIcons: Record<string, any> = {
  baby_crying: Baby,
  dog_barking: Dog,
  smoke_alarm: Flame,
  siren: Siren,
  glass_breaking: Wine,
  knocking: DoorOpen,
  doorbell: Bell,
  car_horn: Car,
  thunder: CloudLightning,
  fire_alarm: AlertTriangle,
};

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
  const [typeFilter, setTypeFilter] = useState<'all' | 'predefined' | 'personalized'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [enabledPredefined, setEnabledPredefined] = useState<Record<string, boolean>>({
    smoke_alarm: true,
    fire_alarm: true,
  });
  const [personalizedSounds, setPersonalizedSounds] = useState<SoundProfile[]>([]);

  useEffect(() => {
    soundsApi
      .list({ sound_type: 'personalized' })
      .then((res) => {
        if (res?.data?.data) setPersonalizedSounds(res.data.data);
      })
      .catch(() => {});
  }, []);

  const togglePredefined = (id: string) => {
    setEnabledPredefined((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredPredefined = PREDEFINED_CATEGORIES.filter((cat) => {
    if (typeFilter === 'personalized') return false;
    if (categoryFilter !== 'all' && cat.id !== categoryFilter) return false;
    if (search && !cat.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const filteredPersonalized = personalizedSounds.filter((s) => {
    if (typeFilter === 'predefined') return false;
    if (categoryFilter !== 'all' && s.category.toLowerCase() !== categoryFilter.toLowerCase()) {
      return false;
    }
    if (search && !s.sound_name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Sound Library</h1>
          <p className="text-sm text-text-secondary mt-1">
            Manage your predefined and personalized sounds.
          </p>
        </div>
        <Link to="/dashboard/add-sound">
          <Button icon={<Plus className="w-4 h-4" />}>Add Sound</Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sounds..."
            className="w-full bg-bg-card border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-primary"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as any)}
          className="bg-bg-card border border-border text-text-primary rounded-lg px-3 py-2 text-sm"
        >
          <option value="all">All Types</option>
          <option value="predefined">Predefined</option>
          <option value="personalized">Personalized</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-bg-card border border-border text-text-primary rounded-lg px-3 py-2 text-sm"
        >
          <option value="all">All Categories</option>
          {PREDEFINED_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Predefined Sounds */}
      {typeFilter !== 'personalized' && (
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-text-primary">Predefined Categories</h2>
            <Badge variant="default">{filteredPredefined.length}</Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPredefined.map((cat) => {
              const Icon = categoryIcons[cat.id] || AlertTriangle;
              const isEnabled = !!enabledPredefined[cat.id];
              return (
                <Card key={cat.id} hover className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-accent-primary/10 text-accent-primary flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-text-primary truncate">{cat.name}</p>
                      <div className="mt-1">
                        <Badge variant={cat.available ? 'success' : 'muted'}>
                          {cat.available ? 'Available' : 'Coming Soon'}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!cat.available}
                    onClick={() => togglePredefined(cat.id)}
                    aria-label={`Toggle ${cat.name}`}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      !cat.available
                        ? 'bg-bg-elevated opacity-40 cursor-not-allowed'
                        : isEnabled
                        ? 'bg-accent-primary cursor-pointer'
                        : 'bg-bg-elevated cursor-pointer'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        isEnabled && cat.available ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Personalized Sounds */}
      {typeFilter !== 'predefined' && (
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-text-primary">My Sounds</h2>
            <Badge variant="default">{filteredPersonalized.length}</Badge>
          </div>

          {filteredPersonalized.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Mic className="w-7 h-7" />}
                title="No personalized sounds"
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
      )}
    </div>
  );
}

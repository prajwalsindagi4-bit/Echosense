import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid3X3,
  Mic,
  Square,
  Upload,
  Trash2,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { PREDEFINED_CATEGORIES } from '@/types';
import { soundsApi, samplesApi } from '@/services/api';
import { localAgent } from '@/services/localAgent';
import { useNotification } from '@/contexts/NotificationContext';
import { Button, Input, Card, Badge } from '@/components/ui';

interface RecordedSample {
  id: string;
  blob: Blob;
  url: string;
  duration: number;
  name: string;
}

const steps = [
  { num: 1, label: 'Choose Type' },
  { num: 2, label: 'Sound Info' },
  { num: 3, label: 'Record' },
  { num: 4, label: 'Review' },
  { num: 5, label: 'Save' },
];

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AddSoundPage() {
  const navigate = useNavigate();
  const { notify } = useNotification();

  const [step, setStep] = useState(1);
  const [soundType, setSoundType] = useState<'predefined' | 'personalized'>('personalized');
  const [selectedPredefined, setSelectedPredefined] = useState('');

  const [soundName, setSoundName] = useState('');
  const [category, setCategory] = useState('Doorbell');
  const [description, setDescription] = useState('');

  // Recording state
  const [micPermission, setMicPermission] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [samples, setSamples] = useState<RecordedSample[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  // Save state
  const [saving, setSaving] = useState(false);
  const [savedSoundId, setSavedSoundId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      samples.forEach((s) => URL.revokeObjectURL(s.url));
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setMicPermission('granted');
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      setRecordingTime(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setSamples((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            blob,
            url,
            duration: recordingTime || 1,
            name: `Sample ${prev.length + 1}`,
          },
        ]);
        stream.getTracks().forEach((t) => t.stop());
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch {
      setMicPermission('denied');
      notify('error', 'Microphone access denied', 'Please allow microphone access or upload an audio file.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setSamples((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        blob: file,
        url,
        duration: 3,
        name: file.name,
      },
    ]);
    e.target.value = '';
  };

  const removeSample = (id: string) => {
    setSamples((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((s) => s.id !== id);
    });
  };

  const handleSaveEnrollment = async () => {
    setStep(5);
    setSaving(true);
    setSaveError('');

    try {
      const exactName = soundName.trim();

      if (soundType === 'personalized') {
        if (samples.length !== 5) {
          throw new Error('Please record exactly 5 audio samples before saving.');
        }
        // 1. Enroll on local desktop agent first (5 samples x 4 = 20 training inputs + SVM retrain)
        await localAgent.enrollSound(
          exactName,
          samples.map((s) => s.blob)
        );
      }

      // 2. Store metadata in Supabase under the exact user-entered name
      const payload =
        soundType === 'predefined'
          ? {
              sound_name:
                PREDEFINED_CATEGORIES.find((c) => c.id === selectedPredefined)?.name ||
                selectedPredefined,
              sound_type: 'predefined',
              category: selectedPredefined,
            }
          : {
              sound_name: exactName,
              sound_type: 'personalized',
              category,
              description: description.trim(),
            };

      const created = await soundsApi.create(payload);
      const soundId = created?.data?.id;
      setSavedSoundId(soundId || null);

      if (soundType === 'personalized' && soundId) {
        for (const sample of samples) {
          await samplesApi.upload(soundId, sample.blob, { duration: sample.duration }).catch(() => {});
        }
      }

      notify('success', 'Sound enrolled', `"${exactName || payload.sound_name}" is trained and ready for monitoring.`);
    } catch (err: any) {
      setSaveError(err?.message || 'Failed to enroll sound with the local Desktop Agent.');
      notify('error', 'Save failed', err?.message);
    } finally {
      setSaving(false);
    }
  };

  const resetWizard = () => {
    setStep(1);
    setSoundName('');
    setDescription('');
    setSamples([]);
    setSavedSoundId(null);
    setSaveError('');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Add New Sound</h1>
        <p className="text-sm text-text-secondary mt-1">
          Enroll a personalized sound or enable a predefined category.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center justify-between">
        {steps.map((s, idx) => {
          const completed = step > s.num;
          const active = step === s.num;
          return (
            <div key={s.num} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border transition-colors ${
                    completed
                      ? 'bg-success/20 border-success text-success'
                      : active
                      ? 'bg-accent-primary border-accent-primary text-white'
                      : 'bg-bg-card border-border text-text-muted'
                  }`}
                >
                  {completed ? <CheckCircle className="w-4 h-4" /> : s.num}
                </div>
                <span className="text-[11px] text-text-secondary mt-1.5 hidden sm:block">
                  {s.label}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 ${
                    step > s.num ? 'bg-success/50' : 'bg-border'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Step 1: Choose Type */}
      {step === 1 && (
        <Card className="space-y-6">
          <h2 className="text-lg font-semibold">Choose sound type</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSoundType('predefined')}
              className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                soundType === 'predefined'
                  ? 'border-accent-primary bg-accent-primary/10'
                  : 'border-border bg-bg-elevated hover:border-border-hover'
              }`}
            >
              <Grid3X3 className="w-6 h-6 text-accent-secondary mb-3" />
              <p className="font-semibold text-text-primary">Predefined Sound</p>
              <p className="text-xs text-text-secondary mt-1">
                Select from supported environmental sound categories.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSoundType('personalized')}
              className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                soundType === 'personalized'
                  ? 'border-accent-primary bg-accent-primary/10'
                  : 'border-border bg-bg-elevated hover:border-border-hover'
              }`}
            >
              <Mic className="w-6 h-6 text-accent-primary mb-3" />
              <p className="font-semibold text-text-primary">Personalized Sound</p>
              <p className="text-xs text-text-secondary mt-1">
                Record or upload samples of your own specific sound.
              </p>
            </button>
          </div>

          <div className="flex justify-end">
            <Button onClick={() => setStep(2)} icon={<ArrowRight className="w-4 h-4" />}>
              Next
            </Button>
          </div>
        </Card>
      )}

      {/* Step 2: Predefined */}
      {step === 2 && soundType === 'predefined' && (
        <Card className="space-y-6">
          <h2 className="text-lg font-semibold">Select predefined category</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PREDEFINED_CATEGORIES.filter((c) => c.available).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedPredefined(cat.id)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  selectedPredefined === cat.id
                    ? 'border-accent-primary bg-accent-primary/10'
                    : 'border-border bg-bg-elevated hover:border-border-hover'
                }`}
              >
                <p className="font-medium text-text-primary">{cat.name}</p>
              </button>
            ))}
          </div>
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(1)} icon={<ArrowLeft className="w-4 h-4" />}>
              Back
            </Button>
            <Button
              disabled={!selectedPredefined}
              onClick={handleSaveEnrollment}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Save Category
            </Button>
          </div>
        </Card>
      )}

      {/* Step 2: Personalized Info */}
      {step === 2 && soundType === 'personalized' && (
        <Card className="space-y-5">
          <h2 className="text-lg font-semibold">Sound information</h2>
          <Input
            label="Sound Name"
            placeholder="e.g., My Doorbell"
            value={soundName}
            onChange={(e) => setSoundName(e.target.value)}
            required
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-secondary">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-bg-card border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary"
            >
              <option value="Doorbell">Doorbell</option>
              <option value="Alarm">Alarm</option>
              <option value="Timer">Timer</option>
              <option value="Appliance">Appliance</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-text-secondary">
              Description (optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="The doorbell installed at my main entrance."
              className="w-full bg-bg-card border border-border rounded-lg px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-primary"
            />
          </div>
          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={() => setStep(1)} icon={<ArrowLeft className="w-4 h-4" />}>
              Back
            </Button>
            <Button
              disabled={!soundName.trim()}
              onClick={() => setStep(3)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Next
            </Button>
          </div>
        </Card>
      )}

      {/* Step 3: Recording */}
      {step === 3 && (
        <Card className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">Record 5 sound samples</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Record exactly 5 samples ({samples.length}/5). Each sample is used 4 times (20 training inputs) to train your custom SVM classifier locally.
              </p>
            </div>
            <Badge variant={micPermission === 'denied' ? 'danger' : 'info'}>
              {samples.length} / 5 Samples
            </Badge>
          </div>

          <div className="flex flex-col items-center justify-center py-8 bg-bg-elevated rounded-xl border border-border space-y-4">
            <button
              type="button"
              disabled={!isRecording && samples.length >= 5}
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-20 h-20 rounded-full flex items-center justify-center text-white shadow-lg transition-transform ${
                !isRecording && samples.length >= 5
                  ? 'bg-bg-card opacity-40 cursor-not-allowed'
                  : isRecording
                  ? 'bg-danger animate-pulse scale-105 cursor-pointer'
                  : 'bg-danger/90 hover:bg-danger cursor-pointer'
              }`}
              aria-label={isRecording ? 'Stop recording' : 'Start recording'}
            >
              {isRecording ? <Square className="w-7 h-7" /> : <Mic className="w-8 h-8" />}
            </button>

            <p className="font-mono text-lg text-text-primary">{formatDuration(recordingTime)}</p>

            {isRecording && (
              <div className="flex items-center gap-1 h-8">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-1.5 bg-accent-primary rounded-full animate-pulse"
                    style={{
                      height: `${30 + ((i * 17) % 70)}%`,
                      animationDelay: `${i * 80}ms`,
                    }}
                  />
                ))}
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs text-accent-secondary hover:underline cursor-pointer pt-2">
              <Upload className="w-3.5 h-3.5" />
              <span>Or upload an audio file</span>
              <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {samples.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-text-secondary">
                Recorded Samples ({samples.length})
              </p>
              {samples.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg bg-bg-elevated border border-border"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{s.name}</p>
                    <p className="text-xs text-text-muted">
                      {formatDuration(s.duration)} • {formatSize(s.blob.size)}
                    </p>
                  </div>
                  <audio controls src={s.url} className="h-8 max-w-[180px]" />
                  <button
                    type="button"
                    onClick={() => removeSample(s.id)}
                    className="p-1.5 text-text-muted hover:text-danger"
                    aria-label="Remove sample"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(2)} icon={<ArrowLeft className="w-4 h-4" />}>
              Back
            </Button>
            <Button
              disabled={samples.length !== 5}
              onClick={() => setStep(4)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Review Samples ({samples.length}/5)
            </Button>
          </div>
        </Card>
      )}

      {/* Step 4: Review */}
      {step === 4 && (
        <Card className="space-y-6">
          <h2 className="text-lg font-semibold">Review enrollment</h2>
          <div className="p-4 rounded-xl bg-bg-elevated border border-border space-y-1">
            <p className="text-sm font-semibold">{soundName}</p>
            <p className="text-xs text-text-secondary">
              Category: {category} • {samples.length} sample(s)
            </p>
          </div>

          <div className="space-y-2">
            {samples.map((s, idx) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-bg-elevated border border-border"
              >
                <span className="text-sm">
                  Sample #{idx + 1} ({formatDuration(s.duration)} • {formatSize(s.blob.size)})
                </span>
                <audio controls src={s.url} className="h-8 max-w-[200px]" />
              </div>
            ))}
          </div>

          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(3)} icon={<ArrowLeft className="w-4 h-4" />}>
              Back
            </Button>
            <Button onClick={handleSaveEnrollment}>Save Enrollment</Button>
          </div>
        </Card>
      )}

      {/* Step 5: Save */}
      {step === 5 && (
        <Card className="text-center py-10 space-y-4">
          {saving ? (
            <>
              <div className="w-10 h-10 border-2 border-accent-primary border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-text-secondary">Saving sound enrollment...</p>
            </>
          ) : saveError ? (
            <>
              <p className="text-sm text-danger">{saveError}</p>
              <div className="flex justify-center gap-3 pt-2">
                <Button variant="secondary" onClick={() => setStep(4)}>
                  Back
                </Button>
                <Button onClick={handleSaveEnrollment}>Retry</Button>
              </div>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto">
                <CheckCircle className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold">Sound enrolled successfully!</h2>
              <div className="flex justify-center">
                <Badge variant="info">Recording Saved</Badge>
              </div>
              <p className="text-xs text-text-secondary max-w-md mx-auto">
                Your sound will be processed when the ML service is available.
              </p>
              <div className="flex justify-center gap-3 pt-4">
                {savedSoundId && (
                  <Button onClick={() => navigate(`/dashboard/sounds/${savedSoundId}`)}>
                    View Sound
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={resetWizard}
                  icon={<RotateCcw className="w-4 h-4" />}
                >
                  Add Another
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}


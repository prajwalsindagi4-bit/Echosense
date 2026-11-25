import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AudioWaveform, User, Mail, Lock, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { Button, Input } from '@/components/ui';

function getPasswordStrength(pw: string) {
  if (!pw) return { score: 0, label: '', color: 'bg-bg-elevated' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /\d/.test(pw)) score++;
  if (pw.length >= 12 && /[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-danger' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-warning' };
  return { score: 3, label: 'Strong', color: 'bg-success' };
}

export default function RegisterPage() {
  const { user, loading: authLoading, signUp } = useAuth();
  const { notify } = useNotification();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, authLoading, navigate]);

  const strength = getPasswordStrength(password);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Full name is required.';
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    }
    if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const { error } = await signUp(email.trim(), password, fullName.trim());
      if (error) {
        setErrors({ form: error.message || 'Registration failed.' });
        notify('error', 'Registration failed', error.message);
      } else {
        setRegistered(true);
        notify('success', 'Account created', 'Check your email to verify your account.');
      }
    } catch (err: any) {
      setErrors({ form: err?.message || 'Unable to register.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-primary flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[320px] bg-accent-secondary/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="relative w-full max-w-md bg-bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-2xl">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-accent-primary/15 border border-accent-primary/30 flex items-center justify-center text-accent-primary">
            <AudioWaveform className="w-5 h-5" />
          </div>
          <span className="font-bold text-xl text-text-primary">EchoSense</span>
        </Link>

        {registered ? (
          <div className="text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-success/10 border border-success/20 flex items-center justify-center text-success mx-auto">
              <CheckCircle className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-text-primary">Check your email</h1>
            <p className="text-sm text-text-secondary">
              We&apos;ve sent a verification link to <span className="text-text-primary font-medium">{email}</span>.
              Please verify your email before signing in.
            </p>
            <Link to="/login" className="block pt-2">
              <Button className="w-full">Go to Sign In</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-text-primary">Create your account</h1>
              <p className="text-sm text-text-secondary mt-1">
                Start recognizing the sounds that matter
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Full Name"
                type="text"
                placeholder="Jane Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                icon={<User className="w-4 h-4" />}
                error={errors.fullName}
                required
              />

              <Input
                label="Email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                icon={<Mail className="w-4 h-4" />}
                error={errors.email}
                required
              />

              <div>
                <Input
                  label="Password"
                  type="password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  icon={<Lock className="w-4 h-4" />}
                  error={errors.password}
                  required
                />
                {password && (
                  <div className="mt-2 space-y-1">
                    <div className="flex gap-1.5 h-1.5">
                      {[1, 2, 3].map((level) => (
                        <div
                          key={level}
                          className={`flex-1 rounded-full transition-colors ${
                            strength.score >= level ? strength.color : 'bg-bg-elevated'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-text-muted">Strength: {strength.label}</p>
                  </div>
                )}
              </div>

              <Input
                label="Confirm Password"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                icon={<Lock className="w-4 h-4" />}
                error={errors.confirmPassword}
                required
              />

              {errors.form && (
                <div className="p-3 rounded-lg bg-danger/10 border border-danger/20 text-xs text-danger">
                  {errors.form}
                </div>
              )}

              <Button type="submit" className="w-full" size="lg" loading={submitting}>
                Create Account
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-text-secondary">
              Already have an account?{' '}
              <Link to="/login" className="text-accent-primary hover:text-accent-primary-hover font-medium">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}


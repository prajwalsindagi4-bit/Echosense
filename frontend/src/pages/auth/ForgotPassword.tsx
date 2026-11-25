import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioWaveform, CheckCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await resetPassword(email.trim());
      if (resetError) {
        setError(resetError.message || 'Failed to send reset link.');
      } else {
        setSent(true);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#140A05] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(81, 0, 0, 0.35) 0%, rgba(20, 10, 5, 0.98) 68%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md bg-white rounded-[28px] shadow-[0_28px_80px_rgba(0,0,0,0.65)] overflow-hidden">
        <div className="bg-gradient-to-r from-[#B5283F] via-[#8F1D32] to-[#510000] px-8 py-6 text-white flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2">
            <AudioWaveform className="w-5 h-5 text-[#E3CBBF]" />
            <span className="font-semibold text-sm tracking-[0.2em] uppercase">EchoSense</span>
          </Link>
          <span className="text-xs text-[#E3CBBF]/85 uppercase tracking-widest">Recovery</span>
        </div>

        <div className="p-8">
          {sent ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-extrabold text-[#211306]">Check your email</h1>
              <p className="text-sm text-[#6B5B53]">
                We&apos;ve sent a password reset link to{' '}
                <span className="text-[#211306] font-semibold">{email}</span>.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-lg bg-[#9B2E41] hover:bg-[#510000] text-white text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-6">
                <h1 className="text-2xl font-extrabold text-[#211306]">Reset Password</h1>
                <p className="text-xs text-[#6B5B53] mt-1">
                  Enter your email and we&apos;ll send you a reset link
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="email"
                  placeholder="Enter E-mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-lg bg-[#EFECE9] text-sm text-[#211306] placeholder:text-[#8E7F77] focus:outline-none focus:ring-2 focus:ring-[#9B2E41]/40"
                />

                {error && (
                  <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 text-center">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-lg bg-[#9B2E41] hover:bg-[#510000] text-white text-xs font-semibold uppercase tracking-[0.12em] transition-colors shadow-md cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B5B53] hover:text-[#9B2E41] transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

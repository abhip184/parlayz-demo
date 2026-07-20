'use client';

import { useState } from 'react';
import { Logo } from '@/components/layout/Logo';
import { C } from '@/lib/constants';
import { getSupabaseClient } from '@/lib/db/client';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" fill="none">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

export function LoginPage({ navigate }) {
  const [form, setForm]     = useState({ email: '', password: '' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.email || !form.password) { setError('Email and password are required.'); return; }
    setError('');
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email:    form.email.trim(),
        password: form.password,
      });
      if (authErr) throw authErr;
      // App's onAuthStateChange will navigate to 'categories'
    } catch (err) {
      setError(err.message ?? 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError('');
    const supabase = getSupabaseClient();
    const { error: authErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/api/auth/callback`,
      },
    });
    if (authErr) setError(authErr.message);
  }

  const inputCls = (hasErr) =>
    `w-full px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border ${hasErr ? 'border-p-red' : 'border-p-border'} transition-colors focus:border-p-purple`;

  return (
    <div className="min-h-screen bg-p-bg flex items-center justify-center p-5 relative overflow-hidden">
      <div
        className="absolute w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${C.purple}12 0%, transparent 70%)`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
      />

      <div className="bg-p-card rounded-2xl p-9 w-full max-w-[420px] border border-p-border relative z-[1] animate-fade-up">
        <div className="flex justify-center mb-5">
          <Logo size={30} textSize={20} />
        </div>

        <h2 className="text-p-white text-center m-0 mb-1.5 font-heading text-[22px] font-bold">Welcome back</h2>
        <p className="text-p-gray text-center text-[13px] m-0 mb-6 font-sans">Log in to your account</p>

        {/* Google OAuth */}
        <button
          onClick={handleGoogleLogin}
          className="w-full flex items-center justify-center gap-2.5 py-[11px] px-4 rounded-lg border border-p-border bg-p-input text-p-gray-light font-sans text-sm font-semibold cursor-pointer transition-colors mb-4"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-p-border" />
          <span className="text-p-gray text-[11px] font-sans">or</span>
          <div className="flex-1 h-px bg-p-border" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              className={inputCls(false)}
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
              autoComplete="email"
            />
          </div>
          <div>
            <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Password</label>
            <input
              type="password"
              placeholder="Your password"
              className={inputCls(false)}
              value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <p className="text-p-red text-[12px] font-sans m-0">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center font-sans font-semibold text-[15px] py-[13px] rounded-[10px] border-none cursor-pointer transition-all text-p-white bg-p-purple w-full mt-1 disabled:opacity-60"
            style={{ boxShadow: `0 0 24px ${C.purple}44` }}
          >
            {loading ? 'Logging in…' : 'Log In'}
          </button>

          <button
            type="button"
            onClick={() => navigate('landing')}
            className="flex items-center justify-center font-sans font-semibold text-sm py-[13px] rounded-[10px] cursor-pointer transition-all text-p-gray-light bg-transparent border border-p-border w-full"
          >
            Back
          </button>
        </form>

        <p className="text-center text-[13px] text-p-gray mt-4 font-sans">
          Don't have an account?{' '}
          <span onClick={() => navigate('signup')} className="text-p-purple-light cursor-pointer">Sign up</span>
        </p>
      </div>
    </div>
  );
}

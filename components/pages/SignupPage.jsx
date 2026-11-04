'use client';

import { useState, useRef } from 'react';
import { Logo } from '@/components/layout/Logo';
import { C, MIN_AGE } from '@/lib/constants';
import { getSupabaseClient } from '@/lib/db/client';

const USERNAME_RE = /^[a-zA-Z0-9_]+$/;

const POLICY_COPY = {
  terms: {
    title: 'Terms & Conditions',
    body: `Placeholder Terms & Conditions for the Parleyz MVP.

By creating an account you agree to participate in good faith, respect other
conversation partners, and follow the community guidelines. The final legal text will
replace this placeholder before public launch.`,
  },
  privacy: {
    title: 'Privacy Policy',
    body: `Placeholder Privacy Policy for the Parleyz MVP.

We store your username, email, age, and language to run matchmaking and your
profile. We do not sell your data. The final legal text will replace this
placeholder before public launch.`,
  },
};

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

export function SignupPage({ navigate }) {
  const [form, setForm] = useState({ username: '', email: '', password: '', age: '', language: 'English', terms: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading]   = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [usernameStatus, setUsernameStatus] = useState('idle'); // idle | checking | available | taken
  const [policyModal, setPolicyModal] = useState(null); // 'terms' | 'privacy' | null
  const usernameCheckSeq = useRef(0);

  // Pre-submit availability check. Runs on blur; also re-run right before
  // submit in case the user never blurred the field after their last edit.
  async function checkUsernameAvailability(username) {
    if (username.length < 3 || !USERNAME_RE.test(username)) {
      setUsernameStatus('idle');
      return 'idle';
    }
    const seq = ++usernameCheckSeq.current;
    setUsernameStatus('checking');
    try {
      const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(username)}`);
      const data = await res.json();
      if (seq !== usernameCheckSeq.current) return usernameStatus; // stale response, ignore
      const status = data.taken ? 'taken' : 'available';
      setUsernameStatus(status);
      return status;
    } catch (_) {
      if (seq !== usernameCheckSeq.current) return usernameStatus;
      setUsernameStatus('idle');
      return 'idle';
    }
  }

  const validate = (usernameStatusOverride = usernameStatus) => {
    const e = {};
    if (!form.username) e.username = 'Username is required';
    else if (form.username.length < 3) e.username = 'Username must be at least 3 characters';
    else if (!USERNAME_RE.test(form.username)) e.username = 'Username can only contain letters, numbers, and underscores';
    else if (usernameStatusOverride === 'taken') e.username = 'Username already taken';

    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email address';

    if (!form.password || form.password.length < 8) e.password = 'Password must be at least 8 characters';

    if (!form.age) e.age = 'Age is required';
    else if (Number(form.age) < MIN_AGE) e.age = `You must be at least ${MIN_AGE} to join Parleyz`;

    if (!form.terms) e.terms = 'You must accept the Terms & Conditions';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const freshUsernameStatus = await checkUsernameAvailability(form.username.trim());
    if (!validate(freshUsernameStatus)) return;
    setGlobalError('');
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      const { error: authErr } = await supabase.auth.signUp({
        email:    form.email.trim(),
        password: form.password,
        options: {
          data: {
            username:       form.username.trim(),
            language:       form.language,
            age:            parseInt(form.age),
            terms_accepted: form.terms,
          },
          emailRedirectTo: `${window.location.origin}/api/auth/callback`,
        },
      });
      if (authErr) throw authErr;
      setEmailSent(true);
    } catch (err) {
      const msg = (err.message || '').toLowerCase();
      if (msg.includes('already registered') || msg.includes('already exists')) {
        setGlobalError('Email already registered');
      } else if (msg.includes('database error saving new user')) {
        // Supabase surfaces trigger-level failures (e.g. a username unique-violation
        // that slipped past our pre-submit check) as this generic message.
        setErrors(prev => ({ ...prev, username: 'Username already taken' }));
      } else {
        setGlobalError(err.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignup() {
    setGlobalError('');
    const supabase = getSupabaseClient();
    const { error: authErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    });
    if (authErr) setGlobalError(authErr.message);
  }

  const inputCls = (field) =>
    `w-full px-3 py-2.5 bg-p-input rounded-lg text-p-white text-sm font-sans outline-none border ${errors[field] ? 'border-p-red' : 'border-p-border'} transition-colors focus:border-p-purple`;

  if (emailSent) {
    return (
      <div className="min-h-screen bg-p-bg flex items-center justify-center p-5 relative overflow-hidden">
        <div
          className="absolute w-[500px] h-[500px] rounded-full pointer-events-none"
          style={{ background: `radial-gradient(circle, ${C.purple}12 0%, transparent 70%)`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
        />
        <div className="bg-p-card rounded-2xl p-9 w-full max-w-[420px] border border-p-border relative z-[1] animate-fade-up text-center">
          <div className="flex items-center justify-center w-14 h-14 rounded-full mx-auto mb-4 border border-p-purple"
            style={{ background: `${C.purple}22` }}>
            <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke={C.purpleLight} strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
            </svg>
          </div>
          <h2 className="text-p-white font-heading text-[22px] font-bold mb-2">Check your inbox</h2>
          <p className="text-p-gray text-sm font-sans mb-1">
            We sent a verification link to
          </p>
          <p className="text-p-white text-sm font-semibold font-sans mb-6">{form.email}</p>
          <p className="text-p-gray text-[12px] font-sans mb-6">
            Click the link in the email to activate your account. Check your spam folder if you don't see it.
          </p>
          <button
            onClick={() => navigate('login')}
            className="w-full flex items-center justify-center font-sans font-semibold text-[15px] py-[13px] rounded-[10px] border-none cursor-pointer transition-all text-p-white bg-p-purple"
            style={{ boxShadow: `0 0 24px ${C.purple}44` }}
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-p-bg flex items-center justify-center p-5 relative overflow-hidden">
      <div
        className="absolute w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${C.purple}12 0%, transparent 70%)`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
      />

      <div className="bg-p-card rounded-2xl p-9 w-full max-w-[440px] border border-p-border relative z-[1] animate-fade-up">
        <div className="flex justify-center mb-5">
          <Logo size={30} textSize={20} />
        </div>

        <h2 className="text-p-white text-center m-0 mb-1.5 font-heading text-[22px] font-bold">Create Your Account</h2>
        <p className="text-p-gray text-center text-[13px] m-0 mb-5 font-sans">prove your point</p>

        {/* Google OAuth */}
        <button
          onClick={handleGoogleSignup}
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
            <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Username</label>
            <input
              type="text"
              placeholder="Enter username"
              className={inputCls('username')}
              value={form.username}
              onChange={e => {
                setForm({ ...form, username: e.target.value });
                setUsernameStatus('idle');
              }}
              onBlur={e => checkUsernameAvailability(e.target.value.trim())}
            />
            {errors.username && <p className="text-p-red text-[11px] mt-1 mb-0 font-sans">{errors.username}</p>}
            {!errors.username && usernameStatus === 'checking' && (
              <p className="text-p-gray text-[11px] mt-1 mb-0 font-sans">Checking availability…</p>
            )}
            {!errors.username && usernameStatus === 'available' && (
              <p className="text-p-green text-[11px] mt-1 mb-0 font-sans">Username available</p>
            )}
          </div>

          {[
            { label: 'Email',    field: 'email',    placeholder: 'you@example.com', type: 'email' },
            { label: 'Password', field: 'password', placeholder: 'Create password', type: 'password' },
          ].map(({ label, field, placeholder, type }) => (
            <div key={field}>
              <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">{label}</label>
              <input
                type={type}
                placeholder={placeholder}
                className={inputCls(field)}
                value={form[field]}
                onChange={e => setForm({ ...form, [field]: e.target.value })}
              />
              {errors[field] && <p className="text-p-red text-[11px] mt-1 mb-0 font-sans">{errors[field]}</p>}
            </div>
          ))}

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Age</label>
              <input
                type="number" placeholder="25" min={MIN_AGE}
                className={inputCls('age')}
                value={form.age}
                onChange={e => setForm({ ...form, age: e.target.value })}
              />
              {errors.age && <p className="text-p-red text-[11px] mt-1 mb-0 font-sans">{errors.age}</p>}
            </div>
            <div className="flex-1">
              <label className="block text-p-gray-light text-[12px] font-semibold mb-1.5 font-sans">Language</label>
              <select
                className={`${inputCls('language')} appearance-none`}
                value={form.language}
                onChange={e => setForm({ ...form, language: e.target.value })}
              >
                {['English', 'German', 'French', 'Spanish', 'Portuguese', 'Arabic', 'Hindi', 'Mandarin'].map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <input
              type="checkbox" id="terms" checked={form.terms}
              onChange={e => setForm({ ...form, terms: e.target.checked })}
              className="mt-0.5 w-4 h-4 cursor-pointer"
              style={{ accentColor: C.purple }}
            />
            <label htmlFor="terms" className="text-[13px] text-p-gray-light font-sans cursor-pointer">
              I agree to the{' '}
              <span
                onClick={e => { e.preventDefault(); setPolicyModal('terms'); }}
                className="text-p-purple-light cursor-pointer"
              >
                Terms
              </span>
              {' '}&amp;{' '}
              <span
                onClick={e => { e.preventDefault(); setPolicyModal('privacy'); }}
                className="text-p-purple-light cursor-pointer"
              >
                Privacy Policy
              </span>
            </label>
          </div>
          {errors.terms && <p className="text-p-red text-[11px] -mt-2 mb-0 font-sans">{errors.terms}</p>}

          {globalError && <p className="text-p-red text-[12px] font-sans m-0">{globalError}</p>}

          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center font-sans font-semibold text-[15px] py-[13px] rounded-[10px] border-none cursor-pointer transition-all text-p-white bg-p-purple w-full mt-1 disabled:opacity-60"
            style={{ boxShadow: `0 0 24px ${C.purple}44` }}
          >
            {loading ? 'Creating account…' : 'Create Account'}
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
          Already have an account?{' '}
          <span onClick={() => navigate('login')} className="text-p-purple-light cursor-pointer">Log in</span>
        </p>
      </div>

      {policyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/60"
          onClick={() => setPolicyModal(null)}
        >
          <div
            className="bg-p-card rounded-2xl p-7 w-full max-w-[440px] border border-p-border animate-fade-up"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-p-white font-heading text-[18px] font-bold m-0 mb-3">
              {POLICY_COPY[policyModal].title}
            </h3>
            <p className="text-p-gray-light text-[13px] font-sans whitespace-pre-line mb-6" style={{ lineHeight: 1.6 }}>
              {POLICY_COPY[policyModal].body}
            </p>
            <button
              onClick={() => setPolicyModal(null)}
              className="w-full flex items-center justify-center font-sans font-semibold text-sm py-[11px] rounded-[10px] border-none cursor-pointer text-p-white bg-p-purple"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { Logo } from '@/components/layout/Logo';
import { C } from '@/lib/constants';

export function LandingPage({ navigate }) {
  return (
    <div className="min-h-screen bg-p-bg flex items-center justify-center relative overflow-hidden">
      {/* Glow blob */}
      <div
        className="absolute w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${C.purple}18 0%, transparent 70%)`, top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}
      />

      <div className="flex flex-col items-center gap-7 z-[1] p-10">
        <div className="animate-fade-up">
          <Logo size={52} textSize={38} />
        </div>

        <p className="text-p-gray-light text-base text-center m-0 font-sans animate-fade-up opacity-0"
          style={{ animationDelay: '0.1s' }}>
          Elevate Perspectives
        </p>

        <div className="flex flex-col gap-3 w-[320px] animate-fade-up opacity-0"
          style={{ animationDelay: '0.2s' }}>
          <button
            onClick={() => navigate('signup')}
            className="flex items-center justify-center font-sans font-semibold text-[15px] py-[14px] px-5 rounded-[10px] border-none cursor-pointer transition-all text-p-white bg-p-purple"
            style={{ boxShadow: `0 0 32px ${C.purple}55` }}
          >
            Sign Up / Create Account
          </button>
          <button
            onClick={() => navigate('login')}
            className="flex items-center justify-center font-sans font-semibold text-[15px] py-[14px] px-5 rounded-[10px] cursor-pointer transition-all text-p-white bg-transparent"
            style={{ border: `1.5px solid ${C.purpleBorder}` }}
          >
            Log In
          </button>
        </div>

        <p className="text-p-gray text-[13px] text-center m-0 font-sans animate-fade-up opacity-0"
          style={{ animationDelay: '0.3s' }}>
          Already have an account? Use Log In to jump right back in.
        </p>
      </div>
    </div>
  );
}

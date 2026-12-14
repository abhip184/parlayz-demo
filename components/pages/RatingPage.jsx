'use client';

import { useState } from 'react';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { TopNav } from '@/components/layout/TopNav';
import { Sidebar } from '@/components/layout/Sidebar';
import { ThumbsRating } from '@/components/ui/ThumbsRating';
import { C } from '@/lib/constants';

export function RatingPage({ navigate, opponentName, matchContext, category }) {
  const [insightfulness, setInsightfulness] = useState(null);
  const [respect, setRespect]     = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const isMobile = useIsMobile();
  const displayOpponent = opponentName || 'Your opponent';
  const pointsGiven = (insightfulness ? 10 : 0) + (respect ? 10 : 0);

  async function handleSubmit() {
    if (insightfulness === null || respect === null) {
      setError('Please rate both categories before submitting.');
      return;
    }
    if (!matchContext?.matchId || !matchContext?.opponentId) {
      setError('Session not found.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/ratings', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          matchId:        matchContext.matchId,
          ratedId:        matchContext.opponentId,
          insightfulness,
          respectfulness: respect,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || 'Rating could not be saved. Please try again.');
        setLoading(false);
        return;
      }
    } catch (_) {
      setError('Rating could not be saved. Please try again.');
      setLoading(false);
      return;
    }

    setLoading(false);
    setSubmitted(true);
  }

  return (
    <div
      className="min-h-screen bg-p-bg"
      style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0 }}
    >
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="live" />

      <div className={`flex justify-center ${isMobile ? 'p-5 px-4' : 'p-10 px-8'}`}>
        <div className="bg-p-card border border-p-border rounded-2xl w-full max-w-[440px] p-9 animate-fade-up">
          {/* Status header */}
          <div className="flex flex-col items-center mb-6">
            <div
              className="flex items-center justify-center w-[52px] h-[52px] rounded-full mb-3.5 border-2 border-p-purple-light"
              style={{ background: `${C.purple}22` }}
            >
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke={C.purpleLight} strokeWidth="2.5">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <h2 className="text-p-white font-heading text-[22px] font-bold m-0 mb-1.5">
              {submitted ? 'Rating Submitted!' : 'Discussion ended'}
            </h2>
            <p className="text-p-gray text-[13px] font-sans m-0">
              {submitted ? 'Thanks for your feedback' : 'Rate the other participant'}
            </p>
          </div>

          {/* Opponent card */}
          <div className="flex items-center gap-3 bg-p-input border border-p-border rounded-[10px] px-3.5 py-3 mb-6">
            <div
              className="flex items-center justify-center w-10 h-10 rounded-full text-base font-bold text-p-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #1e3a5f, #065f46)' }}
            >
              {displayOpponent[0].toUpperCase()}
            </div>
            <div>
              <div className="text-p-white font-semibold text-sm font-sans">{displayOpponent}</div>
              <div className="text-p-gray text-[12px] font-sans">Conversation partner</div>
            </div>
          </div>

          {!submitted ? (
            <>
              <p className="text-p-gray text-[12px] font-sans -mt-1 mb-4">
                A thumbs up gives {displayOpponent} +10 points in that category.
              </p>

              {[
                { label: 'Insightfulness', value: insightfulness, setter: setInsightfulness },
                { label: 'Respectfulness', value: respect,        setter: setRespect },
              ].map(({ label, value, setter }) => (
                <div key={label} className="mb-5">
                  <div className="text-p-gray-light text-[13px] font-semibold font-sans mb-2">{label}</div>
                  <ThumbsRating value={value} onChange={setter} />
                </div>
              ))}

              {error && <p className="text-p-red text-[12px] font-sans -mt-2 mb-3">{error}</p>}

              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center justify-center font-sans font-semibold text-[15px] py-[13px] rounded-[10px] border-none cursor-pointer text-p-white bg-p-purple w-full mb-4 disabled:opacity-60"
                style={{ boxShadow: `0 0 24px ${C.purple}44` }}
              >
                {loading ? 'Submitting…' : 'Submit Rating'}
              </button>
            </>
          ) : (
            <div className="text-center py-2 pb-5">
              <p className="text-p-green text-sm font-sans m-0 mb-1">✓ Rating saved successfully</p>
              <p className="text-p-gray text-[12px] font-sans m-0">
                {pointsGiven > 0
                  ? `You gave ${displayOpponent} +${pointsGiven} points.`
                  : `Thanks for the honest feedback.`}
              </p>
            </div>
          )}

          <div className="border-t border-p-border pt-4">
            <p className="text-p-gray text-[12px] font-sans text-center m-0 mb-3">Next:</p>
            <div className="flex gap-2.5">
              <button
                onClick={() => navigate('categories')}
                className="flex-1 flex items-center justify-center font-sans font-semibold text-[13px] py-3 rounded-[10px] cursor-pointer border border-p-border"
                style={{ background: C.bgInput, color: C.grayLight }}
              >
                Rematch
              </button>
              <button
                onClick={() => category ? navigate('statements', { category }) : navigate('categories')}
                className="flex-1 flex items-center justify-center font-sans font-semibold text-[13px] py-3 rounded-[10px] border-none cursor-pointer text-p-white bg-p-purple"
              >
                Find Match
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

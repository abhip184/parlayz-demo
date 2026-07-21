'use client';

export default function Error({ error, reset }) {
  return (
    <div className="min-h-screen bg-p-bg flex items-center justify-center p-6">
      <div className="bg-p-card border border-p-border rounded-2xl p-9 w-full max-w-md text-center">
        <div className="flex items-center justify-center w-14 h-14 rounded-full bg-red-950 border border-p-red mx-auto mb-4">
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#ef4444" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        </div>
        <h1 className="text-p-white font-heading text-xl font-bold mb-2">Something went wrong</h1>
        <p className="text-p-gray text-sm font-sans mb-6">
          {error?.message || 'An unexpected error occurred. Please try again.'}
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => reset()}
            className="flex-1 inline-flex items-center justify-center bg-p-purple text-p-white font-sans font-semibold text-sm py-3 px-6 rounded-lg border-none cursor-pointer"
          >
            Try again
          </button>
          <a
            href="/"
            className="flex-1 inline-flex items-center justify-center bg-transparent border border-p-border text-p-gray-light font-sans font-semibold text-sm py-3 px-6 rounded-lg no-underline"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

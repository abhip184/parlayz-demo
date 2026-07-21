'use client';

// Catches errors thrown from the root layout itself (fonts, providers, etc.)
// — app/error.jsx can't catch those since it renders inside that layout.
// Must render its own <html>/<body> since the real root layout is what failed.
export default function GlobalError({ error, reset }) {
  return (
    <html lang="en">
      <body style={{ background: '#0a0a0c', margin: 0 }}>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ background: '#111116', border: '1px solid #1f1f2e', borderRadius: 16, padding: 36, width: '100%', maxWidth: 420, textAlign: 'center', fontFamily: 'sans-serif' }}>
            <h1 style={{ color: '#f8f8ff', fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Something went wrong</h1>
            <p style={{ color: '#6b7280', fontSize: 14, marginBottom: 24 }}>
              {error?.message || 'The app failed to load. Please try again.'}
            </p>
            <button
              onClick={() => reset()}
              style={{ background: '#7c3aed', color: '#fff', fontWeight: 600, fontSize: 14, padding: '12px 24px', borderRadius: 10, border: 'none', cursor: 'pointer' }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

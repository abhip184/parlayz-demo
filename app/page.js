"use client";

import { useState, useEffect, useRef, useCallback } from "react";

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return isMobile;
}

// ─── Design Tokens ────────────────────────────────────────────────────────────
const C = {
  bg: "#0a0a0c",
  bgCard: "#111116",
  bgSidebar: "#0d0d11",
  bgNavbar: "#0d0d11",
  bgInput: "#1a1a22",
  bgCardHover: "#16161e",
  purple: "#7c3aed",
  purpleLight: "#8b5cf6",
  purpleDim: "#4c1d95",
  purpleBorder: "#6d28d9",
  green: "#10b981",
  red: "#ef4444",
  white: "#f8f8ff",
  gray: "#6b7280",
  grayLight: "#9ca3af",
  grayDim: "#374151",
  border: "#1f1f2e",
};

const s = {
  btn: {
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: "12px 20px", borderRadius: 10, border: "none", cursor: "pointer",
    fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 600, fontSize: 14,
    transition: "all 0.2s ease", letterSpacing: "0.02em",
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const DEBATE_NAMES = [
  "Alex Chen", "Maya Patel", "Jordan Smith", "Riley Johnson",
  "Sam Williams", "Drew Martinez", "Taylor Kim", "Blake Rodriguez",
  "Casey Brown", "Morgan Davis", "Quinn Wilson", "Avery Garcia",
];

function randomName() {
  return DEBATE_NAMES[Math.floor(Math.random() * DEBATE_NAMES.length)];
}

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

function statementToRoomName(statement) {
  return statement
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

// ─── Logo SVG ─────────────────────────────────────────────────────────────────
function LogoIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
      <rect width="100" height="100" rx="22" fill="url(#lgr)" />
      <defs>
        <linearGradient id="lgr" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7c3aed" />
          <stop offset="1" stopColor="#065f46" />
        </linearGradient>
      </defs>
      <path d="M22 20 L22 80 L42 58 L50 70 L58 58 L78 80 L78 20 L62 42 L50 28 L38 42 Z" fill="white" />
    </svg>
  );
}

function Logo({ size = 28, textSize = 20 }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <LogoIcon size={size} />
      <span style={{
        fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontWeight: 800,
        fontSize: textSize, color: C.white, letterSpacing: "0.06em",
      }}>PARLEYZ</span>
    </div>
  );
}

// ─── Top Nav Bar ──────────────────────────────────────────────────────────────
function TopNav({ navigate }) {
  const isMobile = useIsMobile();
  return (
    <div style={{
      height: 58, background: C.bgNavbar, borderBottom: `1px solid ${C.border}`,
      display: "flex", alignItems: "center", padding: "0 20px",
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
      gap: 16,
    }}>
      <div style={{ minWidth: isMobile ? "auto" : 160 }} onClick={() => navigate("categories")} className="clickable">
        <Logo size={26} textSize={isMobile ? 15 : 17} />
      </div>
      {!isMobile && (
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            background: C.bgInput, borderRadius: 8, padding: "8px 14px",
            border: `1px solid ${C.border}`, width: "min(440px, 100%)",
          }}>
            <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            <input placeholder="Search topics, debates, users..." style={{
              background: "none", border: "none", outline: "none",
              color: C.grayLight, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", width: "100%",
            }} />
          </div>
        </div>
      )}
      {isMobile && <div style={{ flex: 1 }} />}
      <div style={{ display: "flex", alignItems: "center", gap: isMobile ? 6 : 10, justifyContent: "flex-end" }}>
        {[
          !isMobile && <svg key="bell" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="1.8"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
          !isMobile && <svg key="settings" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
          !isMobile && <svg key="users" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke={C.gray} strokeWidth="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
        ].filter(Boolean).map((icon, i) => (
          <button key={i} style={{
            background: C.bgInput, border: `1px solid ${C.border}`, borderRadius: 8,
            width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer",
          }}>{icon}</button>
        ))}
        <div style={{
          width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg, ${C.purple}, #065f46)`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 13, fontWeight: 700, color: C.white, cursor: "pointer",
        }}>M</div>
      </div>
    </div>
  );
}

// ─── Mobile Bottom Nav ────────────────────────────────────────────────────────
function MobileBottomNav({ navigate, activePage }) {
  const items = [
    { label: "Home", page: "categories", icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
    { label: "Live", page: "live", icon: <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> },
  ];
  return (
    <div style={{
      position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100,
      background: C.bgSidebar, borderTop: `1px solid ${C.border}`,
      display: "flex", alignItems: "center", height: 58, paddingBottom: "env(safe-area-inset-bottom)",
    }}>
      {items.map(({ label, page, icon }) => (
        <button key={page} onClick={() => navigate(page)} style={{
          flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          gap: 3, background: "none", border: "none", cursor: "pointer", height: "100%",
          color: activePage === page ? C.purpleLight : C.gray,
        }}>
          <span style={{ color: "inherit" }}>{icon}</span>
          <span style={{ fontSize: 10, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 600, color: "inherit" }}>{label}</span>
        </button>
      ))}
    </div>
  );
}

// ─── Left Sidebar ─────────────────────────────────────────────────────────────
const liveDebates = [
  { name: "AI Ethics Debate", sub: "Technology", viewers: "1.2k" },
  { name: "Climate Policy", sub: "Politics", viewers: "856" },
  { name: "Free Will vs Determinism", sub: "Philosophy", viewers: "743" },
];

function Sidebar({ navigate, activePage }) {
  const isMobile = useIsMobile();
  if (isMobile) return <MobileBottomNav navigate={navigate} activePage={activePage} />;
  return (
    <div style={{
      width: 220, background: C.bgSidebar, borderRight: `1px solid ${C.border}`,
      position: "fixed", top: 58, left: 0, bottom: 0, display: "flex",
      flexDirection: "column", padding: "20px 0", zIndex: 50,
    }}>
      <div style={{ padding: "0 14px", display: "flex", flexDirection: "column", gap: 4 }}>
        {[
          { label: "Home", page: "categories", icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg> },
          { label: "Live Debates", page: "live", icon: <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> },
        ].map(({ label, page, icon }) => (
          <button key={label} onClick={() => navigate(page)} style={{
            ...s.btn, justifyContent: "flex-start", gap: 10, padding: "9px 12px",
            background: activePage === page ? `${C.purple}22` : "transparent",
            color: activePage === page ? C.purpleLight : C.grayLight,
            borderRadius: 8,
          }}>
            <span style={{ color: "inherit" }}>{icon}</span>
            <span style={{ fontSize: 13 }}>{label}</span>
          </button>
        ))}
      </div>

      <div style={{ margin: "20px 14px 10px", borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: C.gray, letterSpacing: "0.1em", marginBottom: 12, paddingLeft: 4 }}>
          TOP LIVE NOW
        </div>
        {liveDebates.map((d, i) => (
          <div key={i} style={{
            display: "flex", alignItems: "center", gap: 10, padding: "8px 4px",
            borderRadius: 8, cursor: "pointer", marginBottom: 4,
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: `linear-gradient(135deg, ${["#7c3aed", "#065f46", "#1e3a5f"][i]}, #111)`,
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              fontSize: 11, fontWeight: 700, color: C.white, position: "relative",
            }}>
              {d.name[0]}
              <div style={{
                position: "absolute", top: -3, right: -3, width: 8, height: 8,
                background: "#ef4444", borderRadius: "50%", border: "1.5px solid " + C.bgSidebar,
              }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11, color: C.white, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{d.name}</div>
              <div style={{ fontSize: 10, color: C.gray }}>{d.sub} · {d.viewers}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />
      <div style={{ padding: "0 14px" }}>
        <button onClick={() => navigate("landing")} style={{
          ...s.btn, justifyContent: "flex-start", gap: 10, padding: "9px 12px",
          background: "transparent", color: C.gray, borderRadius: 8, width: "100%",
        }}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          <span style={{ fontSize: 13 }}>Logout</span>
        </button>
      </div>
    </div>
  );
}

// ─── Page 1: Landing ──────────────────────────────────────────────────────────
function LandingPage({ navigate }) {
  return (
    <div style={{
      minHeight: "100vh", background: C.bg,
      display: "flex", alignItems: "center", justifyContent: "center",
      position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", width: 600, height: 600, borderRadius: "50%",
        background: `radial-gradient(circle, ${C.purple}18 0%, transparent 70%)`,
        top: "50%", left: "50%", transform: "translate(-50%, -50%)", pointerEvents: "none",
      }} />

      <div style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 28,
        zIndex: 1, padding: 40,
      }}>
        <div style={{ animation: "fadeUp 0.6s ease both" }}>
          <Logo size={52} textSize={38} />
        </div>

        <p style={{
          color: C.grayLight, fontSize: 16, textAlign: "center", margin: 0,
          fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", animation: "fadeUp 0.6s 0.1s ease both", opacity: 0,
        }}>
          Elevate Perspectives
        </p>

        <div style={{
          display: "flex", flexDirection: "column", gap: 12, width: 320,
          animation: "fadeUp 0.6s 0.2s ease both", opacity: 0,
        }}>
          <button onClick={() => navigate("signup")} style={{
            ...s.btn, background: C.purple, color: C.white, fontSize: 15, padding: "14px 20px",
            boxShadow: `0 0 32px ${C.purple}55`,
          }}>
            Sign Up / Create Account
          </button>
          <button onClick={() => navigate("categories")} style={{
            ...s.btn, background: "transparent", color: C.white, fontSize: 15, padding: "14px 20px",
            border: `1.5px solid ${C.purpleBorder}`,
          }}>
            Log In
          </button>
        </div>

        <p style={{
          color: C.gray, fontSize: 13, textAlign: "center", margin: 0,
          fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", animation: "fadeUp 0.6s 0.3s ease both", opacity: 0,
        }}>
          Already have an account? Use Log In to jump right back in.
        </p>
      </div>
    </div>
  );
}

// ─── Page 2: Sign Up ──────────────────────────────────────────────────────────
function SignupPage({ navigate }) {
  const [form, setForm] = useState({ username: "", email: "", password: "", age: "", language: "English", terms: false });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.username || form.username.length < 3) e.username = "Username must be at least 3 characters";
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = "Valid email required";
    if (!form.password || form.password.length < 8) e.password = "Password must be at least 8 characters";
    if (!form.age) e.age = "Age is required";
    if (!form.terms) e.terms = "You must accept the Terms & Conditions";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) navigate("categories");
  };

  const inputStyle = (field) => ({
    width: "100%", padding: "10px 12px", background: C.bgInput, border: `1px solid ${errors[field] ? C.red : C.border}`,
    borderRadius: 8, color: C.white, fontSize: 14, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", outline: "none",
  });

  return (
    <div style={{
      minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20, position: "relative", overflow: "hidden",
    }}>
      <div style={{
        position: "absolute", width: 500, height: 500, borderRadius: "50%",
        background: `radial-gradient(circle, ${C.purple}12 0%, transparent 70%)`,
        top: "50%", left: "50%", transform: "translate(-50%, -50%)", pointerEvents: "none",
      }} />

      <div style={{
        background: C.bgCard, borderRadius: 16, padding: "36px 32px", width: "min(440px, 100%)",
        border: `1px solid ${C.border}`, position: "relative", zIndex: 1,
        animation: "fadeUp 0.5s ease both",
      }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}>
          <Logo size={30} textSize={20} />
        </div>

        <h2 style={{ color: C.white, textAlign: "center", margin: "0 0 6px", fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontSize: 22, fontWeight: 700 }}>
          Create Your Account
        </h2>
        <p style={{ color: C.gray, textAlign: "center", fontSize: 13, margin: "0 0 24px", fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>
          prove your point
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[
            { label: "Username", field: "username", placeholder: "Enter username", type: "text" },
            { label: "Email", field: "email", placeholder: "you@example.com", type: "email" },
            { label: "Password", field: "password", placeholder: "Create password", type: "password" },
          ].map(({ label, field, placeholder, type }) => (
            <div key={field}>
              <label style={{ display: "block", color: C.grayLight, fontSize: 12, fontWeight: 600, marginBottom: 6, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{label}</label>
              <input type={type} placeholder={placeholder} style={inputStyle(field)}
                value={form[field]} onChange={e => setForm({ ...form, [field]: e.target.value })} />
              {errors[field] && <p style={{ color: C.red, fontSize: 11, margin: "4px 0 0", fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{errors[field]}</p>}
            </div>
          ))}

          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", color: C.grayLight, fontSize: 12, fontWeight: 600, marginBottom: 6, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>Age</label>
              <input type="number" placeholder="16" style={{ ...inputStyle("age"), width: "100%" }}
                value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} min={16} />
              {errors.age && <p style={{ color: C.red, fontSize: 11, margin: "4px 0 0", fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{errors.age}</p>}
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", color: C.grayLight, fontSize: 12, fontWeight: 600, marginBottom: 6, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>Language</label>
              <select style={{ ...inputStyle("language"), width: "100%", appearance: "none" }}
                value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}>
                {["English", "German", "French", "Spanish"].map(l => <option key={l}>{l}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
            <input type="checkbox" id="terms" checked={form.terms}
              onChange={e => setForm({ ...form, terms: e.target.checked })}
              style={{ marginTop: 2, accentColor: C.purple, width: 16, height: 16, cursor: "pointer" }} />
            <label htmlFor="terms" style={{ fontSize: 13, color: C.grayLight, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", cursor: "pointer" }}>
              I agree to the Terms{" "}
              <span style={{ color: C.purpleLight, cursor: "pointer" }}>Privacy Policy</span>
            </label>
          </div>
          {errors.terms && <p style={{ color: C.red, fontSize: 11, margin: "-8px 0 0", fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{errors.terms}</p>}

          <button onClick={handleSubmit} style={{
            ...s.btn, background: C.purple, color: C.white, width: "100%", padding: "13px",
            fontSize: 15, marginTop: 4, boxShadow: `0 0 24px ${C.purple}44`,
          }}>
            Create Account
          </button>
          <button onClick={() => navigate("landing")} style={{
            ...s.btn, background: "transparent", color: C.grayLight, width: "100%", padding: "13px",
            border: `1px solid ${C.border}`, fontSize: 14,
          }}>
            Back
          </button>
        </div>

        <p style={{ textAlign: "center", fontSize: 13, color: C.gray, marginTop: 16, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>
          Already have an account?{" "}
          <span onClick={() => navigate("categories")} style={{ color: C.purpleLight, cursor: "pointer" }}>Log in</span>
        </p>
      </div>
    </div>
  );
}

// ─── Page 3: Category Selection ───────────────────────────────────────────────
const CATEGORIES = [
  { name: "Politics", icon: "🏛️" },
  { name: "Economics", icon: "📈" },
  { name: "Technology", icon: "⚙️" },
  { name: "Philosophy", icon: "🧠" },
  { name: "Sports", icon: "⚽" },
  { name: "Theology", icon: "✝️" },
];

function CategoriesPage({ navigate }) {
  const [selected, setSelected] = useState(null);
  const isMobile = useIsMobile();

  const handleSelect = (cat) => {
    setSelected(cat.name);
    setTimeout(() => navigate("statements", { category: cat.name }), 300);
  };

  return (
    <div style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0, minHeight: "100vh", background: C.bg }}>
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="categories" />
      <div style={{ padding: isMobile ? "20px 16px" : "36px 32px" }}>
        <h1 style={{
          color: C.white, fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontSize: isMobile ? 20 : 26, fontWeight: 700,
          margin: "0 0 20px", animation: "fadeUp 0.5s ease both",
        }}>
          Choose a Discussion Category
        </h1>
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: isMobile ? 10 : 14,
          animation: "fadeUp 0.5s 0.1s ease both",
        }}>
          {CATEGORIES.map((cat) => (
            <button key={cat.name} onClick={() => handleSelect(cat)} style={{
              background: selected === cat.name ? C.purple : C.bgCard,
              border: `1px solid ${selected === cat.name ? C.purple : C.border}`,
              borderRadius: 14, padding: "36px 20px", cursor: "pointer",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
              transition: "all 0.25s ease",
              boxShadow: selected === cat.name ? `0 0 40px ${C.purple}55` : "none",
            }}>
              <span style={{ fontSize: 32 }}>{cat.icon}</span>
              <span style={{
                fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontWeight: 700, fontSize: 17,
                color: C.white, letterSpacing: "0.02em",
              }}>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Page 4: Statement Selection ──────────────────────────────────────────────
const STATEMENTS_BY_CAT = {
  Politics: [
    "Universal Basic Income is necessary for economic stability",
    "Electoral college should be abolished in favor of popular vote",
    "Political parties do more harm than good to democracy",
    "Lobbying is a form of legalized corruption",
    "Term limits should be mandatory for all elected officials",
  ],
  Technology: [
    "AI will replace most white-collar jobs within 20 years",
    "Social media does more harm than good to society",
    "Big Tech companies should be broken up by regulators",
    "Nuclear energy is essential for achieving net-zero by 2050",
    "EVs will not solve emissions without massive grid reform",
  ],
  Economics: [
    "Carbon taxes are more effective than cap-and-trade systems",
    "Free trade agreements benefit developing nations more than tariffs",
    "Central banks should adopt cryptocurrency as reserve assets",
    "Universal healthcare is economically more efficient",
    "Automation requires universal basic income as a policy response",
  ],
  Philosophy: [
    "Free will is an illusion in a deterministic universe",
    "Moral relativism undermines the basis of human rights",
    "Consciousness cannot be explained by materialism alone",
    "Utilitarianism is the most coherent ethical framework",
    "Personal identity persists beyond physical continuity",
  ],
  Sports: [
    "Performance-enhancing drugs should be allowed in sports",
    "Sports betting harms the integrity of athletic competition",
    "Athletes have a moral obligation to use their platform politically",
    "Video gaming deserves recognition as an Olympic sport",
    "Salary caps are essential for competitive balance in leagues",
  ],
  Theology: [
    "Science and religion are fundamentally incompatible",
    "Secular states produce better outcomes for religious minorities",
    "Religious institutions should be subject to the same taxes as corporations",
    "Belief in god is a rational position without empirical evidence",
    "Religious upbringing limits children's intellectual development",
  ],
};

function StatementsPage({ navigate, category = "Technology" }) {
  const [selected, setSelected] = useState(null);
  const [stance, setStance] = useState(null);
  const isMobile = useIsMobile();
  const statements = STATEMENTS_BY_CAT[category] || STATEMENTS_BY_CAT.Technology;

  const handleStance = (s) => {
    setStance(s);
    setTimeout(() => navigate("matchmaking", { category, statement: selected, stance: s }), 400);
  };

  return (
    <div style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0, minHeight: "100vh", background: C.bg }}>
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="live" />
      <div style={{ padding: isMobile ? "20px 16px" : "36px 32px" }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 10, animation: "fadeUp 0.4s ease both" }}>
          <span onClick={() => navigate("categories")} style={{ color: C.gray, fontSize: 13, cursor: "pointer", fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>Categories</span>
          <span style={{ color: C.grayDim, fontSize: 13 }}>›</span>
          <span style={{ color: C.purpleLight, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>Statement Selection</span>
        </div>
        <h1 style={{
          color: C.white, fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontSize: 24, fontWeight: 700,
          margin: "0 0 8px", animation: "fadeUp 0.4s 0.05s ease both",
        }}>
          Choose Your Debate Statement
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 28 }}>
          <span style={{ fontSize: 12, background: `${C.purple}22`, color: C.purpleLight, padding: "3px 10px", borderRadius: 20, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 600 }}>{category}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, animation: "fadeUp 0.4s 0.1s ease both" }}>
          {statements.map((stmt, i) => (
            <div key={i} onClick={() => setSelected(selected === stmt ? null : stmt)} style={{
              background: selected === stmt ? C.bgCardHover : C.bgCard,
              border: `1px solid ${selected === stmt ? C.purpleBorder : C.border}`,
              borderRadius: 12, padding: selected === stmt ? "18px 20px" : "14px 20px",
              cursor: "pointer", transition: "all 0.2s ease",
              boxShadow: selected === stmt ? `0 0 24px ${C.purple}33` : "none",
            }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <p style={{
                  margin: 0, color: selected === stmt ? C.white : C.grayLight,
                  fontSize: 14, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", lineHeight: 1.5, fontWeight: selected === stmt ? 600 : 400,
                }}>
                  {stmt}
                </p>
                <span style={{ color: C.gray, fontSize: 18, marginLeft: 12, flexShrink: 0 }}>
                  {selected === stmt ? "×" : "+"}
                </span>
              </div>
              {selected === stmt && (
                <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                  <button onClick={(e) => { e.stopPropagation(); handleStance("Agree"); }} style={{
                    ...s.btn, background: C.green, color: C.white, padding: "9px 24px", fontSize: 13,
                    flex: 1, boxShadow: `0 0 16px ${C.green}44`,
                  }}>Agree</button>
                  <button onClick={(e) => { e.stopPropagation(); handleStance("Disagree"); }} style={{
                    ...s.btn, background: C.red, color: C.white, padding: "9px 24px", fontSize: 13,
                    flex: 1, boxShadow: `0 0 16px ${C.red}44`,
                  }}>Disagree</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Page 5: Matchmaking (LiveKit) ────────────────────────────────────────────
function MatchmakingPage({ navigate, category, statement, stance, userId, userName, onMatchFound }) {
  const [dots, setDots] = useState("");
  const [statusMsg, setStatusMsg] = useState("Connecting to server");
  const [error, setError] = useState(null);
  const matchedRef = useRef(false);
  const roomRef = useRef(null);

  // Disconnect the pending room before any navigation away from this page
  const safeNavigate = useCallback((target, props) => {
    if (!matchedRef.current && roomRef.current) {
      roomRef.current.disconnect().catch(() => {});
      roomRef.current = null;
    }
    navigate(target, props);
  }, [navigate]);

  useEffect(() => {
    const dotsTimer = setInterval(() => setDots(d => d.length < 3 ? d + "." : ""), 500);

    let cancelled = false;

    async function connect() {
      try {
        const params = new URLSearchParams({ statement, identity: userId, name: userName });
        const resp = await fetch(`/api/livekit/token?${params}`);
        if (!resp.ok) throw new Error("Failed to get token");
        const { token } = await resp.json();

        if (cancelled) return;

        setStatusMsg("Finding Debate");

        const { Room, RoomEvent, Track, ConnectionState } = await import("livekit-client");

        const room = new Room({
          adaptiveStream: true,
          dynacast: true,
        });
        roomRef.current = room;

        const handleMatch = (participant) => {
          if (matchedRef.current || cancelled) return;
          matchedRef.current = true;
          setStatusMsg("Match found!");
          clearInterval(dotsTimer);

          const opponentName = participant.name || participant.identity;

          // Store room reference at app level before navigating so cleanup won't disconnect it
          onMatchFound(room, opponentName);

          setTimeout(() => {
            navigate("debate", { category, statement, stance });
          }, 900);
        };

        room.on(RoomEvent.ParticipantConnected, handleMatch);

        room.on(RoomEvent.Disconnected, () => {
          if (!matchedRef.current && !cancelled) {
            setError("Disconnected from server. Please try again.");
          }
        });

        await room.connect(process.env.NEXT_PUBLIC_LIVEKIT_URL, token);
        if (cancelled) { room.disconnect(); return; }

        // Someone was already waiting in the room
        if (room.remoteParticipants.size > 0) {
          const [participant] = room.remoteParticipants.values();
          handleMatch(participant);
        }
      } catch (err) {
        if (!cancelled) setError("Could not connect. Check your internet and try again.");
        console.error("[Matchmaking]", err);
      }
    }

    connect();

    return () => {
      cancelled = true;
      clearInterval(dotsTimer);
      // Only disconnect if we didn't find a match (room passed to DebateRoom otherwise)
      if (!matchedRef.current && roomRef.current) {
        roomRef.current.disconnect();
        roomRef.current = null;
      }
    };
  }, []);

  const handleCancel = () => {
    safeNavigate("statements", { category });
  };

  const isFound = statusMsg === "Match found!";
  const isMobile = useIsMobile();

  return (
    <div style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0, minHeight: "100vh", background: C.bg }}>
      <TopNav navigate={safeNavigate} />
      <Sidebar navigate={safeNavigate} activePage="live" />
      <div style={{ padding: isMobile ? "20px 16px" : "40px 32px", display: "flex", flexDirection: "column", alignItems: "center" }}>

        <div style={{
          background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 16,
          padding: "28px 32px", width: "min(520px, 100%)", marginBottom: 40,
          animation: "fadeUp 0.5s ease both",
        }}>
          <h3 style={{ color: C.white, fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontSize: 18, fontWeight: 700, margin: "0 0 20px", textAlign: "center" }}>
            Match Setup Summary
          </h3>
          {[
            { label: "Topic", value: category, color: C.white },
            { label: "Question", value: statement, color: C.white },
            { label: "Stance", value: stance, color: stance === "Agree" ? C.green : C.red },
            { label: "Mode", value: "Ranked 1v1", color: C.white },
          ].map(({ label, value, color }, i) => (
            <div key={i} style={{
              display: "flex", justifyContent: "space-between", alignItems: "flex-start",
              padding: "12px 0", borderBottom: i < 3 ? `1px solid ${C.border}` : "none", gap: 20,
            }}>
              <span style={{ color: C.gray, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", flexShrink: 0 }}>{label}</span>
              <span style={{ color, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 600, textAlign: "right" }}>{value}</span>
            </div>
          ))}
        </div>

        {error ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, animation: "fadeUp 0.4s ease both" }}>
            <p style={{ color: C.red, fontSize: 14, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", margin: 0 }}>{error}</p>
            <button onClick={handleCancel} style={{ ...s.btn, background: C.purple, color: C.white, padding: "10px 28px" }}>
              Go Back
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, animation: "fadeUp 0.5s 0.2s ease both", opacity: 0 }}>
            <div style={{
              width: 52, height: 52, borderRadius: "50%",
              border: isFound ? `3px solid ${C.green}` : `3px solid ${C.border}`,
              borderTopColor: isFound ? C.green : C.purple,
              animation: isFound ? "none" : "spin 1s linear infinite",
              transition: "border-color 0.3s ease",
            }} />
            <p style={{ color: isFound ? C.green : C.grayLight, fontSize: 15, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", margin: 0, transition: "color 0.3s" }}>
              {statusMsg}{!isFound ? dots : " ✓"}
            </p>
            {!isFound && (
              <p style={{ color: C.gray, fontSize: 12, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", margin: 0 }}>
                Ask your opponent to join the same statement with the opposite stance
              </p>
            )}
            {!isFound && (
              <button onClick={handleCancel} style={{
                ...s.btn, background: C.red, color: C.white, padding: "10px 28px", fontSize: 14, marginTop: 4,
              }}>
                Cancel Search
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Speaking ripple rings ─────────────────────────────────────────────────────
function SpeakRipples({ speaking, level, color }) {
  if (!speaking || level < 0.04) return null;
  // Parent opacity drives intensity — rings themselves animate 1→0
  const intensity = Math.min(level * 2.2, 1);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: intensity, pointerEvents: "none" }}>
      {[0, 0.38, 0.76].map((delay, i) => (
        <div key={i} style={{
          position: "absolute", top: "50%", left: "50%",
          width: 72, height: 72, borderRadius: "50%",
          border: `2.5px solid ${color}`,
          animation: "speakRipple 1.4s ease-out infinite",
          animationDelay: `${delay}s`,
          animationFillMode: "backwards",
          pointerEvents: "none",
        }} />
      ))}
    </div>
  );
}

// ─── Page 6: Live Debate Room (LiveKit) ───────────────────────────────────────
function DebateRoom({ navigate, category, statement, stance, livekitRoom, opponentName, onLeave }) {
  const [muted, setMuted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [handRaised, setHandRaised] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [connected, setConnected] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [localLevel, setLocalLevel] = useState(0);
  const [remoteSpeaking, setRemoteSpeaking] = useState(false);
  const [remoteLevel, setRemoteLevel] = useState(0);
  const [opponentLeft, setOpponentLeft] = useState(false);

  const audioElementsRef = useRef([]);
  const livekitRoomRef = useRef(livekitRoom);
  const didDisconnectRef = useRef(false);
  const didLeaveRef = useRef(false);
  const onLeaveRef = useRef(onLeave);

  useEffect(() => { livekitRoomRef.current = livekitRoom; }, [livekitRoom]);
  useEffect(() => { onLeaveRef.current = onLeave; }, [onLeave]);

  const safeNavigate = useCallback((target, props) => {
    if (!didDisconnectRef.current && livekitRoomRef.current) {
      didDisconnectRef.current = true;
      livekitRoomRef.current.disconnect().catch(() => {});
    }
    navigate(target, props);
  }, [navigate]);

  // Single exit point — disconnect then hand off to App
  const performLeave = useCallback(async () => {
    if (didLeaveRef.current) return;
    didLeaveRef.current = true;
    if (!didDisconnectRef.current && livekitRoomRef.current) {
      didDisconnectRef.current = true;
      await livekitRoomRef.current.disconnect().catch(() => {});
    }
    onLeaveRef.current?.();
  }, []);

  const displayOpponent = opponentName || "Opponent";
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  useEffect(() => {
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    return () => {
      if (!didDisconnectRef.current && livekitRoomRef.current) {
        didDisconnectRef.current = true;
        livekitRoomRef.current.disconnect().catch(() => {});
      }
      audioElementsRef.current.forEach(el => el.remove());
      audioElementsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!livekitRoom) return;

    async function setupRoom() {
      try {
        const { RoomEvent, Track } = await import("livekit-client");

        await livekitRoom.localParticipant.setMicrophoneEnabled(true);
        setConnected(true);

        const handleTrackSubscribed = (track) => {
          if (track.kind === Track.Kind.Audio) {
            const audioEl = track.attach();
            audioEl.autoplay = true;
            audioEl.setAttribute("data-parleyz-audio", "");
            document.body.appendChild(audioEl);
            audioElementsRef.current.push(audioEl);
          }
        };

        const handleTrackUnsubscribed = (track) => {
          const elements = track.detach();
          elements.forEach(el => el.remove());
          audioElementsRef.current = audioElementsRef.current.filter(el => !elements.includes(el));
        };

        // Speaking detection — fires frequently, drives ripple intensity
        const handleActiveSpeakers = (speakers) => {
          const localId = livekitRoom.localParticipant.identity;
          let lS = false, lL = 0, rS = false, rL = 0;
          speakers.forEach(sp => {
            if (sp.identity === localId) { lS = true; lL = sp.audioLevel; }
            else { rS = true; rL = sp.audioLevel; }
          });
          setLocalSpeaking(lS); setLocalLevel(lL);
          setRemoteSpeaking(rS); setRemoteLevel(rL);
        };

        // When opponent disconnects, show banner and auto-redirect after 3s
        const handleParticipantDisconnected = () => {
          setOpponentLeft(true);
          setRemoteSpeaking(false);
          setTimeout(() => performLeave(), 3000);
        };

        livekitRoom.on(RoomEvent.TrackSubscribed, handleTrackSubscribed);
        livekitRoom.on(RoomEvent.TrackUnsubscribed, handleTrackUnsubscribed);
        livekitRoom.on(RoomEvent.ActiveSpeakersChanged, handleActiveSpeakers);
        livekitRoom.on(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);

        livekitRoom.remoteParticipants.forEach(participant => {
          participant.trackPublications.forEach(pub => {
            if (pub.track && pub.track.kind === Track.Kind.Audio) {
              handleTrackSubscribed(pub.track);
            }
          });
        });
      } catch (err) {
        console.error("[DebateRoom]", err);
      }
    }

    setupRoom();
  }, [livekitRoom]);

  const toggleMute = async () => {
    if (livekitRoom) await livekitRoom.localParticipant.setMicrophoneEnabled(muted);
    setMuted(!muted);
  };

  const isMobile = useIsMobile();

  return (
    <div style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, height: "100vh", background: C.bg, display: "flex", flexDirection: "column" }}>
      <TopNav navigate={safeNavigate} />
      {!isMobile && <Sidebar navigate={safeNavigate} activePage="live" />}

      {/* Opponent-left banner */}
      {opponentLeft && (
        <div style={{
          position: "fixed", top: 72, left: "50%", transform: "translateX(-50%)",
          background: "#1a0a0a", border: `1px solid ${C.red}55`, borderRadius: 10,
          padding: "12px 20px", display: "flex", alignItems: "center", gap: 10,
          zIndex: 300, boxShadow: `0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px ${C.red}33`,
          animation: "fadeUp 0.3s ease both",
        }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.red, flexShrink: 0 }} />
          <p style={{ color: C.white, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", margin: 0 }}>
            Your opponent has left — redirecting to rating in 3 seconds…
          </p>
        </div>
      )}

      {/* Topic Bar */}
      <div style={{
        background: C.bgCard, borderBottom: `1px solid ${C.border}`,
        padding: "10px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: C.gray, fontSize: 11, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>Active Topic</span>
          <span style={{ color: C.white, fontSize: 14, fontWeight: 600, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{statement}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ color: C.grayLight, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>
            Your Stance: <span style={{ color: stance === "Agree" ? C.green : C.red, fontWeight: 700 }}>{stance}</span>
          </span>
          <span style={{ color: C.grayLight, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", display: "flex", alignItems: "center", gap: 4 }}>
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            {fmt(elapsed)}
          </span>
        </div>
      </div>

      {/* Phase Bar */}
      <div style={{ background: C.purple, padding: "8px 24px", display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <span style={{ color: C.white, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 600 }}>
          Live Debate — {category}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div style={{ width: 7, height: 7, borderRadius: "50%", background: connected ? "#4ade80" : "#fff", animation: "pulse 1.5s infinite" }} />
          <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 12, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 700 }}>
            {connected ? "LIVE" : "CONNECTING"}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ flex: 1, padding: isMobile ? "12px" : "24px", display: "flex", flexDirection: isMobile ? "column" : "row", gap: isMobile ? 10 : 20, overflow: isMobile ? "auto" : "hidden" }}>
        {[
          { label: "You", name: "You", stance, isMuted: muted, isYou: true, borderColor: C.purple, speaking: localSpeaking, level: localLevel, isGone: false },
          { label: "Opponent", name: displayOpponent, stance: stance === "Agree" ? "Disagree" : "Agree", isMuted: false, isYou: false, borderColor: opponentLeft ? C.grayDim : C.red, speaking: remoteSpeaking, level: remoteLevel, isGone: opponentLeft },
        ].map((p) => (
          <div key={p.label} style={{
            flex: 1, background: C.bgCard, border: `1.5px solid ${p.borderColor}`,
            borderRadius: 16, display: "flex", flexDirection: "column", overflow: "hidden",
            boxShadow: p.speaking ? `0 0 40px ${p.borderColor}44` : `0 0 32px ${p.borderColor}22`,
            transition: "box-shadow 0.15s ease",
          }}>
            <div style={{ padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: C.grayLight, fontSize: 12, fontWeight: 600, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{p.label}</span>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 7, height: 7, borderRadius: "50%", background: p.isGone ? C.gray : C.green }} />
                <span style={{ color: p.isGone ? C.gray : C.green, fontSize: 11, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", fontWeight: 700 }}>
                  {p.isGone ? "LEFT" : "LIVE"}
                </span>
              </div>
            </div>
            <div style={{
              flex: 1, background: `linear-gradient(135deg, #1a1a2e, #0d0d1a)`,
              display: "flex", alignItems: "center", justifyContent: "center", position: "relative",
            }}>
              {/* Ripple rings — intensity driven by audioLevel */}
              <SpeakRipples speaking={p.speaking} level={p.level} color={p.borderColor} />

              <div style={{
                width: 72, height: 72, borderRadius: "50%",
                background: p.isGone ? "#222" : (p.isYou ? `linear-gradient(135deg, ${C.purple}, #065f46)` : `linear-gradient(135deg, #1e3a5f, #065f46)`),
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 28, fontWeight: 700, color: p.isGone ? C.gray : C.white,
                fontFamily: "var(--font-outfit), 'Outfit', sans-serif",
                position: "relative", zIndex: 1,
                transition: "background 0.3s ease",
              }}>
                {p.isGone ? "–" : p.name[0].toUpperCase()}
              </div>
              {p.isYou && (
                <div style={{
                  position: "absolute", right: -20, top: "50%", transform: "translateY(-50%)",
                  background: C.bgCard, border: `1px solid ${C.border}`,
                  width: 40, height: 40, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 800, color: C.grayLight, fontFamily: "var(--font-outfit), 'Outfit', sans-serif", zIndex: 5,
                }}>VS</div>
              )}
            </div>
            <div style={{ padding: "12px 16px", borderTop: `1px solid ${C.border}` }}>
              <div style={{ color: p.isGone ? C.gray : C.white, fontWeight: 700, fontSize: 14, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{p.name}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                <div style={{ display: "flex", gap: 12 }}>
                  <span style={{ color: C.gray, fontSize: 11, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>
                    {p.isGone ? "Disconnected" : `Speaking Time: ${fmt(elapsed)}`}
                  </span>
                  {!p.isGone && <span style={{ color: p.stance === "Agree" ? C.green : C.red, fontSize: 11, fontWeight: 600, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{p.stance}</span>}
                </div>
                {!p.isGone && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    {p.isMuted
                      ? <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke={C.red} strokeWidth="2"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                      : <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke={p.speaking ? C.green : C.grayLight} strokeWidth="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                    }
                    <span style={{ color: p.isMuted ? C.red : (p.speaking ? C.green : C.grayLight), fontSize: 11, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>
                      {p.isMuted ? "Muted" : (p.speaking ? "Speaking" : "Listening")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Control Bar */}
      <div style={{
        background: C.bgCard, borderTop: `1px solid ${C.border}`, flexShrink: 0,
        padding: isMobile ? "10px 12px" : "14px 24px",
        display: "flex", flexWrap: isMobile ? "wrap" : "nowrap",
        justifyContent: isMobile ? "center" : "space-between",
        alignItems: "center", gap: isMobile ? 8 : 0,
        paddingBottom: isMobile ? "calc(10px + env(safe-area-inset-bottom))" : "14px",
      }}>
        {!isMobile && (
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={() => setHandRaised(!handRaised)} style={{
              ...s.btn, background: handRaised ? `${C.purple}44` : C.purple, color: C.white, padding: "9px 16px", fontSize: 13, gap: 7,
            }}>
              ✋ {handRaised ? "Hand Raised" : "Raise Hand"}
            </button>
          </div>
        )}
        <div style={{ display: "flex", gap: isMobile ? 8 : 10, flexWrap: "wrap", justifyContent: "center" }}>
          {isMobile && (
            <button onClick={() => setHandRaised(!handRaised)} style={{
              ...s.btn, background: handRaised ? `${C.purple}44` : C.purple, color: C.white, padding: "9px 14px", fontSize: 12, gap: 5,
            }}>
              ✋ {handRaised ? "Raised" : "Raise"}
            </button>
          )}
          <button onClick={toggleMute} style={{
            ...s.btn, background: muted ? `${C.red}22` : C.bgInput, color: muted ? C.red : C.grayLight,
            border: `1px solid ${muted ? C.red : C.border}`, padding: "9px 14px", fontSize: isMobile ? 12 : 13,
          }}>
            {muted ? "🔇 Unmute" : "🎙️ Mute"}
          </button>
          {!isMobile && (
            <button style={{ ...s.btn, background: C.bgInput, color: C.gray, border: `1px solid ${C.border}`, padding: "9px 16px", fontSize: 13, opacity: 0.5, cursor: "not-allowed" }}>
              📷 Camera
            </button>
          )}
          <button onClick={() => setShowEndConfirm(true)} style={{
            ...s.btn, background: C.red, color: C.white, padding: "9px 14px", fontSize: isMobile ? 12 : 13,
            boxShadow: `0 0 16px ${C.red}44`,
          }}>
            ✕ End Call
          </button>
          {!isMobile && (
            <button onClick={() => setShowEndConfirm(true)} style={{
              ...s.btn, background: `${C.purple}22`, color: C.purpleLight, border: `1px solid ${C.purpleBorder}`,
              padding: "9px 16px", fontSize: 13,
            }}>
              ↩ Leave
            </button>
          )}
        </div>
      </div>

      {/* End Confirm Modal */}
      {showEndConfirm && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex",
          alignItems: "center", justifyContent: "center", zIndex: 200,
        }}>
          <div style={{
            background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 16,
            padding: "32px", width: 340, textAlign: "center",
          }}>
            <h3 style={{ color: C.white, fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontSize: 18, margin: "0 0 10px" }}>End Debate?</h3>
            <p style={{ color: C.gray, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", margin: "0 0 24px", lineHeight: 1.6 }}>
              Are you sure you want to end this discussion? Leaving will end your participation.
            </p>
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setShowEndConfirm(false)} style={{ ...s.btn, flex: 1, background: C.bgInput, color: C.grayLight, border: `1px solid ${C.border}` }}>
                Stay
              </button>
              <button onClick={performLeave} style={{ ...s.btn, flex: 1, background: C.red, color: C.white }}>
                End Debate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Page 7: Post-Discussion Rating ──────────────────────────────────────────
function StarRating({ value, onChange, color = C.purple }) {
  const [hover, setHover] = useState(0);
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <span key={n} onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)} style={{
            fontSize: 22, cursor: "pointer", color: n <= (hover || value) ? color : C.grayDim,
            transition: "color 0.15s ease",
          }}>★</span>
      ))}
    </div>
  );
}

function RatingPage({ navigate, opponentName }) {
  const [skill, setSkill] = useState(0);
  const [respect, setRespect] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const displayOpponent = opponentName || "Marcus Delgado";

  const handleSubmit = () => {
    if (skill === 0 || respect === 0) { setError("Please rate both categories before submitting."); return; }
    setError(""); setSubmitted(true);
  };

  const isMobile = useIsMobile();

  return (
    <div style={{ paddingTop: 58, paddingLeft: isMobile ? 0 : 220, paddingBottom: isMobile ? 70 : 0, minHeight: "100vh", background: C.bg }}>
      <TopNav navigate={navigate} />
      <Sidebar navigate={navigate} activePage="live" />
      <div style={{ padding: isMobile ? "20px 16px" : "40px 32px", display: "flex", justifyContent: "center" }}>
        <div style={{
          background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 16,
          padding: "36px 32px", width: "min(440px, 100%)", animation: "fadeUp 0.5s ease both",
        }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 24 }}>
            <div style={{
              width: 52, height: 52, borderRadius: "50%", background: `${C.purple}22`,
              border: `2px solid ${C.purpleLight}`, display: "flex", alignItems: "center", justifyContent: "center",
              marginBottom: 14,
            }}>
              <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke={C.purpleLight} strokeWidth="2.5">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <h2 style={{ color: C.white, fontFamily: "var(--font-outfit), 'Outfit', sans-serif", fontSize: 22, fontWeight: 700, margin: "0 0 6px" }}>
              {submitted ? "Rating Submitted!" : "Discussion ended"}
            </h2>
            <p style={{ color: C.gray, fontSize: 13, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", margin: 0 }}>
              {submitted ? "Thanks for your feedback" : "Rate the other participant"}
            </p>
          </div>

          <div style={{
            background: C.bgInput, border: `1px solid ${C.border}`, borderRadius: 10,
            padding: "12px 14px", display: "flex", alignItems: "center", gap: 12, marginBottom: 24,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: "50%",
              background: "linear-gradient(135deg, #1e3a5f, #065f46)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16, fontWeight: 700, color: C.white, flexShrink: 0,
            }}>{displayOpponent[0].toUpperCase()}</div>
            <div>
              <div style={{ color: C.white, fontWeight: 600, fontSize: 14, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>{displayOpponent}</div>
              <div style={{ color: C.gray, fontSize: 12, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>Debate opponent</div>
            </div>
          </div>

          {!submitted ? (
            <>
              {[
                { label: "Skill", value: skill, setter: setSkill },
                { label: "Respectfulness", value: respect, setter: setRespect },
              ].map(({ label, value, setter }) => (
                <div key={label} style={{ marginBottom: 20 }}>
                  <div style={{ color: C.grayLight, fontSize: 13, fontWeight: 600, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", marginBottom: 8 }}>{label}</div>
                  <StarRating value={value} onChange={setter} />
                </div>
              ))}

              {error && <p style={{ color: C.red, fontSize: 12, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", margin: "-8px 0 12px" }}>{error}</p>}

              <button onClick={handleSubmit} style={{
                ...s.btn, background: C.purple, color: C.white, width: "100%", padding: "13px", fontSize: 15,
                marginBottom: 16, boxShadow: `0 0 24px ${C.purple}44`,
              }}>
                Submit Rating
              </button>
            </>
          ) : (
            <div style={{ textAlign: "center", padding: "8px 0 20px" }}>
              <p style={{ color: C.green, fontSize: 14, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>✓ Rating saved successfully</p>
            </div>
          )}

          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16 }}>
            <p style={{ color: C.gray, fontSize: 12, fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif", textAlign: "center", margin: "0 0 12px" }}>Next:</p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => navigate("categories")} style={{
                ...s.btn, flex: 1, background: C.bgInput, color: C.grayLight,
                border: `1px solid ${C.border}`, fontSize: 13,
              }}>Rematch</button>
              <button onClick={() => navigate("categories")} style={{
                ...s.btn, flex: 1, background: C.purple, color: C.white, fontSize: 13,
              }}>Find Match</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── App Router ───────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState("landing");
  const [pageProps, setPageProps] = useState({});
  const [livekitRoom, setLivekitRoom] = useState(null);
  const [opponentName, setOpponentName] = useState(null);

  // Stable identity per browser session (no auth needed for MVP)
  const [userId] = useState(() => randomId());
  const [userName] = useState(() => randomName());

  const navigate = useCallback((target, props = {}) => {
    setPageProps(props);
    setPage(target);
    if (typeof window !== "undefined") window.scrollTo(0, 0);
  }, []);

  const handleMatchFound = useCallback((room, oppName) => {
    setLivekitRoom(room);
    setOpponentName(oppName);
  }, []);

  // Called by DebateRoom after it has already disconnected the LiveKit session
  const handleDebateEnd = useCallback(() => {
    setLivekitRoom(null);
    setOpponentName(null);
    navigate("rating");
  }, [navigate]);

  return (
    <div style={{ fontFamily: "var(--font-dm-sans), 'DM Sans', sans-serif" }}>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: ${C.bg}; }
        .clickable { cursor: pointer; }
        button:hover { filter: brightness(1.1); }
        button:active { filter: brightness(0.9); }
        input::placeholder { color: ${C.gray}; }
        select { color: ${C.white}; }
        select option { background: ${C.bgCard}; color: ${C.white}; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-track { background: ${C.bgCard}; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes speakRipple {
          0%   { transform: translate(-50%,-50%) scale(1);   opacity: 1; }
          100% { transform: translate(-50%,-50%) scale(2.5); opacity: 0; }
        }
      `}</style>

      {page === "landing" && <LandingPage navigate={navigate} />}
      {page === "signup" && <SignupPage navigate={navigate} />}
      {page === "categories" && <CategoriesPage navigate={navigate} />}
      {page === "statements" && <StatementsPage navigate={navigate} category={pageProps.category} />}
      {page === "matchmaking" && (
        <MatchmakingPage
          navigate={navigate}
          category={pageProps.category}
          statement={pageProps.statement}
          stance={pageProps.stance}
          userId={userId}
          userName={userName}
          onMatchFound={handleMatchFound}
        />
      )}
      {page === "debate" && (
        <DebateRoom
          navigate={navigate}
          category={pageProps.category}
          statement={pageProps.statement}
          stance={pageProps.stance}
          livekitRoom={livekitRoom}
          opponentName={opponentName}
          onLeave={handleDebateEnd}
        />
      )}
      {page === "rating" && <RatingPage navigate={navigate} opponentName={opponentName} />}
    </div>
  );
}

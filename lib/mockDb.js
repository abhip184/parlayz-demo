/**
 * Mock database layer — mirrors the Supabase schema that will be implemented.
 * All functions return Promises so callers can swap to real Supabase calls
 * without changing any call sites.
 *
 * Tables:
 *   users, statements, matches, ratings
 */

// ─── In-memory store ─────────────────────────────────────────────────────────
const store = {
  users: [],
  statements: [],
  matches: [],
  ratings: [],
};

// ─── User ─────────────────────────────────────────────────────────────────────
/**
 * @typedef {Object} User
 * @property {string} id
 * @property {string} username
 * @property {string} email
 * @property {string} language
 * @property {number} age
 * @property {number} rating       - Elo-style debate rating, starts at 1000
 * @property {number} debates_won
 * @property {number} debates_total
 * @property {string} created_at
 */

export async function createUser({ username, email, language = "English", age }) {
  const user = {
    id: crypto.randomUUID(),
    username,
    email,
    language,
    age,
    rating: 1000,
    debates_won: 0,
    debates_total: 0,
    created_at: new Date().toISOString(),
  };
  store.users.push(user);
  return user;
}

export async function getUserById(id) {
  return store.users.find(u => u.id === id) ?? null;
}

export async function getUserByEmail(email) {
  return store.users.find(u => u.email === email) ?? null;
}

// ─── Statement ────────────────────────────────────────────────────────────────
/**
 * @typedef {Object} Statement
 * @property {string} id
 * @property {string} category
 * @property {string} text
 * @property {number} agree_count
 * @property {number} disagree_count
 * @property {boolean} is_active
 */

export async function getStatementsByCategory(category) {
  return store.statements.filter(s => s.category === category && s.is_active);
}

export async function upsertStatement({ category, text }) {
  let stmt = store.statements.find(s => s.category === category && s.text === text);
  if (!stmt) {
    stmt = {
      id: crypto.randomUUID(),
      category,
      text,
      agree_count: 0,
      disagree_count: 0,
      is_active: true,
    };
    store.statements.push(stmt);
  }
  return stmt;
}

export async function incrementStance(statementId, stance) {
  const stmt = store.statements.find(s => s.id === statementId);
  if (!stmt) return null;
  if (stance === "Agree") stmt.agree_count++;
  else stmt.disagree_count++;
  return stmt;
}

// ─── Match ────────────────────────────────────────────────────────────────────
/**
 * @typedef {Object} Match
 * @property {string} id
 * @property {string} statement_id
 * @property {string} statement_text
 * @property {string} category
 * @property {string} room_name       - LiveKit room name
 * @property {string} user_agree_id
 * @property {string} user_disagree_id
 * @property {"pending"|"active"|"completed"} status
 * @property {string} started_at
 * @property {string|null} ended_at
 * @property {number} duration_seconds
 */

export async function createMatch({ statementId, statementText, category, roomName, userAgreeId, userDisagreeId }) {
  const match = {
    id: crypto.randomUUID(),
    statement_id: statementId,
    statement_text: statementText,
    category,
    room_name: roomName,
    user_agree_id: userAgreeId,
    user_disagree_id: userDisagreeId,
    status: "active",
    started_at: new Date().toISOString(),
    ended_at: null,
    duration_seconds: 0,
  };
  store.matches.push(match);
  return match;
}

export async function endMatch(matchId) {
  const match = store.matches.find(m => m.id === matchId);
  if (!match) return null;
  match.status = "completed";
  match.ended_at = new Date().toISOString();
  match.duration_seconds = Math.floor((Date.now() - new Date(match.started_at).getTime()) / 1000);
  return match;
}

export async function getMatchByRoom(roomName) {
  return store.matches.find(m => m.room_name === roomName) ?? null;
}

// ─── Rating ───────────────────────────────────────────────────────────────────
/**
 * @typedef {Object} Rating
 * @property {string} id
 * @property {string} match_id
 * @property {string} rater_id       - who submitted the rating
 * @property {string} rated_id       - who was rated
 * @property {number} skill          - 1-5
 * @property {number} respectfulness - 1-5
 * @property {string} created_at
 */

export async function submitRating({ matchId, raterId, ratedId, skill, respectfulness }) {
  const rating = {
    id: crypto.randomUUID(),
    match_id: matchId,
    rater_id: raterId,
    rated_id: ratedId,
    skill,
    respectfulness,
    created_at: new Date().toISOString(),
  };
  store.ratings.push(rating);
  return rating;
}

export async function getRatingsForUser(userId) {
  return store.ratings.filter(r => r.rated_id === userId);
}

export async function getAverageRating(userId) {
  const ratings = await getRatingsForUser(userId);
  if (ratings.length === 0) return { skill: 0, respectfulness: 0, count: 0 };
  const avg = (key) => ratings.reduce((sum, r) => sum + r[key], 0) / ratings.length;
  return {
    skill: avg("skill"),
    respectfulness: avg("respectfulness"),
    count: ratings.length,
  };
}

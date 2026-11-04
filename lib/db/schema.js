/**
 * ════════════════════════════════════════════════════════════════════════════
 *  SINGLE SOURCE OF TRUTH — Parleyz Database Schema
 * ════════════════════════════════════════════════════════════════════════════
 *
 *  All table names, column names, enum values, foreign-key relationships, and
 *  index notes live here.  Import from this file everywhere — never hardcode
 *  table/column strings directly in query code.
 *
 *  Matching SQL definitions: supabase/migrations/
 *  Supabase project:         https://xyjgztlkcqauumxyjflt.supabase.co
 *
 * ────────────────────────────────────────────────────────────────────────────
 *  TABLE MAP
 * ────────────────────────────────────────────────────────────────────────────
 *
 *  auth.users (managed by Supabase Auth)
 *      │ id ──────────────────────────────────────────────────────────────┐
 *      │                                                                  │
 *  public.users                                                           │
 *      │ id (FK → auth.users.id)  ◄──────────────────────────────────────┘
 *      │ username, email, language, age, terms_accepted
 *      │ elo_rating, debates_won, debates_total
 *      │ avatar_url, created_at, updated_at
 *      │
 *      ├──── matches.user_agree_id
 *      ├──── matches.user_disagree_id
 *      ├──── matches.winner_id
 *      ├──── ratings.rater_id
 *      ├──── ratings.rated_id
 *      └──── matchmaking_queue.user_id
 *
 *  public.categories
 *      │ id, slug, name, icon, sort_order, is_active, created_at
 *      │
 *      ├──── statements.category_id
 *      └──── matches.category_id
 *
 *  public.statements
 *      │ id, category_id (FK), text
 *      │ agree_count, disagree_count, is_active
 *      │ created_at, updated_at
 *      │
 *      ├──── matches.statement_id
 *      └──── matchmaking_queue.statement_id
 *
 *  public.matches
 *      │ id, statement_id (FK), statement_text (denorm), category_id (FK)
 *      │ room_name (LiveKit room key), status
 *      │ user_agree_id (FK), user_disagree_id (FK), winner_id (FK)
 *      │ discussion_mode ('structured'|'open'), current_phase, current_speaker (FK)
 *      │ user_agree_speaking_seconds, user_disagree_speaking_seconds
 *      │ is_custom (bool) — invite-link match with a user-written title and no
 *      │   stance; user_agree_id/user_disagree_id are reused as host/guest slots
 *      │ guest_name, guest_token — set instead of user_disagree_id when
 *      │   whoever opens the invite link joins without a Parleyz account
 *      │ started_at, ended_at, duration_seconds, created_at
 *      │
 *      ├──── ratings.match_id
 *      ├──── matchmaking_queue.match_id
 *      └──── connection_requests.match_id
 *
 *  public.ratings
 *      │ id, match_id (FK), rater_id (FK), rated_id (FK)
 *      │ skill (1-5), respectfulness (1-5), created_at
 *      │ UNIQUE (match_id, rater_id)
 *
 *  public.matchmaking_queue
 *      │ id, user_id (FK), statement_id (FK), stance, language, status
 *      │ match_id (FK, set when matched), created_at, matched_at, last_seen_at
 *      │ UNIQUE (user_id, statement_id)
 *
 *  public.connection_requests
 *      │ id, sender_id (FK), receiver_id (FK), match_id (FK)
 *      │ status ('pending'|'accepted'|'declined'), created_at
 *      │ UNIQUE (sender_id, receiver_id, match_id)
 *
 * ────────────────────────────────────────────────────────────────────────────
 *  INDEXES (see migration 20260706000008_indexes.sql)
 * ────────────────────────────────────────────────────────────────────────────
 *
 *  users:                email, username
 *  statements:            category_id, (category_id WHERE is_active)
 *  matches:               room_name (UNIQUE), user_agree_id, user_disagree_id,
 *                         statement_id, (status WHERE 'waiting'|'active')
 *  ratings:               match_id, rater_id, rated_id
 *  matchmaking_queue:     (statement_id, stance WHERE status='waiting'), user_id
 *  connection_requests:   receiver_id
 *
 * ════════════════════════════════════════════════════════════════════════════
 */

// ── Table names ───────────────────────────────────────────────────────────────

export const TABLES = Object.freeze({
  USERS:               'users',
  CATEGORIES:          'categories',
  STATEMENTS:          'statements',
  MATCHES:             'matches',
  RATINGS:             'ratings',
  MATCHMAKING_QUEUE:   'matchmaking_queue',
  CONNECTION_REQUESTS: 'connection_requests',
});

// ── Column names (grouped by table) ──────────────────────────────────────────

export const COL = Object.freeze({
  USERS: Object.freeze({
    ID:            'id',
    USERNAME:      'username',
    EMAIL:         'email',
    LANGUAGE:      'language',
    AGE:           'age',
    ELO_RATING:    'elo_rating',
    DEBATES_WON:   'debates_won',
    DEBATES_TOTAL: 'debates_total',
    AVATAR_URL:    'avatar_url',
    TERMS_ACCEPTED: 'terms_accepted',
    CREATED_AT:    'created_at',
    UPDATED_AT:    'updated_at',
  }),

  CATEGORIES: Object.freeze({
    ID:         'id',
    SLUG:       'slug',
    NAME:       'name',
    ICON:       'icon',
    SORT_ORDER: 'sort_order',
    IS_ACTIVE:  'is_active',
    CREATED_AT: 'created_at',
  }),

  STATEMENTS: Object.freeze({
    ID:             'id',
    CATEGORY_ID:    'category_id',
    TEXT:           'text',
    AGREE_COUNT:    'agree_count',
    DISAGREE_COUNT: 'disagree_count',
    IS_ACTIVE:      'is_active',
    CREATED_AT:     'created_at',
    UPDATED_AT:     'updated_at',
  }),

  MATCHES: Object.freeze({
    ID:                              'id',
    STATEMENT_ID:                    'statement_id',
    STATEMENT_TEXT:                  'statement_text',
    CATEGORY_ID:                     'category_id',
    ROOM_NAME:                       'room_name',
    USER_AGREE_ID:                   'user_agree_id',
    USER_DISAGREE_ID:                'user_disagree_id',
    STATUS:                          'status',
    WINNER_ID:                       'winner_id',
    DISCUSSION_MODE:                 'discussion_mode',
    CURRENT_PHASE:                   'current_phase',
    CURRENT_SPEAKER:                 'current_speaker',
    USER_AGREE_SPEAKING_SECONDS:     'user_agree_speaking_seconds',
    USER_DISAGREE_SPEAKING_SECONDS:  'user_disagree_speaking_seconds',
    IS_CUSTOM:                       'is_custom',
    GUEST_NAME:                      'guest_name',
    GUEST_TOKEN:                     'guest_token',
    STARTED_AT:                      'started_at',
    ENDED_AT:                        'ended_at',
    DURATION_SECONDS:                'duration_seconds',
    CREATED_AT:                      'created_at',
  }),

  RATINGS: Object.freeze({
    ID:             'id',
    MATCH_ID:       'match_id',
    RATER_ID:       'rater_id',
    RATED_ID:       'rated_id',
    SKILL:          'skill',
    RESPECTFULNESS: 'respectfulness',
    CREATED_AT:     'created_at',
  }),

  MATCHMAKING_QUEUE: Object.freeze({
    ID:            'id',
    USER_ID:       'user_id',
    STATEMENT_ID:  'statement_id',
    STANCE:        'stance',
    LANGUAGE:      'language',
    STATUS:        'status',
    MATCH_ID:      'match_id',
    CREATED_AT:    'created_at',
    MATCHED_AT:    'matched_at',
    LAST_SEEN_AT:  'last_seen_at',
  }),

  CONNECTION_REQUESTS: Object.freeze({
    ID:          'id',
    SENDER_ID:   'sender_id',
    RECEIVER_ID: 'receiver_id',
    MATCH_ID:    'match_id',
    STATUS:      'status',
    CREATED_AT:  'created_at',
  }),
});

// ── Enum values ───────────────────────────────────────────────────────────────

export const MATCH_STATUS = Object.freeze({
  WAITING:   'waiting',
  ACTIVE:    'active',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

export const QUEUE_STATUS = Object.freeze({
  WAITING:   'waiting',
  MATCHED:   'matched',
  CANCELLED: 'cancelled',
});

export const STANCE = Object.freeze({
  AGREE:    'agree',
  DISAGREE: 'disagree',
});

export const DISCUSSION_MODE = Object.freeze({
  STRUCTURED: 'structured',
  OPEN:       'open',
});

export const CONNECTION_REQUEST_STATUS = Object.freeze({
  PENDING:  'pending',
  ACCEPTED: 'accepted',
  DECLINED: 'declined',
});

export const LANGUAGE = Object.freeze({
  ENGLISH:    'English',
  SPANISH:    'Spanish',
  FRENCH:     'French',
  GERMAN:     'German',
  PORTUGUESE: 'Portuguese',
  ARABIC:     'Arabic',
  HINDI:      'Hindi',
  MANDARIN:   'Mandarin',
});

// ── Deterministic category seed IDs (must match migration 20260706000010) ────
// Use these when you need to reference a category by ID in code/tests
// without an extra SELECT.

export const CATEGORY_IDS = Object.freeze({
  POLITICS:   '11111111-0000-0000-0000-000000000001',
  ECONOMICS:  '11111111-0000-0000-0000-000000000002',
  TECHNOLOGY: '11111111-0000-0000-0000-000000000003',
  PHILOSOPHY: '11111111-0000-0000-0000-000000000004',
  SPORTS:     '11111111-0000-0000-0000-000000000005',
  THEOLOGY:   '11111111-0000-0000-0000-000000000006',
});

// ── Foreign-key relationships (documentation only) ───────────────────────────

export const FK = Object.freeze({
  USERS_AUTH:               { from: 'users.id',                      to: 'auth.users.id' },
  STATEMENTS_CATEGORY:      { from: 'statements.category_id',        to: 'categories.id' },
  MATCHES_STATEMENT:        { from: 'matches.statement_id',          to: 'statements.id' },
  MATCHES_CATEGORY:         { from: 'matches.category_id',           to: 'categories.id' },
  MATCHES_USER_AGREE:       { from: 'matches.user_agree_id',         to: 'users.id' },
  MATCHES_USER_DISAGREE:    { from: 'matches.user_disagree_id',      to: 'users.id' },
  MATCHES_WINNER:           { from: 'matches.winner_id',             to: 'users.id' },
  RATINGS_MATCH:            { from: 'ratings.match_id',              to: 'matches.id' },
  RATINGS_RATER:            { from: 'ratings.rater_id',              to: 'users.id' },
  RATINGS_RATED:            { from: 'ratings.rated_id',              to: 'users.id' },
  QUEUE_USER:               { from: 'matchmaking_queue.user_id',     to: 'users.id' },
  QUEUE_STATEMENT:          { from: 'matchmaking_queue.statement_id',to: 'statements.id' },
  QUEUE_MATCH:              { from: 'matchmaking_queue.match_id',    to: 'matches.id' },
  MATCHES_CURRENT_SPEAKER:  { from: 'matches.current_speaker',       to: 'users.id' },
  CONN_REQ_SENDER:          { from: 'connection_requests.sender_id', to: 'users.id' },
  CONN_REQ_RECEIVER:        { from: 'connection_requests.receiver_id', to: 'users.id' },
  CONN_REQ_MATCH:           { from: 'connection_requests.match_id',  to: 'matches.id' },
});

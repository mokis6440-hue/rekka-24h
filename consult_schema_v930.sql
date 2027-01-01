-- ══ 250번 고객 상담 음성·대화 자체 DB — Cloudflare D1 스키마 (v930) ══════════════
-- 적용(배포 승인 후): wrangler d1 execute rekka-consult --file=consult_schema_v930.sql
-- 바인딩 이름: CONSULT_DB (D1) · CONSULT_R2 (R2 버킷 rekka-consult-audio)

CREATE TABLE IF NOT EXISTS consultations (
  id          TEXT PRIMARY KEY,          -- 'c' + 시각36 + 난수
  owner       TEXT NOT NULL,             -- 앱이 만든 128비트 비밀값의 SHA-256(64 hex) · 전화번호 원문 0
  created_at  INTEGER NOT NULL,          -- UTC ms
  ended_at    INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  turns       INTEGER NOT NULL DEFAULT 0,
  chars       INTEGER NOT NULL DEFAULT 0,
  audio_key   TEXT,                      -- R2 키: consult/{owner8}/{YYYYMMDD}/{id}.webm
  audio_bytes INTEGER NOT NULL DEFAULT 0,
  audio_mime  TEXT,
  summary     TEXT NOT NULL DEFAULT '',  -- 자동 요약(규칙 · 비용 0) 또는 앱 제공 요약(마스킹)
  topic       TEXT NOT NULL DEFAULT '',  -- 견인 · 요금 · 사고 · 보험 · 배터리 · 타이어 · 정비 · 서류 · 일반
  keywords    TEXT NOT NULL DEFAULT '[]',-- JSON 문자열 배열(최대 8)
  consent     INTEGER NOT NULL DEFAULT 1, -- 녹음 고지 동의(1 필수)
  consent_at  INTEGER NOT NULL DEFAULT 0,
  source      TEXT NOT NULL DEFAULT 'voice', -- voice | text
  client_ver  TEXT NOT NULL DEFAULT '',
  deleted     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_consult_owner_time ON consultations(owner, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_consult_owner_day  ON consultations(owner, created_at);

CREATE TABLE IF NOT EXISTS consult_turns (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  consult_id TEXT NOT NULL,
  owner      TEXT NOT NULL,
  seq        INTEGER NOT NULL,           -- 1..200 (상담 1건 최대 200마디)
  role       TEXT NOT NULL,              -- 'u' 나 · 'a' 레키
  text       TEXT NOT NULL,              -- 마스킹된 전사(최대 600자)
  ts         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS ix_turn_consult ON consult_turns(consult_id, seq);
CREATE INDEX IF NOT EXISTS ix_turn_owner   ON consult_turns(owner);

-- 검색은 owner 로 묶은 LIKE(요약·키워드·주제·전사) 로 시작한다.
-- (D1 FTS5 는 선택 — 10만 마디를 넘으면 consult_turns_fts 로 옮긴다.)

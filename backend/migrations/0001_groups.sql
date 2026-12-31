-- Run once on a new D1 database. Apply as a migration, never from the browser.
CREATE TABLE accounts (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 google_subject TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 40),
 points INTEGER NOT NULL DEFAULT 0,
 received INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE sessions (
 digest TEXT PRIMARY KEY,
 account INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
 expires INTEGER NOT NULL
);
CREATE INDEX session_expiry ON sessions(expires);
CREATE TABLE teams (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 48),
 owner INTEGER NOT NULL REFERENCES accounts(id)
);
CREATE TABLE members (
 team INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
 account INTEGER NOT NULL REFERENCES accounts(id),
 PRIMARY KEY(team,account)
);
CREATE INDEX membership ON members(account,team);
CREATE TRIGGER creator_joins AFTER INSERT ON teams BEGIN
 INSERT INTO members(team,account) VALUES(NEW.id,NEW.owner);
END;
CREATE TABLE invitations (
 team INTEGER PRIMARY KEY REFERENCES teams(id) ON DELETE CASCADE,
 digest TEXT NOT NULL UNIQUE,
 expires INTEGER NOT NULL,
 claimed_by INTEGER REFERENCES accounts(id)
);
CREATE TRIGGER redeem AFTER UPDATE OF claimed_by ON invitations
WHEN OLD.claimed_by IS NULL AND NEW.claimed_by IS NOT NULL BEGIN
 INSERT INTO members(team,account) VALUES(NEW.team,NEW.claimed_by);
END;
CREATE TABLE favors (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 team INTEGER NOT NULL REFERENCES teams(id),
 owner INTEGER NOT NULL REFERENCES accounts(id),
 helper INTEGER REFERENCES accounts(id),
 job INTEGER NOT NULL CHECK(job BETWEEN 0 AND 3),
 detail INTEGER NOT NULL CHECK(detail BETWEEN 0 AND 2),
 label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 95),
 lat REAL NOT NULL CHECK(lat BETWEEN -85.05112878 AND 85.05112878),
 lng REAL NOT NULL CHECK(lng BETWEEN -180 AND 180),
 urgent INTEGER NOT NULL DEFAULT 0,
 receipt INTEGER NOT NULL DEFAULT 0,
 form INTEGER NOT NULL DEFAULT 0,
 created INTEGER NOT NULL,
 completed INTEGER,
 CHECK(helper IS NULL OR helper<>owner),
 CHECK(completed IS NULL OR helper IS NOT NULL)
);
CREATE INDEX team_feed ON favors(team,id);
CREATE TRIGGER credit_once AFTER UPDATE OF completed ON favors
WHEN OLD.completed IS NULL AND NEW.completed IS NOT NULL BEGIN
 UPDATE accounts SET points=points+1 WHERE id=NEW.helper;
 UPDATE accounts SET received=received+1 WHERE id=NEW.owner;
END;

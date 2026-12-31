-- Existing accounts remain private. A preference alone never publishes GPS.
ALTER TABLE accounts ADD COLUMN handle TEXT;
CREATE UNIQUE INDEX unique_handle ON accounts(handle COLLATE NOCASE);
ALTER TABLE accounts ADD COLUMN default_mode TEXT NOT NULL DEFAULT 'ghost' CHECK(default_mode IN ('ghost','everyone','custom'));
ALTER TABLE accounts ADD COLUMN proximity INTEGER NOT NULL DEFAULT 0;
ALTER TABLE accounts ADD COLUMN requests INTEGER NOT NULL DEFAULT 0;
ALTER TABLE accounts ADD COLUMN radius INTEGER NOT NULL DEFAULT 500 CHECK(radius BETWEEN 100 AND 2000);
ALTER TABLE accounts ADD COLUMN photo_rev INTEGER NOT NULL DEFAULT 0;
CREATE TABLE photos(
 account INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
 jpeg TEXT NOT NULL CHECK(length(jpeg)<=24576)
);
ALTER TABLE members ADD COLUMN visibility TEXT NOT NULL DEFAULT 'ghost' CHECK(visibility IN ('ghost','everyone','custom'));
CREATE TRIGGER visibility_default AFTER INSERT ON members BEGIN
 UPDATE members SET visibility=(SELECT default_mode FROM accounts WHERE id=NEW.account)
 WHERE team=NEW.team AND account=NEW.account;
END;
CREATE TABLE viewers(
 team INTEGER NOT NULL, sender INTEGER NOT NULL, viewer INTEGER NOT NULL,
 PRIMARY KEY(team,sender,viewer), CHECK(sender<>viewer),
 FOREIGN KEY(team,sender) REFERENCES members(team,account) ON DELETE CASCADE,
 FOREIGN KEY(team,viewer) REFERENCES members(team,account) ON DELETE CASCADE
);
CREATE INDEX viewing ON viewers(viewer,team);
-- One expiring foreground broadcast per sender. A stop invalidates in-flight sends.
CREATE TABLE broadcasts(
 sender INTEGER PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
 stream TEXT NOT NULL, lat REAL, lng REAL, updated INTEGER NOT NULL, expires INTEGER NOT NULL
);
CREATE INDEX expiry ON broadcasts(expires);
CREATE TRIGGER visibility_reset AFTER UPDATE OF visibility ON members BEGIN
 DELETE FROM viewers WHERE team=NEW.team AND sender=NEW.account;
 DELETE FROM broadcasts WHERE sender=NEW.account;
END;
CREATE TRIGGER member_gone AFTER DELETE ON members BEGIN
 DELETE FROM broadcasts WHERE sender=OLD.account;
END;

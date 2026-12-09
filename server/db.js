const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const dbPath = path.resolve(__dirname, 'database.sqlite');
const schemaPath = path.resolve(__dirname, 'schema.sql');

let resolveInit;
const initPromise = new Promise((resolve) => {
    resolveInit = resolve;
});

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        db.run('PRAGMA foreign_keys = ON;', (err) => {
            if (err) console.error('Error enabling foreign keys', err);
        });

        const schema = fs.readFileSync(schemaPath, 'utf8');
        db.exec(schema, (err) => {
            if (err) {
                console.error('Error executing schema', err.message);
            } else {
                console.log('Database schema successfully initialized.');
            }

            // Ensure non-breaking column migrations for existing databases
            const migrations = [
                'ALTER TABLE team_members ADD COLUMN college_name TEXT',
                'ALTER TABLE team_members ADD COLUMN phone TEXT',
                'ALTER TABLE team_members ADD COLUMN department TEXT',
                'ALTER TABLE team_members ADD COLUMN email TEXT',
                'ALTER TABLE team_members ADD COLUMN country_code TEXT',
                'ALTER TABLE hackathons ADD COLUMN instructions TEXT',
                'ALTER TABLE hackathons ADD COLUMN registration_deadline DATETIME',
                'ALTER TABLE hackathons ADD COLUMN marks_visible INTEGER NOT NULL DEFAULT 0',
                'ALTER TABLE hackathons ADD COLUMN feedback_visible INTEGER NOT NULL DEFAULT 1',
                'ALTER TABLE hackathons ADD COLUMN phase_scores_visible INTEGER NOT NULL DEFAULT 0',
                "ALTER TABLE phases ADD COLUMN slot_type TEXT NOT NULL DEFAULT 'submission_phase'",
                'ALTER TABLE phases ADD COLUMN assigned_jury_ids TEXT',
                'ALTER TABLE hackathons ADD COLUMN communication_url TEXT',
                "ALTER TABLE hackathons ADD COLUMN communication_label TEXT DEFAULT 'Join Hackathon Discord'",
                'ALTER TABLE hackathons ADD COLUMN resources_json TEXT',
                'ALTER TABLE teams ADD COLUMN manual_score REAL',
                'ALTER TABLE teams ADD COLUMN manual_rank INTEGER',
                'ALTER TABLE teams ADD COLUMN admin_adjustment_note TEXT'
            ];

            let pending = migrations.length;
            migrations.forEach(sql => {
                db.run(sql, () => {
                    pending--;
                    if (pending === 0) resolveInit();
                });
            });
        });
    }
});

db.initPromise = initPromise;


// Helper for promise-based queries
db.query = function (sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

db.execute = function (sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this); // { lastID, changes }
        });
    });
};

db.getOne = function (sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
};

module.exports = db;

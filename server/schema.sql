-- SQLite Schema equivalent to Supabase Postgres

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_roles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL, -- Enum: 'admin', 'jury', 'student'
    approved INTEGER NOT NULL DEFAULT 0, -- 0=false, 1=true
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, role),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS hackathons (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    start_date DATETIME,
    end_date DATETIME,
    is_active INTEGER NOT NULL DEFAULT 1,
    winner_count INTEGER NOT NULL DEFAULT 3,
    leaderboard_published INTEGER NOT NULL DEFAULT 0,
    results_locked INTEGER NOT NULL DEFAULT 0,
    timer_enabled INTEGER NOT NULL DEFAULT 1,
    max_team_size INTEGER NOT NULL DEFAULT 4,
    instructions TEXT,
    registration_deadline DATETIME,
    marks_visible INTEGER NOT NULL DEFAULT 0,
    feedback_visible INTEGER NOT NULL DEFAULT 1,
    phase_scores_visible INTEGER NOT NULL DEFAULT 0,
    communication_url TEXT,
    communication_label TEXT DEFAULT 'Join Hackathon Discord',
    resources_json TEXT,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS domains (
    id TEXT PRIMARY KEY,
    hackathon_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    evaluation_schema TEXT, -- JSON string storing custom criteria [{name, max_score}]
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS teams (
    id TEXT PRIMARY KEY,
    hackathon_id TEXT NOT NULL,
    domain_id TEXT,
    name TEXT NOT NULL,
    manual_score REAL,
    manual_rank INTEGER,
    admin_adjustment_note TEXT,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE,
    FOREIGN KEY(domain_id) REFERENCES domains(id) ON DELETE SET NULL,
    FOREIGN KEY(created_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS team_members (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    is_leader INTEGER NOT NULL DEFAULT 0,
    college_name TEXT,
    phone TEXT,
    department TEXT,
    email TEXT,
    country_code TEXT,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (team_id, user_id),
    FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS phases (
    id TEXT PRIMARY KEY,
    hackathon_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    max_marks INTEGER NOT NULL DEFAULT 100,
    start_date DATETIME,
    end_date DATETIME,
    timer_enabled INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    task_schema TEXT, -- JSON string storing required submission fields [{label, type, required}]
    slot_type TEXT NOT NULL DEFAULT 'submission_phase', -- 'ceremony' | 'submission_phase' | 'mentoring' | 'evaluation' | 'break'
    assigned_jury_ids TEXT, -- JSON array of jury user_ids assigned to this slot
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL,
    phase_id TEXT NOT NULL,
    submission_data TEXT, -- JSON string storing all the dynamic input values
    status TEXT NOT NULL DEFAULT 'draft',
    submitted_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (team_id, phase_id),
    FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY(phase_id) REFERENCES phases(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS evaluations (
    id TEXT PRIMARY KEY,
    submission_id TEXT NOT NULL,
    jury_user_id TEXT NOT NULL,
    phase_id TEXT NOT NULL,
    scores_json TEXT, -- JSON string storing actual scores {"criterionName": score}
    total_score INTEGER NOT NULL DEFAULT 0,
    feedback TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (submission_id, jury_user_id),
    FOREIGN KEY(submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
    FOREIGN KEY(jury_user_id) REFERENCES users(id),
    FOREIGN KEY(phase_id) REFERENCES phases(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'info',
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS jury_assignments (
    id TEXT PRIMARY KEY,
    hackathon_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    domain_id TEXT NOT NULL,
    team_start_range INTEGER,
    team_end_range INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, domain_id),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(domain_id) REFERENCES domains(id) ON DELETE CASCADE,
    FOREIGN KEY(hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE
);

-- Missing tables from other migrations
CREATE TABLE IF NOT EXISTS team_invites (
    id TEXT PRIMARY KEY,
    team_id TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    max_uses INTEGER NOT NULL DEFAULT 1,
    uses INTEGER NOT NULL DEFAULT 0,
    expires_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by TEXT,
    FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE,
    FOREIGN KEY(created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS hackathon_join_requests (
    id TEXT PRIMARY KEY,
    hackathon_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    rejection_reason TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(hackathon_id, user_id),
    FOREIGN KEY(hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS phase_tasks (
    id TEXT PRIMARY KEY,
    phase_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    task_type TEXT NOT NULL, -- 'document', 'code', 'video', 'link'
    is_required INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(phase_id) REFERENCES phases(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS task_submissions (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    team_id TEXT NOT NULL,
    content_url TEXT,
    content_text TEXT,
    status TEXT NOT NULL DEFAULT 'submitted',
    submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(task_id, team_id),
    FOREIGN KEY(task_id) REFERENCES phase_tasks(id) ON DELETE CASCADE,
    FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE
);

-- Direct team-to-jury assignment (replaces range-based system)
CREATE TABLE IF NOT EXISTS team_jury_assignments (
    id TEXT PRIMARY KEY,
    hackathon_id TEXT NOT NULL,
    jury_user_id TEXT NOT NULL,
    team_id TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(jury_user_id, team_id),
    FOREIGN KEY(hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE,
    FOREIGN KEY(jury_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(team_id) REFERENCES teams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS password_resets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS college_hackathon_requests (
    id TEXT PRIMARY KEY,
    college_name TEXT NOT NULL,
    contact_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    proposed_title TEXT NOT NULL,
    preferred_date DATETIME,
    expected_participants INTEGER DEFAULT 100,
    domains_interest TEXT,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'contacted', 'rejected'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

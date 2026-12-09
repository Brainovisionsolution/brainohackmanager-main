import fs from 'fs';
import assert from 'assert';

const BASE = 'http://localhost:3000/api';

async function api(path, options = {}, token = null) {
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };
    const res = await fetch(`${BASE}${path}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
}

async function testBackend() {
    const logFile = './test_results.log';
    const logs = [];
    const createdUserIds = [];
    let createdHackathonId = null;

    function log(msg) {
        console.log(msg);
        logs.push(msg);
    }

    try {
        log('=== Running End-to-End SQL Backend Verification ===');

        // 1. Health & Public Timer
        const health = await api('/health');
        assert.strictEqual(health.status, 200);
        assert.strictEqual(health.data.status, 'ok');
        log(`1. Health Check OK (SQLite ${health.data.version})`);

        const timer = await api('/public/timer');
        assert.strictEqual(timer.status, 200);
        log(`2. Public Timer OK (Active hackathon: ${timer.data.hackathon?.name || 'none'})`);

        // 2. Admin Login
        const adminLogin = await api('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: 'it@brainovision.in', password: 'Admin@1234' }),
        });
        assert.strictEqual(adminLogin.status, 200);
        assert.ok(adminLogin.data.token);
        const adminToken = adminLogin.data.token;
        log(`3. Admin Login OK (${adminLogin.data.user.email})`);

        // 3. Register temp student 1, student 2, student 3, and temp jury
        const suffix = Date.now();
        const s1 = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email: `stu1_${suffix}@test.com`, password: 'Password123', full_name: 'Stu One', role: 'student' }),
        });
        assert.strictEqual(s1.status, 201);
        createdUserIds.push(s1.data.user.id);

        const s2 = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email: `stu2_${suffix}@test.com`, password: 'Password123', full_name: 'Stu Two', role: 'student' }),
        });
        assert.strictEqual(s2.status, 201);
        createdUserIds.push(s2.data.user.id);

        const s3 = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email: `stu3_${suffix}@test.com`, password: 'Password123', full_name: 'Stu Three', role: 'student' }),
        });
        assert.strictEqual(s3.status, 201);
        createdUserIds.push(s3.data.user.id);

        const jury = await api('/auth/register', {
            method: 'POST',
            body: JSON.stringify({ email: `jury_${suffix}@test.com`, password: 'Password123', full_name: 'Temp Jury', role: 'jury' }),
        });
        assert.strictEqual(jury.status, 201);
        assert.strictEqual(jury.data.user.approved, 0);
        createdUserIds.push(jury.data.user.id);
        log('4. Student & Jury Registration OK (jury starts unapproved)');

        // 4. Security Checks: Student blocked from admin endpoints; unapproved jury blocked from jury endpoints
        const stuAdminAttempt = await api('/admin/users', {}, s1.data.token);
        assert.strictEqual(stuAdminAttempt.status, 403);

        const unapprovedJuryAttempt = await api('/my-assigned-teams', {}, jury.data.token);
        assert.strictEqual(unapprovedJuryAttempt.status, 403);
        log('5. Security Guardrails OK (student blocked from admin, unapproved jury blocked from jury routes)');

        // 5. Admin approves jury
        const approveJury = await api(`/admin/users/${jury.data.user.id}/approve`, { method: 'PUT' }, adminToken);
        assert.strictEqual(approveJury.status, 200);
        const approvedJuryList = await api('/users/jury/approved', {}, adminToken);
        assert.ok(approvedJuryList.data.some((j) => j.user_id === jury.data.user.id));
        const approvedJuryAccess = await api('/my-assigned-teams', {}, jury.data.token);
        assert.strictEqual(approvedJuryAccess.status, 200);
        log('6. Admin Jury Approval & Access Grant OK');

        // 6. Create temp Hackathon, Domain, Active Phase
        const hack = await api('/hackathons', {
            method: 'POST',
            body: JSON.stringify({
                name: `Audit Hack ${suffix}`,
                max_team_size: 2,
                winner_count: 3,
                phases: [{ name: 'Round 1', max_marks: 100 }],
            }),
        }, adminToken);
        assert.strictEqual(hack.status, 200);
        createdHackathonId = hack.data.id;

        const dom = await api('/domains', {
            method: 'POST',
            body: JSON.stringify({ name: 'AI Track', hackathon_id: createdHackathonId }),
        }, adminToken);
        assert.strictEqual(dom.status, 200);

        const phases = await api(`/phases?hackathon_id=${createdHackathonId}`, {}, adminToken);
        assert.strictEqual(phases.data.length, 1);
        const phaseId = phases.data[0].id;

        const activatePhase = await api(`/phases/${phaseId}`, {
            method: 'PUT',
            body: JSON.stringify({ is_active: true }),
        }, adminToken);
        assert.strictEqual(activatePhase.status, 200);
        log('7. Hackathon, Domain, and Active Phase Creation OK');

        // 7. Join Request -> Pending Team Block -> Approval -> Team Create -> Invite -> Size Limit
        const reqJoin = await api('/join-requests', {
            method: 'POST',
            body: JSON.stringify({ hackathon_id: createdHackathonId }),
        }, s1.data.token);
        assert.strictEqual(reqJoin.status, 200);

        const pendingTeamAttempt = await api('/teams', {
            method: 'POST',
            body: JSON.stringify({ name: 'Early Team', hackathon_id: createdHackathonId, domain_id: dom.data.id }),
        }, s1.data.token);
        assert.strictEqual(pendingTeamAttempt.status, 403);

        const approveReq = await api(`/join-requests/${reqJoin.data.id}`, {
            method: 'PUT',
            body: JSON.stringify({ status: 'approved' }),
        }, adminToken);
        assert.strictEqual(approveReq.status, 200);

        const createTeam = await api('/teams', {
            method: 'POST',
            body: JSON.stringify({ name: 'Audit Team', hackathon_id: createdHackathonId, domain_id: dom.data.id }),
        }, s1.data.token);
        assert.strictEqual(createTeam.status, 201);
        const teamId = createTeam.data.id;

        const invite = await api('/team-invites', {
            method: 'POST',
            body: JSON.stringify({ team_id: teamId }),
        }, s1.data.token);
        assert.strictEqual(invite.status, 200);

        const s2Join = await api('/teams/join', {
            method: 'POST',
            body: JSON.stringify({
                team_id: teamId,
                invite_token: invite.data.token,
                college_name: 'Test College',
                phone: '9999999999',
                department: 'CSE',
                email: `stu2_${suffix}@test.com`,
                country_code: '+91',
            }),
        }, s2.data.token);
        assert.strictEqual(s2Join.status, 200);

        const s3FullAttempt = await api('/teams/join', {
            method: 'POST',
            body: JSON.stringify({
                team_id: teamId,
                invite_token: invite.data.token,
                college_name: 'Test College',
                phone: '8888888888',
                department: 'CSE',
                email: `stu3_${suffix}@test.com`,
                country_code: '+91',
            }),
        }, s3.data.token);
        assert.strictEqual(s3FullAttempt.status, 400);
        log('8. Join Request Approval, Team Invite, and Max Team Size Enforcement OK');

        // 8. Submission -> Jury Assign -> Evaluation & Reject -> Resubmit -> Score -> Leaderboard
        const sub = await api('/submissions', {
            method: 'POST',
            body: JSON.stringify({
                team_id: teamId,
                phase_id: phaseId,
                submission_data: { 'Project Title': 'Audit Project' },
            }),
        }, s1.data.token);
        assert.strictEqual(sub.status, 200);

        const assignJury = await api('/team-jury-assignments', {
            method: 'POST',
            body: JSON.stringify({ hackathon_id: createdHackathonId, jury_user_id: jury.data.user.id, team_id: teamId }),
        }, adminToken);
        assert.strictEqual(assignJury.status, 200);

        const rejectEval = await api('/evaluations', {
            method: 'POST',
            body: JSON.stringify({
                submission_id: sub.data.id,
                phase_id: phaseId,
                scores_json: {},
                total_score: 0,
                feedback: 'Missing GitHub URL',
                submission_status: 'rejected',
            }),
        }, jury.data.token);
        assert.strictEqual(rejectEval.status, 200);

        const resubmit = await api(`/submissions/${sub.data.id}`, {
            method: 'PUT',
            body: JSON.stringify({ submission_data: { 'Project Title': 'Audit Project v2' }, status: 'submitted' }),
        }, s1.data.token);
        assert.strictEqual(resubmit.status, 200);

        const scoreEval = await api('/evaluations', {
            method: 'POST',
            body: JSON.stringify({
                submission_id: sub.data.id,
                phase_id: phaseId,
                scores_json: { innovation: 22, technical: 23, feasibility: 20, presentation: 25 },
                total_score: 90,
                feedback: 'Great improvement!',
                submission_status: 'submitted',
            }),
        }, jury.data.token);
        assert.strictEqual(scoreEval.status, 200);

        // Unpublished leaderboard hidden from students
        const hiddenLb = await api(`/leaderboard?hackathon_id=${createdHackathonId}`, {}, s1.data.token);
        assert.strictEqual(hiddenLb.data.length, 0);

        // Publish leaderboard with marks & phase scores visible
        await api(`/hackathons/${createdHackathonId}`, {
            method: 'PUT',
            body: JSON.stringify({ leaderboard_published: true, marks_visible: true, phase_scores_visible: true }),
        }, adminToken);

        const pubLb = await api(`/leaderboard?hackathon_id=${createdHackathonId}`, {}, s1.data.token);
        assert.strictEqual(pubLb.data.length, 1);
        assert.strictEqual(pubLb.data[0].avg_score, 90);
        assert.strictEqual(pubLb.data[0].phase_scores.length, 1);
        log('9. Submission, Rejection/Resubmit, Evaluation, and Leaderboard Visibility OK');

        log('SUCCESS: All end-to-end backend tests passed!');
    } finally {
        // Clean up temporary test records
        try {
            const adminLogin = await api('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email: 'it@brainovision.in', password: 'Admin@1234' }),
            });
            const adminToken = adminLogin.data?.token;
            if (adminToken) {
                if (createdHackathonId) await api(`/hackathons/${createdHackathonId}`, { method: 'DELETE' }, adminToken);
                for (const uid of createdUserIds) {
                    await api(`/admin/users/${uid}`, { method: 'DELETE' }, adminToken);
                }
                log('10. Cleanup of temporary test data OK');
            }
        } catch (cleanupErr) {
            log(`Cleanup warning: ${cleanupErr.message}`);
        }
        fs.writeFileSync(logFile, logs.join('\n'), 'utf8');
    }
}

testBackend().catch((e) => {
    console.error('TEST FAILED:', e);
    process.exit(1);
});

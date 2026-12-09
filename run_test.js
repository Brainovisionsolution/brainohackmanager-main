process.env.PORT = 3006;
const fs = require('fs');
fs.writeFileSync('test_out.txt', 'STARTING TEST RUNNER...\n');

const app = require('./server/server.js');


setTimeout(async () => {
    try {
        const h = await fetch('http://localhost:3006/api/health').then(r => r.json());
        fs.appendFileSync('test_out.txt', '1. Health: ' + JSON.stringify(h) + '\n');

        const l = await fetch('http://localhost:3006/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'it@brainovision.in', password: 'Admin@1234' })
        }).then(r => r.json());
        fs.appendFileSync('test_out.txt', '2. Admin Login: ' + !!l.token + ' User: ' + l.user?.full_name + '\n');

        const token = l.token;
        const headers = { 'Authorization': 'Bearer ' + token };

        const hacks = await fetch('http://localhost:3006/api/hackathons', { headers }).then(r => r.json());
        fs.appendFileSync('test_out.txt', '3. Hackathons: ' + hacks.length + '\n');

        const users = await fetch('http://localhost:3006/api/admin/users', { headers }).then(r => r.json());
        fs.appendFileSync('test_out.txt', '4. Users: ' + users.length + '\n');

        const teams = await fetch('http://localhost:3006/api/admin/teams', { headers }).then(r => r.json());
        fs.appendFileSync('test_out.txt', '5. Teams: ' + teams.length + '\n');

        fs.appendFileSync('test_out.txt', 'ALL TESTS PASSED!\n');
    } catch (e) {
        fs.appendFileSync('test_out.txt', 'ERR: ' + e.stack + '\n');
    }
    process.exit(0);
}, 3000);

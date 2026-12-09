const db = require('./db');

async function addColumns() {
    const columns = ['college_name', 'phone', 'department', 'email', 'country_code'];
    for (const col of columns) {
        try {
            await db.execute(`ALTER TABLE team_members ADD COLUMN ${col} TEXT`);
            console.log(`Added column ${col}`);
        } catch (e) {
            console.log(`Column ${col} may already exist or error: ${e.message}`);
        }
    }
}

addColumns();

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const db = require('./db.js');
const { seedAdmin } = require('./seed.js');


const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
const authRoutes = require('./routes/auth.js');
const apiRoutes = require('./routes/api.js');
const storageRoutes = require('./routes/storage.js');

// Basic health check and db verification
app.get('/api/health', async (req, res) => {
    try {
        const result = await db.getOne('SELECT sqlite_version() AS version');
        res.json({ status: 'ok', database: 'SQLite', version: result.version });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.use('/api/auth', authRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api', apiRoutes);


const fs = require('fs');
const distPath = path.join(__dirname, '../dist');
if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.use((req, res, next) => {
        if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
            return next();
        }
        res.sendFile(path.join(distPath, 'index.html'));
    });
}

// Start the SQLite Local Server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    // Wait briefly for DB schema to finish initialising, then seed
    setTimeout(seedAdmin, 1000);
});


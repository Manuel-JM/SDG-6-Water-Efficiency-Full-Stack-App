const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB } = require('./config/db');

// If this link is broken, we will catch it!
let waterRoutes;
try {
    waterRoutes = require('./routes/waterRoutes');
} catch (e) {
    console.log("⚠️ WARNING: Could not find waterRoutes.js file!");
}

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// --- DIAGNOSTIC LOGGER ---
// This will print every single click you make in the browser to the terminal!
app.use((req, res, next) => {
    console.log(`📡 Frontend sent a ${req.method} request to: ${req.url}`);
    next();
});

// --- BULLETPROOF TEST ROUTE ---
// This completely ignores the routes folder just to prove the connection works.
app.post('/api/water/import/test', (req, res) => {
    console.log("✅ THE FRONTEND FOUND THE SERVER!");
    res.json({ message: "Network connection is perfect! File routing is the issue." });
});

if (waterRoutes) {
    app.use('/api/water', waterRoutes);
}

app.get('/', (req, res) => {
    res.json({ message: 'Philippine Water-Use Efficiency API (Apache Cassandra)' });
});

const PORT = process.env.PORT || 3000;
const start = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`🚀 Server fully restarted and running on port ${PORT}`);
    });
};

start();
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const musicRoutes = require('./routes/musicRoutes');
const playlistRoutes = require('./routes/playlistRoutes');
const rateLimiter = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(rateLimiter);

// Serve Static Frontend Assets
app.use(express.static(path.join(__dirname, '../')));

// API Routes
app.use('/api/music', musicRoutes);
app.use('/api/playlists', playlistRoutes);

// Health Check Endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'MUSICO Audio Engine',
        version: '2.0.0',
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

// Centralized Error Handling
app.use(errorHandler);

// Start Server
if (process.env.NODE_ENV !== 'test') {
    app.listen(PORT, () => {
        console.log(`===============================================`);
        console.log(`🎵 MUSICO Full-Stack Server Running on Port ${PORT}`);
        console.log(`🔗 Local URL: http://localhost:${PORT}`);
        console.log(`📊 Health Endpoint: http://localhost:${PORT}/api/health`);
        console.log(`===============================================`);
    });
}

module.exports = app;

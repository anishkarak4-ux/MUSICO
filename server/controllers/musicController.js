const musicService = require('../services/musicService');
const spotifyService = require('../services/spotifyService');
const db = require('../db/database');

exports.search = async (req, res, next) => {
    try {
        const query = req.query.q || '';
        const limit = parseInt(req.query.limit, 10) || 20;

        if (!query.trim()) {
            const trending = await musicService.getTrendingTracks();
            return res.json({ success: true, count: trending.length, data: trending });
        }

        // Try Spotify if configured, otherwise fallback to multi-provider
        let tracks = null;
        if (spotifyService.isConfigured()) {
            tracks = await spotifyService.searchSpotifyTracks(query, limit);
        }

        if (!tracks || tracks.length === 0) {
            tracks = await musicService.searchTracks(query, limit);
        }

        res.json({
            success: true,
            query,
            count: tracks.length,
            data: tracks
        });
    } catch (err) {
        next(err);
    }
};

exports.trending = async (req, res, next) => {
    try {
        const tracks = await musicService.getTrendingTracks();
        res.json({ success: true, count: tracks.length, data: tracks });
    } catch (err) {
        next(err);
    }
};

exports.genres = async (req, res, next) => {
    try {
        const genre = req.params.genre || 'pop';
        const tracks = await musicService.getTracksByGenre(genre);
        res.json({ success: true, genre, count: tracks.length, data: tracks });
    } catch (err) {
        next(err);
    }
};

exports.recordPlay = (req, res) => {
    const track = req.body;
    if (track && track.id) {
        db.recordHistory(track);
    }
    res.json({ success: true });
};

exports.getHistory = (req, res) => {
    const history = db.getHistory();
    res.json({ success: true, count: history.length, data: history });
};

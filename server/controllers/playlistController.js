const db = require('../db/database');

exports.getAllPlaylists = (req, res, next) => {
    try {
        const playlists = db.getPlaylists();
        res.json({ success: true, count: playlists.length, data: playlists });
    } catch (err) {
        next(err);
    }
};

exports.getPlaylistById = (req, res, next) => {
    try {
        const playlist = db.getPlaylistById(req.params.id);
        if (!playlist) {
            return res.status(404).json({ success: false, error: 'Playlist not found' });
        }
        res.json({ success: true, data: playlist });
    } catch (err) {
        next(err);
    }
};

exports.createPlaylist = (req, res, next) => {
    try {
        const { name, description, cover } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ success: false, error: 'Playlist name is required' });
        }
        const created = db.createPlaylist(name, description, cover);
        res.status(201).json({ success: true, data: created });
    } catch (err) {
        next(err);
    }
};

exports.deletePlaylist = (req, res, next) => {
    try {
        const success = db.deletePlaylist(req.params.id);
        if (!success) {
            return res.status(404).json({ success: false, error: 'Playlist not found' });
        }
        res.json({ success: true, message: 'Playlist deleted successfully' });
    } catch (err) {
        next(err);
    }
};

exports.addTrack = (req, res, next) => {
    try {
        const { track } = req.body;
        if (!track || !track.id) {
            return res.status(400).json({ success: false, error: 'Valid track object required' });
        }
        const updated = db.addTrackToPlaylist(req.params.id, track);
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Playlist not found' });
        }
        res.json({ success: true, data: updated });
    } catch (err) {
        next(err);
    }
};

exports.removeTrack = (req, res, next) => {
    try {
        const updated = db.removeTrackFromPlaylist(req.params.id, req.params.trackId);
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Playlist not found' });
        }
        res.json({ success: true, data: updated });
    } catch (err) {
        next(err);
    }
};

exports.getFavorites = (req, res, next) => {
    try {
        const tracks = db.getFavorites();
        res.json({ success: true, count: tracks.length, data: tracks });
    } catch (err) {
        next(err);
    }
};

exports.toggleFavorite = (req, res, next) => {
    try {
        const { track } = req.body;
        if (!track || !track.id) {
            return res.status(400).json({ success: false, error: 'Valid track object required' });
        }
        const result = db.toggleFavorite(track);
        res.json({ success: true, data: result });
    } catch (err) {
        next(err);
    }
};

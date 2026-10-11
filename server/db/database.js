const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DB_DIR, 'musico_store.json');

// Initial seed playlists
const INITIAL_DATA = {
    playlists: [
        {
            id: 'pl_favorites',
            name: 'Liked Songs',
            description: 'Your saved favorite tracks',
            cover: 'https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=400&q=80',
            tracks: [],
            createdAt: new Date().toISOString()
        },
        {
            id: 'pl_chill_lofi',
            name: 'Midnight Lo-Fi & Beats',
            description: 'Relaxing ambient beats for coding and focus',
            cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
            tracks: [
                {
                    id: 'seed_1',
                    title: 'Lofi Study Session',
                    artist: 'Ambient Dreams',
                    album: 'Chilled Vibes Vol. 1',
                    cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
                    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
                    duration: 360,
                    source: 'Curated'
                },
                {
                    id: 'seed_2',
                    title: 'Synthwave Horizon',
                    artist: 'Neon Drive',
                    album: 'Retro Future',
                    cover: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&q=80',
                    audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
                    duration: 423,
                    source: 'Curated'
                }
            ],
            createdAt: new Date().toISOString()
        }
    ],
    history: []
};

class Database {
    constructor() {
        this._ensureDb();
    }

    _ensureDb() {
        if (!fs.existsSync(DB_DIR)) {
            fs.mkdirSync(DB_DIR, { recursive: true });
        }
        if (!fs.existsSync(DB_FILE)) {
            fs.writeFileSync(DB_FILE, JSON.stringify(INITIAL_DATA, null, 2), 'utf-8');
        }
    }

    _read() {
        try {
            this._ensureDb();
            const data = fs.readFileSync(DB_FILE, 'utf-8');
            return JSON.parse(data);
        } catch (err) {
            console.error('Database read error, reinitializing:', err.message);
            return INITIAL_DATA;
        }
    }

    _write(data) {
        try {
            fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
        } catch (err) {
            console.error('Database write error:', err.message);
            throw new Error('Database persistence failure');
        }
    }

    getPlaylists() {
        const db = this._read();
        return db.playlists;
    }

    getPlaylistById(id) {
        const db = this._read();
        return db.playlists.find(p => p.id === id) || null;
    }

    createPlaylist(name, description = '', cover = '') {
        const db = this._read();
        const newPlaylist = {
            id: `pl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            name: name.trim(),
            description: description.trim(),
            cover: cover || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&q=80',
            tracks: [],
            createdAt: new Date().toISOString()
        };
        db.playlists.push(newPlaylist);
        this._write(db);
        return newPlaylist;
    }

    deletePlaylist(id) {
        if (id === 'pl_favorites') {
            throw new Error('Cannot delete default Liked Songs playlist');
        }
        const db = this._read();
        const initialLen = db.playlists.length;
        db.playlists = db.playlists.filter(p => p.id !== id);
        if (db.playlists.length === initialLen) {
            return false;
        }
        this._write(db);
        return true;
    }

    addTrackToPlaylist(playlistId, track) {
        const db = this._read();
        const playlist = db.playlists.find(p => p.id === playlistId);
        if (!playlist) return null;

        // Prevent duplicate track addition
        const exists = playlist.tracks.some(t => t.id === track.id || (t.title === track.title && t.artist === track.artist));
        if (!exists) {
            playlist.tracks.push(track);
            this._write(db);
        }
        return playlist;
    }

    removeTrackFromPlaylist(playlistId, trackId) {
        const db = this._read();
        const playlist = db.playlists.find(p => p.id === playlistId);
        if (!playlist) return null;

        playlist.tracks = playlist.tracks.filter(t => t.id !== trackId);
        this._write(db);
        return playlist;
    }

    toggleFavorite(track) {
        const db = this._read();
        let favPlaylist = db.playlists.find(p => p.id === 'pl_favorites');
        if (!favPlaylist) {
            favPlaylist = { id: 'pl_favorites', name: 'Liked Songs', description: 'Your saved favorite tracks', tracks: [] };
            db.playlists.push(favPlaylist);
        }

        const index = favPlaylist.tracks.findIndex(t => t.id === track.id || (t.title === track.title && t.artist === track.artist));
        let isFavorited = false;
        if (index >= 0) {
            favPlaylist.tracks.splice(index, 1);
            isFavorited = false;
        } else {
            favPlaylist.tracks.push(track);
            isFavorited = true;
        }
        this._write(db);
        return { isFavorited, count: favPlaylist.tracks.length };
    }

    getFavorites() {
        const db = this._read();
        const fav = db.playlists.find(p => p.id === 'pl_favorites');
        return fav ? fav.tracks : [];
    }

    recordHistory(track) {
        const db = this._read();
        db.history = db.history || [];
        db.history.unshift({ ...track, playedAt: new Date().toISOString() });
        // Keep last 50 tracks
        if (db.history.length > 50) {
            db.history = db.history.slice(0, 50);
        }
        this._write(db);
    }

    getHistory() {
        const db = this._read();
        return db.history || [];
    }
}

module.exports = new Database();

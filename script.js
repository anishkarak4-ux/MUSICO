/* ==========================================================================
   MUSICO — Interactive Client Audio Engine & State Manager
   ========================================================================== */

// Configuration & Endpoints
const API_BASE = window.location.origin.includes('5000') || window.location.origin.includes('3000') 
    ? '/api' 
    : 'http://localhost:5000/api';

// Curated Fallback Tracks (used if server is unreachable)
const STATIC_SEED_TRACKS = [
    {
        id: 'seed_1',
        title: 'Starry Night Resonance',
        artist: 'Lofi Chillhop',
        album: 'Midnight Study Sessions',
        cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&q=80',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
        duration: 360,
        genre: 'Lo-Fi'
    },
    {
        id: 'seed_2',
        title: 'Neon Cyberpunk Cruise',
        artist: 'Synthwave Odyssey',
        album: 'Retro Future 1984',
        cover: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&q=80',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
        duration: 423,
        genre: 'Electronic'
    },
    {
        id: 'seed_3',
        title: 'Coffeehouse Acoustic Glow',
        artist: 'Acoustic Wanderers',
        album: 'Sunday Morning Acoustic',
        cover: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=600&q=80',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
        duration: 345,
        genre: 'Acoustic'
    },
    {
        id: 'seed_4',
        title: 'Electric Velocity',
        artist: 'Pulse Dynamics',
        album: 'High Voltage Dreams',
        cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80',
        audioUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
        duration: 382,
        genre: 'Rock'
    }
];

class MusicoApp {
    constructor() {
        // State
        this.tracks = [];
        this.queue = [];
        this.currentTrackIndex = -1;
        this.isPlaying = false;
        this.isShuffle = false;
        this.repeatMode = 'none'; // 'none', 'one', 'all'
        this.playlists = [];
        this.favorites = new Set(JSON.parse(localStorage.getItem('musico_favs') || '[]'));
        this.activeView = 'discover';

        // Player and UI communicate through this bus
        this.bus = new EventBus();

        // DOM Elements
        this.dom = {
            tracksGrid: document.getElementById('tracks-grid'),
            sectionTitle: document.getElementById('section-title'),
            resultsCount: document.getElementById('results-count'),
            searchInput: document.getElementById('search-input'),
            searchClear: document.getElementById('search-clear'),
            playPauseBtn: document.getElementById('btn-play-pause'),
            prevBtn: document.getElementById('btn-prev'),
            nextBtn: document.getElementById('btn-next'),
            shuffleBtn: document.getElementById('btn-shuffle'),
            repeatBtn: document.getElementById('btn-repeat'),
            progressBarRail: document.getElementById('progress-bar-rail'),
            progressBarFill: document.getElementById('progress-bar-fill'),
            currentTime: document.getElementById('current-time'),
            totalDuration: document.getElementById('total-duration'),
            playerCover: document.getElementById('player-cover'),
            playerTitle: document.getElementById('player-title'),
            playerArtist: document.getElementById('player-artist'),
            playerLikeBtn: document.getElementById('player-like-btn'),
            volumeSlider: document.getElementById('volume-slider'),
            muteBtn: document.getElementById('btn-mute'),
            visualizer: document.getElementById('visualizer-bars'),
            spectrumCanvas: document.getElementById('spectrum-canvas'),
            queueDrawer: document.getElementById('queue-drawer'),
            queueList: document.getElementById('queue-list'),
            queueCount: document.getElementById('queue-count'),
            queueBadge: document.getElementById('queue-badge'),
            toggleQueueBtn: document.getElementById('btn-toggle-queue'),
            closeQueueBtn: document.getElementById('btn-close-queue'),
            clearQueueBtn: document.getElementById('btn-clear-queue'),
            createPlaylistBtn: document.getElementById('btn-create-playlist'),
            modalPlaylist: document.getElementById('modal-playlist'),
            closeModalBtn: document.getElementById('btn-close-modal'),
            cancelModalBtn: document.getElementById('btn-cancel-modal'),
            formCreatePlaylist: document.getElementById('form-create-playlist'),
            userPlaylistsList: document.getElementById('user-playlists-list'),
            backendStatus: document.getElementById('backend-status'),
            toast: document.getElementById('toast'),
            toastMessage: document.getElementById('toast-message'),
            heroPlayBtn: document.getElementById('btn-hero-play'),
            heroShuffleBtn: document.getElementById('btn-hero-shuffle')
        };

        this.subscribeToBus();
        this.audio = new AudioEngine({
            analysed: document.getElementById('audio-engine'),
            plain: document.getElementById('audio-plain'),
            bus: this.bus,
            AudioContextClass: window.AudioContext || window.webkitAudioContext,
            pageOrigin: window.location.origin
        });
        this.audio.setVolume(this.dom.volumeSlider.value);
        this.spectrum = new SpectrumCanvas(this.dom.spectrumCanvas, this.audio);

        this.init();
    }

    async init() {
        this.bindEvents();
        this.checkBackendHealth();
        await this.loadPlaylists();
        await this.loadTrending();
    }

    // ==========================================
    // Event Listeners & Keyboard Shortcuts
    // ==========================================
    bindEvents() {
        // Play / Pause / Navigation
        this.dom.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.dom.prevBtn.addEventListener('click', () => this.playPrevious());
        this.dom.nextBtn.addEventListener('click', () => this.playNext());
        this.dom.shuffleBtn.addEventListener('click', () => this.toggleShuffle());
        this.dom.repeatBtn.addEventListener('click', () => this.toggleRepeat());

        // Hero Controls
        this.dom.heroPlayBtn.addEventListener('click', () => {
            if (this.tracks.length > 0) this.playTrack(0);
        });
        this.dom.heroShuffleBtn.addEventListener('click', () => {
            this.isShuffle = true;
            this.dom.shuffleBtn.classList.add('active');
            if (this.tracks.length > 0) {
                const randIndex = Math.floor(Math.random() * this.tracks.length);
                this.playTrack(randIndex);
            }
        });

        // Seek Bar Navigation
        this.dom.progressBarRail.addEventListener('click', (e) => this.seekAudio(e));

        // Volume Controls
        this.dom.volumeSlider.addEventListener('input', (e) => {
            this.audio.setVolume(e.target.value);
        });
        this.dom.muteBtn.addEventListener('click', () => this.toggleMute());

        // Like Button Bottom Bar
        this.dom.playerLikeBtn.addEventListener('click', () => {
            const currentTrack = this.queue[this.currentTrackIndex];
            if (currentTrack) this.toggleFavorite(currentTrack);
        });

        // Search Input (Debounced)
        let searchTimeout;
        this.dom.searchInput.addEventListener('input', (e) => {
            const query = e.target.value.trim();
            this.dom.searchClear.style.display = query ? 'block' : 'none';
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (query) this.searchMusic(query);
                else this.loadTrending();
            }, 350);
        });

        this.dom.searchClear.addEventListener('click', () => {
            this.dom.searchInput.value = '';
            this.dom.searchClear.style.display = 'none';
            this.loadTrending();
        });

        // Genre Filter Chips
        document.querySelectorAll('.genre-chip').forEach(chip => {
            chip.addEventListener('click', (e) => {
                document.querySelectorAll('.genre-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                const genre = chip.dataset.genre;
                if (genre === 'all') this.loadTrending();
                else this.loadGenre(genre);
            });
        });

        // Sidebar Navigation
        document.querySelectorAll('.nav-links li').forEach(item => {
            item.addEventListener('click', () => {
                document.querySelectorAll('.nav-links li').forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                const view = item.dataset.view;
                this.switchView(view);
            });
        });

        // Queue Drawer
        this.dom.toggleQueueBtn.addEventListener('click', () => this.toggleQueueDrawer());
        this.dom.closeQueueBtn.addEventListener('click', () => this.dom.queueDrawer.classList.remove('open'));
        this.dom.clearQueueBtn.addEventListener('click', () => this.clearQueue());

        // Playlist Modal
        this.dom.createPlaylistBtn.addEventListener('click', () => this.dom.modalPlaylist.style.display = 'flex');
        this.dom.closeModalBtn.addEventListener('click', () => this.dom.modalPlaylist.style.display = 'none');
        this.dom.cancelModalBtn.addEventListener('click', () => this.dom.modalPlaylist.style.display = 'none');
        this.dom.formCreatePlaylist.addEventListener('submit', (e) => this.handleCreatePlaylist(e));

        // Keyboard Shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

            switch (e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlayPause();
                    break;
                case 'ArrowRight':
                    if (e.shiftKey) this.playNext();
                    else this.seekRelative(5);
                    break;
                case 'ArrowLeft':
                    if (e.shiftKey) this.playPrevious();
                    else this.seekRelative(-5);
                    break;
                case 'KeyM':
                    this.toggleMute();
                    break;
                case 'KeyS':
                    this.toggleShuffle();
                    break;
                case 'KeyR':
                    this.toggleRepeat();
                    break;
            }
        });
    }

    // ==========================================
    // Bus Subscriptions
    // ==========================================
    subscribeToBus() {
        this.bus.on('audio:timeupdate', () => this.updateProgress());
        this.bus.on('audio:ended', () => this.handleTrackEnded());
        this.bus.on('audio:play', () => this.setPlaying(true));
        this.bus.on('audio:pause', () => this.setPlaying(false));
        this.bus.on('audio:mode', ({ analysed }) => {
            this.dom.visualizer.style.display = analysed ? 'none' : '';
            this.dom.spectrumCanvas.style.display = analysed ? 'block' : 'none';
        });
        this.bus.on('audio:error', () => {
            this.showToast('Audio stream unavailable, playing next...');
            setTimeout(() => this.playNext(), 1000);
        });
        this.bus.on('volume:change', ({ volume, muted }) => this.updateMuteIcon(volume, muted));
        this.bus.on('track:change', (track) => {
            this.updatePlayerBar(track);
            this.updateProgress();
        });
        this.bus.on('queue:change', () => this.updateQueueDrawerUI());
    }

    setPlaying(playing) {
        this.isPlaying = playing;
        this.dom.playPauseBtn.innerHTML = `<i class="fa-solid ${playing ? 'fa-pause' : 'fa-play'}"></i>`;
        this.dom.visualizer.classList.toggle('playing', playing);
        if (playing && this.audio.isAnalysed) this.spectrum.start();
        else this.spectrum.stop();
    }

    /** Load a queue entry into the audio engine and announce it. */
    startTrack(index) {
        this.currentTrackIndex = index;
        const track = this.queue[index];
        this.audio.load(track.audioUrl);
        this.audio.play().catch(e => console.warn('Playback did not start:', e.message));
        this.bus.emit('track:change', track);
        this.bus.emit('queue:change');
        return track;
    }

    // ==========================================
    // Backend API & Data Fetching
    // ==========================================
    async checkBackendHealth() {
        try {
            const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(3000) });
            if (res.ok) {
                this.dom.backendStatus.textContent = 'Engine Active';
                document.querySelector('.status-indicator').classList.add('online');
            }
        } catch {
            this.dom.backendStatus.textContent = 'Local Standalone Mode';
        }
    }

    async loadTrending() {
        this.dom.sectionTitle.textContent = 'Trending Hits';
        this.renderLoading();

        try {
            const res = await fetch(`${API_BASE}/music/trending`);
            if (!res.ok) throw new Error('API failed');
            const json = await res.json();
            this.tracks = json.data || STATIC_SEED_TRACKS;
        } catch {
            this.tracks = STATIC_SEED_TRACKS;
        }

        this.renderTracks(this.tracks);
    }

    async loadGenre(genre) {
        this.dom.sectionTitle.textContent = `${genre.toUpperCase()} Tracks`;
        this.renderLoading();

        try {
            const res = await fetch(`${API_BASE}/music/genres/${encodeURIComponent(genre)}`);
            if (!res.ok) throw new Error('API failed');
            const json = await res.json();
            this.tracks = json.data || STATIC_SEED_TRACKS;
        } catch {
            this.tracks = STATIC_SEED_TRACKS.filter(t => t.genre.toLowerCase() === genre.toLowerCase());
        }

        this.renderTracks(this.tracks);
    }

    async searchMusic(query) {
        this.dom.sectionTitle.textContent = `Search Results for "${query}"`;
        this.renderLoading();

        try {
            const res = await fetch(`${API_BASE}/music/search?q=${encodeURIComponent(query)}`);
            if (!res.ok) throw new Error('Search failed');
            const json = await res.json();
            this.tracks = json.data || [];
        } catch {
            // Direct client-side iTunes fallback
            this.tracks = await this.clientSideSearchFallback(query);
        }

        this.renderTracks(this.tracks);
    }

    async clientSideSearchFallback(query) {
        try {
            const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=25`;
            const res = await fetch(url);
            const data = await res.json();
            return (data.results || []).filter(item => item.previewUrl).map(item => ({
                id: `itunes_${item.trackId}`,
                title: item.trackName,
                artist: item.artistName,
                album: item.collectionName || 'Single',
                cover: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg') : 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&q=80',
                audioUrl: item.previewUrl,
                duration: 30,
                genre: item.primaryGenreName || 'Music'
            }));
        } catch {
            return STATIC_SEED_TRACKS;
        }
    }

    // ==========================================
    // Playback Engine & Queue Architecture
    // ==========================================
    playTrack(index, list = this.tracks) {
        if (!list || list.length === 0 || index < 0 || index >= list.length) return;

        this.queue = [...list];
        const track = this.startTrack(index);
        this.showToast(`Now Playing: ${track.title}`);

        // Record play history
        fetch(`${API_BASE}/music/history`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(track)
        }).catch(() => {});
    }

    togglePlayPause() {
        if (!this.audio.hasSource) {
            if (this.tracks.length > 0) this.playTrack(0);
            return;
        }

        if (this.isPlaying) {
            this.audio.pause();
        } else {
            this.audio.play();
        }
    }

    playNext() {
        if (this.queue.length === 0) return;

        this.startTrack(this.isShuffle
            ? Math.floor(Math.random() * this.queue.length)
            : (this.currentTrackIndex + 1) % this.queue.length);
    }

    playPrevious() {
        if (this.queue.length === 0) return;

        if (this.audio.currentTime > 3) {
            this.audio.currentTime = 0;
            return;
        }

        this.startTrack((this.currentTrackIndex - 1 + this.queue.length) % this.queue.length);
    }

    handleTrackEnded() {
        if (this.repeatMode === 'one') {
            this.audio.currentTime = 0;
            this.audio.play();
        } else if (this.repeatMode === 'all' || this.currentTrackIndex < this.queue.length - 1) {
            this.playNext();
        } else {
            this.setPlaying(false);
        }
    }

    seekAudio(e) {
        if (!this.audio.duration) return;
        const rect = this.dom.progressBarRail.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const width = rect.width;
        const percent = Math.max(0, Math.min(1, clickX / width));
        this.audio.currentTime = percent * this.audio.duration;
    }

    seekRelative(seconds) {
        if (!this.audio.duration) return;
        this.audio.currentTime = Math.max(0, Math.min(this.audio.duration, this.audio.currentTime + seconds));
    }

    toggleMute() {
        this.audio.toggleMute();
    }

    updateMuteIcon(volume, muted) {
        if (muted || volume === 0) {
            this.dom.muteBtn.innerHTML = '<i class="fa-solid fa-volume-xmark"></i>';
        } else if (volume < 0.5) {
            this.dom.muteBtn.innerHTML = '<i class="fa-solid fa-volume-low"></i>';
        } else {
            this.dom.muteBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
        }
    }

    toggleShuffle() {
        this.isShuffle = !this.isShuffle;
        this.dom.shuffleBtn.classList.toggle('active', this.isShuffle);
        this.showToast(this.isShuffle ? 'Shuffle Enabled' : 'Shuffle Disabled');
    }

    toggleRepeat() {
        if (this.repeatMode === 'none') {
            this.repeatMode = 'all';
            this.dom.repeatBtn.classList.add('active');
            this.dom.repeatBtn.innerHTML = '<i class="fa-solid fa-repeat"></i>';
            this.showToast('Repeat All');
        } else if (this.repeatMode === 'all') {
            this.repeatMode = 'one';
            this.dom.repeatBtn.classList.add('active');
            this.dom.repeatBtn.innerHTML = '<i class="fa-solid fa-repeat-1"></i>';
            this.showToast('Repeat One');
        } else {
            this.repeatMode = 'none';
            this.dom.repeatBtn.classList.remove('active');
            this.dom.repeatBtn.innerHTML = '<i class="fa-solid fa-repeat"></i>';
            this.showToast('Repeat Off');
        }
    }

    updateProgress() {
        const cur = this.audio.currentTime || 0;
        const dur = this.audio.duration || 0;

        const percent = dur > 0 ? (cur / dur) * 100 : 0;
        this.dom.progressBarFill.style.width = `${percent}%`;

        this.dom.currentTime.textContent = this.formatTime(cur);
        this.dom.totalDuration.textContent = this.formatTime(dur);
    }

    formatTime(sec) {
        if (isNaN(sec)) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    updatePlayerBar(track) {
        this.dom.playerCover.src = track.cover;
        this.dom.playerTitle.textContent = track.title;
        this.dom.playerArtist.textContent = track.artist;
        
        const isFav = this.favorites.has(track.id);
        this.dom.playerLikeBtn.classList.toggle('liked', isFav);
        this.dom.playerLikeBtn.innerHTML = isFav 
            ? '<i class="fa-solid fa-heart" style="color: #1db954;"></i>' 
            : '<i class="fa-regular fa-heart"></i>';
    }

    // ==========================================
    // Playlists & Favorites CRUD
    // ==========================================
    async loadPlaylists() {
        try {
            const res = await fetch(`${API_BASE}/playlists`);
            if (res.ok) {
                const json = await res.json();
                this.playlists = json.data || [];
            }
        } catch {
            this.playlists = [];
        }
        this.renderSidebarPlaylists();
    }

    renderSidebarPlaylists() {
        if (!this.playlists || this.playlists.length === 0) {
            this.dom.userPlaylistsList.innerHTML = '<li class="loading-item">No playlists yet</li>';
            return;
        }

        this.dom.userPlaylistsList.innerHTML = this.playlists.map(pl => `
            <li data-playlist-id="${pl.id}" title="${pl.description || pl.name}">
                <i class="fa-solid fa-music" style="margin-right: 6px; font-size: 11px; opacity: 0.7;"></i>
                ${pl.name}
            </li>
        `).join('');

        this.dom.userPlaylistsList.querySelectorAll('li').forEach(li => {
            li.addEventListener('click', () => {
                const id = li.dataset.playlistId;
                this.openPlaylist(id);
            });
        });
    }

    openPlaylist(id) {
        const pl = this.playlists.find(p => p.id === id);
        if (!pl) return;

        this.dom.sectionTitle.textContent = pl.name;
        this.tracks = pl.tracks || [];
        this.renderTracks(this.tracks);
        this.showToast(`Opened: ${pl.name}`);
    }

    async handleCreatePlaylist(e) {
        e.preventDefault();
        const name = document.getElementById('input-playlist-name').value.trim();
        const description = document.getElementById('input-playlist-desc').value.trim();
        if (!name) return;

        try {
            const res = await fetch(`${API_BASE}/playlists`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, description })
            });
            if (res.ok) {
                const json = await res.json();
                this.playlists.push(json.data);
                this.renderSidebarPlaylists();
                this.dom.modalPlaylist.style.display = 'none';
                this.dom.formCreatePlaylist.reset();
                this.showToast(`Playlist "${name}" created!`);
            }
        } catch (err) {
            this.showToast('Failed to create playlist');
        }
    }

    async toggleFavorite(track) {
        if (this.favorites.has(track.id)) {
            this.favorites.delete(track.id);
            this.showToast(`Removed from Liked Songs`);
        } else {
            this.favorites.add(track.id);
            this.showToast(`Saved to Liked Songs`);
        }

        localStorage.setItem('musico_favs', JSON.stringify([...this.favorites]));

        // Sync with backend Liked Songs playlist
        fetch(`${API_BASE}/playlists/favorites`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ track })
        }).catch(() => {});

        const currentTrack = this.queue[this.currentTrackIndex];
        if (currentTrack && currentTrack.id === track.id) {
            this.updatePlayerBar(currentTrack);
        }

        if (this.activeView === 'liked') {
            this.openLikedSongsView();
        }
    }

    openLikedSongsView() {
        this.activeView = 'liked';
        this.dom.sectionTitle.textContent = 'Liked Songs';
        // Filter current tracks or search history by favorites
        const likedList = this.tracks.filter(t => this.favorites.has(t.id));
        this.renderTracks(likedList);
    }

    switchView(view) {
        this.activeView = view;
        if (view === 'discover') {
            this.loadTrending();
        } else if (view === 'search') {
            this.dom.searchInput.focus();
        } else if (view === 'liked') {
            this.openLikedSongsView();
        }
    }

    // ==========================================
    // UI Rendering
    // ==========================================
    renderLoading() {
        this.dom.tracksGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 60px; color: #9ba1a6;">
                <i class="fa-solid fa-spinner fa-spin" style="font-size: 32px; color: #1db954; margin-bottom: 12px;"></i>
                <p>Loading audio catalog...</p>
            </div>
        `;
    }

    renderTracks(tracks) {
        this.dom.resultsCount.textContent = `Showing ${tracks.length} tracks`;

        if (!tracks || tracks.length === 0) {
            this.dom.tracksGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 60px; color: #9ba1a6;">
                    <i class="fa-solid fa-music-slash" style="font-size: 36px; margin-bottom: 12px;"></i>
                    <p>No tracks found matching your query.</p>
                </div>
            `;
            return;
        }

        this.dom.tracksGrid.innerHTML = tracks.map((track, i) => `
            <div class="track-card" data-index="${i}">
                <div class="card-cover-wrapper">
                    <img src="${track.cover}" alt="${track.title}" loading="lazy">
                    <button class="card-play-btn" title="Play Track">
                        <i class="fa-solid fa-play"></i>
                    </button>
                </div>
                <div class="card-details">
                    <h4 title="${track.title}">${track.title}</h4>
                    <p title="${track.artist}">${track.artist}</p>
                </div>
                <div class="card-actions">
                    <span class="tag">${track.genre || 'Single'}</span>
                    <button class="card-like-btn" title="Like">
                        <i class="${this.favorites.has(track.id) ? 'fa-solid fa-heart' : 'fa-regular fa-heart'}" 
                           style="${this.favorites.has(track.id) ? 'color: #1db954;' : ''}"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // Attach Card Clicks
        this.dom.tracksGrid.querySelectorAll('.track-card').forEach(card => {
            const index = parseInt(card.dataset.index, 10);
            card.querySelector('.card-play-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.playTrack(index);
            });
            card.addEventListener('click', () => this.playTrack(index));

            card.querySelector('.card-like-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleFavorite(tracks[index]);
                this.renderTracks(this.tracks);
            });
        });
    }

    // ==========================================
    // Queue Drawer UI
    // ==========================================
    toggleQueueDrawer() {
        this.dom.queueDrawer.classList.toggle('open');
    }

    updateQueueDrawerUI() {
        const count = this.queue.length;
        this.dom.queueCount.textContent = count;
        if (count > 0) {
            this.dom.queueBadge.style.display = 'flex';
            this.dom.queueBadge.textContent = count;
        } else {
            this.dom.queueBadge.style.display = 'none';
        }

        if (count === 0) {
            this.dom.queueList.innerHTML = '<p class="queue-empty">Queue is empty.</p>';
            return;
        }

        this.dom.queueList.innerHTML = this.queue.map((t, i) => `
            <div class="queue-item ${i === this.currentTrackIndex ? 'playing' : ''}" data-queue-index="${i}">
                <img src="${t.cover}" alt="${t.title}">
                <div class="queue-item-info">
                    <h5>${t.title}</h5>
                    <p>${t.artist}</p>
                </div>
                <button class="queue-item-remove" title="Remove from queue">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        `).join('');

        this.dom.queueList.querySelectorAll('.queue-item').forEach(item => {
            const idx = parseInt(item.dataset.queueIndex, 10);
            item.addEventListener('click', (e) => {
                if (e.target.closest('.queue-item-remove')) return;
                this.playTrack(idx, this.queue);
            });
            item.querySelector('.queue-item-remove').addEventListener('click', (e) => {
                e.stopPropagation();
                this.queue.splice(idx, 1);
                if (this.currentTrackIndex >= idx && this.currentTrackIndex > 0) {
                    this.currentTrackIndex--;
                }
                this.bus.emit('queue:change');
            });
        });
    }

    clearQueue() {
        this.queue = [];
        this.currentTrackIndex = -1;
        this.audio.clear();
        this.setPlaying(false);
        this.updateProgress();
        this.bus.emit('queue:change');
        this.showToast('Queue cleared');
    }

    // ==========================================
    // Toast Notifications
    // ==========================================
    showToast(msg) {
        this.dom.toastMessage.textContent = msg;
        this.dom.toast.style.display = 'flex';
        clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            this.dom.toast.style.display = 'none';
        }, 2800);
    }
}

// Instantiate on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
    window.musicoApp = new MusicoApp();
});

/* ============================================
   MUSICO - JavaScript Player Logic
   HTML5 Audio API Implementation
   ============================================ */

// Dummy Song Data
const playlist = [
    {
        id: 1,
        title: "Ambient Dreams",
        artist: "Lofi Beats",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        cover: "https://via.placeholder.com/200/1DB954/FFFFFF?text=Ambient+Dreams",
        duration: 360
    },
    {
        id: 2,
        title: "Digital Horizon",
        artist: "Synth Wave",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
        cover: "https://via.placeholder.com/200/181818/1DB954?text=Digital+Horizon",
        duration: 423
    },
    {
        id: 3,
        title: "Midnight Drive",
        artist: "Neon Nights",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
        cover: "https://via.placeholder.com/200/121212/FFFFFF?text=Midnight+Drive",
        duration: 345
    }
];

// Player State
let currentTrackIndex = 0;
let isPlaying = false;

// Audio Element
const audio = new Audio();

// DOM Elements
const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const progressBar = document.querySelector('.progress');
const progressContainer = document.querySelector('.progress-bar');
const currentTimeDisplay = document.getElementById('current-time');
const durationDisplay = document.getElementById('duration');
const trackTitle = document.querySelector('.track-details h4');
const trackArtist = document.querySelector('.track-details p');
const nowPlayingCover = document.querySelector('.now-playing-cover');

/* ============================================
   INITIALIZATION
   ============================================ */

function init() {
    loadTrack(currentTrackIndex);
    setupEventListeners();
    console.log('🎵 MUSICO Player initialized with', playlist.length, 'tracks');
}

function setupEventListeners() {
    playBtn.addEventListener('click', togglePlay);
    prevBtn.addEventListener('click', previousTrack);
    nextBtn.addEventListener('click', nextTrack);
    progressContainer.addEventListener('click', seek);
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', nextTrack);
}

/* ============================================
   TRACK MANAGEMENT
   ============================================ */

function loadTrack(index) {
    const track = playlist[index];
    audio.src = track.src;
    trackTitle.textContent = track.title;
    trackArtist.textContent = track.artist;
    nowPlayingCover.src = track.cover;
    
    // Store the track duration for better UI feedback
    if (track.duration) {
        durationDisplay.textContent = formatTime(track.duration);
    }
}

function play() {
    audio.play();
    isPlaying = true;
    updatePlayButton();
}

function pause() {
    audio.pause();
    isPlaying = false;
    updatePlayButton();
}

function togglePlay() {
    if (isPlaying) {
        pause();
    } else {
        play();
    }
}

function nextTrack() {
    currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
    loadTrack(currentTrackIndex);
    play();
    console.log(`⏭️  Playing: ${playlist[currentTrackIndex].title} (${currentTrackIndex + 1}/${playlist.length})`);
}

function previousTrack() {
    currentTrackIndex = (currentTrackIndex - 1 + playlist.length) % playlist.length;
    loadTrack(currentTrackIndex);
    play();
    console.log(`⏮️  Playing: ${playlist[currentTrackIndex].title} (${currentTrackIndex + 1}/${playlist.length})`);
}

/* ============================================
   UI UPDATES
   ============================================ */

function updatePlayButton() {
    const icon = playBtn.querySelector('i');
    if (isPlaying) {
        icon.classList.remove('fa-play');
        icon.classList.add('fa-pause');
    } else {
        icon.classList.remove('fa-pause');
        icon.classList.add('fa-play');
    }
}

function updateProgress() {
    if (audio.duration) {
        const percentage = (audio.currentTime / audio.duration) * 100;
        progressBar.style.width = percentage + '%';
        currentTimeDisplay.textContent = formatTime(audio.currentTime);
    }
}

function updateDuration() {
    durationDisplay.textContent = formatTime(audio.duration);
}

function seek(e) {
    const width = progressContainer.clientWidth;
    const clickX = e.offsetX;
    const duration = audio.duration;

    if (duration) {
        audio.currentTime = (clickX / width) * duration;
    }
}

/* ============================================
   UTILITY FUNCTIONS
   ============================================ */

function formatTime(seconds) {
    if (isNaN(seconds)) return '0:00';

    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

/* ============================================
   ALBUM GRID INTERACTION
   ============================================ */

function setupAlbumCardListeners() {
    const albumCards = document.querySelectorAll('.album-card');
    albumCards.forEach((card, index) => {
        const playButton = card.querySelector('.play-button');
        playButton.addEventListener('click', (e) => {
            e.stopPropagation();
            if (index < playlist.length) {
                currentTrackIndex = index;
                loadTrack(currentTrackIndex);
                play();
                console.log(`▶️  Playing from grid: ${playlist[currentTrackIndex].title}`);
            } else {
                console.warn('Track not found in playlist');
            }
        });

        // Also allow clicking the card itself to play
        card.addEventListener('click', () => {
            if (index < playlist.length) {
                currentTrackIndex = index;
                loadTrack(currentTrackIndex);
                play();
                console.log(`▶️  Playing from grid: ${playlist[currentTrackIndex].title}`);
            }
        });
    });
}

/* ============================================
   KEYBOARD SHORTCUTS
   ============================================ */

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            togglePlay();
        }
        if (e.code === 'ArrowRight') {
            nextTrack();
        }
        if (e.code === 'ArrowLeft') {
            previousTrack();
        }
    });
}

/* ============================================
   STARTUP
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
    init();
    setupAlbumCardListeners();
    setupKeyboardShortcuts();
});

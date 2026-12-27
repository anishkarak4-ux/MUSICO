/* ==========================================================================
   MUSICO — Web Audio Engine
   EventBus:       small publish/subscribe bus shared by the player and the UI
   AudioEngine:    MediaElementSource -> Gain -> Analyser -> Destination
   SpectrumCanvas: draws the analyser's live frequency data
   ========================================================================== */

(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else Object.assign(root, api);
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    class EventBus {
        constructor() {
            this.handlers = new Map();
        }

        /** Subscribe to an event. Returns a function that unsubscribes. */
        on(event, handler) {
            if (!this.handlers.has(event)) this.handlers.set(event, new Set());
            this.handlers.get(event).add(handler);
            return () => this.handlers.get(event).delete(handler);
        }

        emit(event, payload) {
            for (const handler of [...(this.handlers.get(event) || [])]) {
                try {
                    handler(payload);
                } catch (err) {
                    // One failing subscriber must not stop the others
                    console.error(`Handler for "${event}" failed:`, err);
                }
            }
        }
    }

    /** Hearing is roughly logarithmic, so a squared curve makes the slider feel even. */
    function volumeToGain(volume) {
        const v = Math.min(1, Math.max(0, Number(volume) || 0));
        return v * v;
    }

    /** Hosts that allow cross-origin audio, which Web Audio needs to read samples. */
    function supportsAnalysis(url, pageOrigin) {
        try {
            const parsed = new URL(url, pageOrigin);
            return parsed.origin === pageOrigin || parsed.hostname.endsWith('.itunes.apple.com');
        } catch {
            return false;
        }
    }

    /** Group FFT bins into bars whose width grows with frequency. Returns values from 0 to 1. */
    function groupBins(bins, barCount) {
        const bars = new Array(barCount).fill(0);
        const usable = Math.floor(bins.length * 0.75); // the top of the range is mostly empty
        if (usable < 2) return bars;
        for (let i = 0; i < barCount; i++) {
            const start = Math.floor(Math.pow(usable, i / barCount));
            const end = Math.max(start + 1, Math.floor(Math.pow(usable, (i + 1) / barCount)));
            let sum = 0;
            for (let b = start; b < end; b++) sum += bins[b];
            bars[i] = sum / (end - start) / 255;
        }
        return bars;
    }

    /**
     * Plays tracks through one of two audio elements:
     *  - `analysed` runs through the Web Audio graph and needs a CORS-enabled host
     *  - `plain` is used for other hosts, which Web Audio would otherwise silence
     */
    class AudioEngine {
        constructor({ analysed, plain, bus, AudioContextClass, pageOrigin }) {
            this.analysedEl = analysed;
            this.plainEl = plain;
            this.active = plain;
            this.bus = bus;
            this.AudioContextClass = AudioContextClass;
            this.pageOrigin = pageOrigin;
            this.context = null;
            this.gainNode = null;
            this.analyser = null;
            this.url = null;
            this.volume = 0.8;
            this.muted = false;
            this.analysedEl.crossOrigin = 'anonymous';

            for (const el of [analysed, plain]) {
                const forward = (type) => el.addEventListener(type, () => {
                    if (el === this.active && this.url) this.bus.emit(`audio:${type}`);
                });
                ['timeupdate', 'ended', 'play', 'pause'].forEach(forward);
                el.addEventListener('error', () => this._handleError(el));
            }
            this._applyVolume(true);
        }

        get isAnalysed() {
            return this.active === this.analysedEl;
        }

        get hasSource() {
            return this.url !== null;
        }

        get currentTime() {
            return this.active.currentTime || 0;
        }

        set currentTime(seconds) {
            this.active.currentTime = seconds;
        }

        get duration() {
            return this.active.duration || 0;
        }

        /** Build the graph once, on the first play, because browsers require a user action. */
        _ensureGraph() {
            if (this.context) return true;
            if (!this.AudioContextClass) return false;
            this.context = new this.AudioContextClass();
            const source = this.context.createMediaElementSource(this.analysedEl);
            this.gainNode = this.context.createGain();
            this.analyser = this.context.createAnalyser();
            this.analyser.fftSize = 1024;
            this.analyser.smoothingTimeConstant = 0.8;
            source.connect(this.gainNode);
            this.gainNode.connect(this.analyser);
            this.analyser.connect(this.context.destination);
            this._applyVolume(true);
            return true;
        }

        load(url) {
            this.active.pause();
            const analysed = supportsAnalysis(url, this.pageOrigin) && this._ensureGraph();
            this._use(analysed ? this.analysedEl : this.plainEl, url);
        }

        _use(el, url) {
            this.active = el;
            this.url = url;
            el.src = url;
            this.bus.emit('audio:mode', { analysed: this.isAnalysed });
        }

        async play() {
            if (this.isAnalysed && this.context.state === 'suspended') await this.context.resume();
            return this.active.play();
        }

        pause() {
            this.active.pause();
        }

        clear() {
            this.active.pause();
            this.url = null;
            for (const el of [this.analysedEl, this.plainEl]) {
                el.removeAttribute('src');
                el.load();
            }
        }

        setVolume(volume) {
            this.volume = Math.min(1, Math.max(0, Number(volume) || 0));
            if (this.volume > 0) this.muted = false;
            this._applyVolume();
        }

        toggleMute() {
            this.muted = !this.muted;
            this._applyVolume();
        }

        _applyVolume(immediate = false) {
            const gain = this.muted ? 0 : volumeToGain(this.volume);
            this.plainEl.volume = gain;
            if (this.gainNode) {
                const now = this.context.currentTime;
                if (immediate) this.gainNode.gain.setValueAtTime(gain, now);
                else this.gainNode.gain.setTargetAtTime(gain, now, 0.03); // short ramp avoids clicks
            }
            this.bus.emit('volume:change', { volume: this.volume, muted: this.muted });
        }

        _handleError(el) {
            if (el !== this.active || !this.url) return;
            if (el === this.analysedEl) {
                // The host may have refused cross-origin access, so retry without analysis
                this._use(this.plainEl, this.url);
                this.play().catch(() => {});
                return;
            }
            this.bus.emit('audio:error');
        }

        /** Latest spectrum as bars from 0 to 1, or null when this track can't be analysed. */
        getSpectrum(barCount) {
            if (!this.isAnalysed || !this.analyser) return null;
            if (!this.bins) this.bins = new Uint8Array(this.analyser.frequencyBinCount);
            this.analyser.getByteFrequencyData(this.bins);
            return groupBins(this.bins, barCount);
        }
    }

    class SpectrumCanvas {
        constructor(canvas, engine, barCount = 20) {
            this.canvas = canvas;
            this.engine = engine;
            this.barCount = barCount;
            this.frame = null;
        }

        start() {
            if (this.frame === null) this._draw();
        }

        stop() {
            if (this.frame !== null) cancelAnimationFrame(this.frame);
            this.frame = null;
            this.canvas.getContext('2d').clearRect(0, 0, this.canvas.width, this.canvas.height);
        }

        _draw() {
            this.frame = requestAnimationFrame(() => this._draw());
            const bars = this.engine.getSpectrum(this.barCount);
            if (!bars) return;
            const ctx = this.canvas.getContext('2d');
            const { width, height } = this.canvas;
            const step = width / bars.length;
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = '#1db954';
            bars.forEach((value, i) => {
                const h = Math.max(2, value * height);
                ctx.fillRect(i * step, height - h, Math.max(1, step - 2), h);
            });
        }
    }

    return { EventBus, AudioEngine, SpectrumCanvas, volumeToGain, supportsAnalysis, groupBins };
});

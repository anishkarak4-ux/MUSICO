// Tests for the Web Audio engine, using small stand-ins for the browser objects

const test = require('node:test');
const assert = require('node:assert');
const { EventBus, AudioEngine, volumeToGain, supportsAnalysis, groupBins } = require('../audio-engine');

const ORIGIN = 'http://localhost:5000';
const APPLE = 'https://audio-ssl.itunes.apple.com/preview.m4a';
const OTHER = 'https://www.soundhelix.com/song.mp3';

class FakeAudio {
    constructor() {
        this.listeners = {};
        this.paused = true;
        this.volume = 1;
    }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    fire(type) { (this.listeners[type] || []).forEach((fn) => fn()); }
    async play() { this.paused = false; this.fire('play'); }
    pause() { if (!this.paused) { this.paused = true; this.fire('pause'); } }
    removeAttribute(name) { delete this[name]; }
    load() {}
}

class FakeNode {
    constructor(name) { this.name = name; this.outputs = []; }
    connect(node) { this.outputs.push(node); }
}

class FakeContext {
    constructor() {
        FakeContext.created += 1;
        this.state = 'suspended';
        this.currentTime = 0;
        this.destination = new FakeNode('destination');
    }
    async resume() { this.state = 'running'; }
    createMediaElementSource() { return (this.source = new FakeNode('source')); }
    createGain() {
        const node = new FakeNode('gain');
        node.gain = {
            value: 1,
            setValueAtTime(v) { this.value = v; },
            setTargetAtTime(v) { this.value = v; }
        };
        return node;
    }
    createAnalyser() {
        const node = new FakeNode('analyser');
        node.frequencyBinCount = 512;
        node.getByteFrequencyData = (out) => out.fill(128);
        return node;
    }
}

function createEngine() {
    FakeContext.created = 0;
    const bus = new EventBus();
    const analysed = new FakeAudio();
    const plain = new FakeAudio();
    const engine = new AudioEngine({ analysed, plain, bus, AudioContextClass: FakeContext, pageOrigin: ORIGIN });
    return { bus, analysed, plain, engine };
}

test('EventBus delivers events, unsubscribes, and survives a failing subscriber', (t) => {
    t.mock.method(console, 'error', () => {});
    const bus = new EventBus();
    const seen = [];
    bus.on('track:change', () => { throw new Error('broken subscriber'); });
    const off = bus.on('track:change', (track) => seen.push(track));
    bus.emit('track:change', 'a');
    off();
    bus.emit('track:change', 'b');
    assert.deepStrictEqual(seen, ['a']);
});

test('volume curve is clamped and squared', () => {
    assert.strictEqual(volumeToGain(0.5), 0.25);
    assert.strictEqual(volumeToGain(2), 1);
    assert.strictEqual(volumeToGain(-1), 0);
    assert.strictEqual(volumeToGain('bad'), 0);
});

test('only known cross-origin hosts and local files are analysed', () => {
    assert.ok(supportsAnalysis(APPLE, ORIGIN));
    assert.ok(supportsAnalysis('/local.mp3', ORIGIN));
    assert.ok(!supportsAnalysis(OTHER, ORIGIN));
    assert.ok(!supportsAnalysis('https://itunes.apple.com.evil.test/a.mp3', ORIGIN));
});

test('bins are grouped into bars between 0 and 1', () => {
    const bars = groupBins(new Uint8Array(512).fill(255), 20);
    assert.strictEqual(bars.length, 20);
    assert.ok(bars.every((b) => b === 1));
    assert.ok(groupBins(new Uint8Array(512), 20).every((b) => b === 0));
});

test('graph is source -> gain -> analyser -> destination and is built once', async () => {
    const { engine } = createEngine();
    assert.strictEqual(FakeContext.created, 0);
    engine.load(APPLE);
    await engine.play();
    engine.load(APPLE);
    assert.strictEqual(FakeContext.created, 1);
    assert.strictEqual(engine.context.state, 'running');
    const [gain] = engine.context.source.outputs;
    const [analyser] = gain.outputs;
    assert.deepStrictEqual([gain.name, analyser.name, analyser.outputs[0].name], ['gain', 'analyser', 'destination']);
    assert.strictEqual(engine.getSpectrum(20).length, 20);
});

test('hosts without cross-origin access use the plain element', () => {
    const { engine, plain } = createEngine();
    engine.load(OTHER);
    assert.strictEqual(plain.src, OTHER);
    assert.strictEqual(engine.isAnalysed, false);
    assert.strictEqual(engine.getSpectrum(20), null);
});

test('a refused cross-origin request is retried without analysis before reporting an error', () => {
    const { engine, bus, analysed, plain } = createEngine();
    let errors = 0;
    bus.on('audio:error', () => { errors += 1; });
    engine.load(APPLE);
    analysed.fire('error');
    assert.strictEqual(plain.src, APPLE);
    assert.strictEqual(errors, 0);
    plain.fire('error');
    assert.strictEqual(errors, 1);
});

test('volume and mute apply to both paths', () => {
    const { engine, plain } = createEngine();
    engine.load(APPLE);
    engine.setVolume(0.5);
    assert.strictEqual(engine.gainNode.gain.value, 0.25);
    assert.strictEqual(plain.volume, 0.25);
    engine.toggleMute();
    assert.strictEqual(engine.gainNode.gain.value, 0);
    engine.toggleMute();
    assert.strictEqual(engine.gainNode.gain.value, 0.25);
});

test('clearing the source reports neither an error nor playback events', () => {
    const { engine, bus, plain } = createEngine();
    const events = [];
    ['audio:error', 'audio:timeupdate'].forEach((e) => bus.on(e, () => events.push(e)));
    engine.load(OTHER);
    engine.clear();
    plain.fire('error');
    plain.fire('timeupdate');
    assert.deepStrictEqual(events, []);
    assert.strictEqual(engine.hasSource, false);
});

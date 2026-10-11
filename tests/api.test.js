// Automated API Test Suite for MUSICO Backend
// Utilizes Node.js native test runner (node:test & node:assert)

const test = require('node:test');
const assert = require('node:assert');
const http = require('http');

process.env.NODE_ENV = 'test';
process.env.PORT = '5099';

const app = require('../server/server');
let server;

test.before((t, done) => {
    server = app.listen(5099, done);
});

test.after((t, done) => {
    server.close(done);
});

function request(path, options = {}) {
    return new Promise((resolve, reject) => {
        const req = http.request(`http://localhost:5099${path}`, options, (res) => {
            let body = '';
            res.on('data', chunk => body += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(body) });
                } catch {
                    resolve({ status: res.statusCode, headers: res.headers, body });
                }
            });
        });
        req.on('error', reject);
        if (options.body) {
            req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
        }
        req.end();
    });
}

test('Health Check endpoint returns healthy status', async () => {
    const res = await request('/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'healthy');
    assert.strictEqual(res.body.service, 'MUSICO Audio Engine');
});

test('Trending music endpoint returns track list', async () => {
    const res = await request('/api/music/trending');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.data.length > 0);
    assert.ok(res.body.data[0].audioUrl);
});

test('Search music endpoint queries live catalog', async () => {
    const res = await request('/api/music/search?q=coldplay&limit=5');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
});

test('Playlist CRUD lifecycle operates deterministically', async () => {
    // 1. Get all playlists
    const listRes = await request('/api/playlists');
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.body.success, true);
    const initialCount = listRes.body.count;

    // 2. Create new playlist
    const createRes = await request('/api/playlists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: { name: 'Automated Test Playlist', description: 'Testing playlist lifecycle' }
    });
    assert.strictEqual(createRes.status, 201);
    assert.strictEqual(createRes.body.data.name, 'Automated Test Playlist');
    const newId = createRes.body.data.id;

    // 3. Add track to playlist
    const addRes = await request(`/api/playlists/${newId}/tracks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: {
            track: {
                id: 'test_t1',
                title: 'Test Melody',
                artist: 'Unit Tester',
                audioUrl: 'https://example.com/audio.mp3'
            }
        }
    });
    assert.strictEqual(addRes.status, 200);
    assert.strictEqual(addRes.body.data.tracks.length, 1);

    // 4. Delete playlist
    const delRes = await request(`/api/playlists/${newId}`, { method: 'DELETE' });
    assert.strictEqual(delRes.status, 200);
    assert.strictEqual(delRes.body.success, true);
});

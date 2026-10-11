// Spotify Web API Integration Service
// Implements OAuth 2.0 Client Credentials flow for metadata enrichment

class SpotifyService {
    constructor() {
        this.clientId = process.env.SPOTIFY_CLIENT_ID || '';
        this.clientSecret = process.env.SPOTIFY_CLIENT_SECRET || '';
        this.accessToken = null;
        this.tokenExpiresAt = 0;
    }

    isConfigured() {
        return Boolean(this.clientId && this.clientSecret);
    }

    async _getAccessToken() {
        if (!this.isConfigured()) {
            return null;
        }

        const now = Date.now();
        if (this.accessToken && now < this.tokenExpiresAt - 60000) {
            return this.accessToken;
        }

        try {
            const authHeader = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
            const res = await fetch('https://accounts.spotify.com/api/token', {
                method: 'POST',
                headers: {
                    'Authorization': `Basic ${authHeader}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                },
                body: 'grant_type=client_credentials'
            });

            if (!res.ok) {
                console.warn('Spotify auth token request rejected:', res.status);
                return null;
            }

            const data = await res.json();
            this.accessToken = data.access_token;
            this.tokenExpiresAt = now + (data.expires_in * 1000);
            return this.accessToken;
        } catch (err) {
            console.error('Spotify token exchange error:', err.message);
            return null;
        }
    }

    async searchSpotifyTracks(query, limit = 20) {
        const token = await this._getAccessToken();
        if (!token) return null;

        try {
            const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}`;
            const res = await fetch(url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!res.ok) return null;
            const data = await res.json();
            
            return (data.tracks.items || []).map(track => ({
                id: `spotify_${track.id}`,
                title: track.name,
                artist: track.artists.map(a => a.name).join(', '),
                album: track.album.name,
                cover: track.album.images[0]?.url || '',
                audioUrl: track.preview_url,
                duration: Math.round(track.duration_ms / 1000),
                externalUrl: track.external_urls?.spotify || ''
            }));
        } catch (err) {
            console.warn('Spotify track search error:', err.message);
            return null;
        }
    }
}

module.exports = new SpotifyService();

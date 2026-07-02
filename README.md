# MUSICO 🎵

A modern, Spotube-inspired music web player built with vanilla HTML, CSS, and JavaScript.

## Features

✨ **Dark Theme UI** - Spotify-inspired dark mode with green accent colors  
🎵 **HTML5 Audio API** - Pure JavaScript audio playback  
⏯️ **Player Controls** - Play, pause, next, previous, seek functionality  
🎨 **Responsive Design** - Works seamlessly on desktop, tablet, and mobile  
⌨️ **Keyboard Shortcuts** - Space (play/pause), Arrow keys (navigation)  
🎼 **Album Grid** - Click-to-play album cards with smooth animations  
📊 **Progress Bar** - Interactive seek bar with time display  

## Project Structure

```
MUSICO/
├── index.html      # Main HTML file
├── style.css       # Styling with dark theme
├── script.js       # Player logic using HTML5 Audio API
├── README.md       # This file
└── .gitignore      # Git ignore file
```

## Quick Start

1. **Open the app:**
   ```bash
   open index.html
   # or simply double-click index.html
   ```

2. **Start playing music:**
   - Click the play button or press Space
   - Click album cards to play directly
   - Use arrow keys or buttons to navigate

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space | Play/Pause |
| → | Next Track |
| ← | Previous Track |

## Audio Sources

Currently uses royalty-free placeholder MP3s from [SoundHelix](https://www.soundhelix.com/).

To add your own songs, modify the `playlist` array in `script.js`:

```javascript
const playlist = [
    {
        id: 1,
        title: "Your Song Title",
        artist: "Artist Name",
        src: "path/to/your/audio.mp3",
        cover: "path/to/cover.jpg"
    },
    // ... more tracks
];
```

## Tech Stack

- **HTML5** - Semantic markup
- **CSS3** - Flexbox, Grid, custom properties
- **JavaScript** - Audio API, DOM manipulation
- **Font Awesome** - Icon library

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

## Future Enhancements

- [ ] Playlist management
- [ ] Search functionality
- [ ] Volume control slider
- [ ] Shuffle and repeat modes
- [ ] Visualizer animations
- [ ] Local storage for favorites
- [ ] Dark/Light theme toggle
- [ ] Lyrics display

## License

MIT - Feel free to use this project for personal or commercial purposes.

---

**Made with ❤️ by MUSICO**

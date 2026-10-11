const express = require('express');
const router = express.Router();
const playlistController = require('../controllers/playlistController');

router.get('/', playlistController.getAllPlaylists);
router.post('/', playlistController.createPlaylist);
router.get('/favorites', playlistController.getFavorites);
router.post('/favorites', playlistController.toggleFavorite);
router.get('/:id', playlistController.getPlaylistById);
router.delete('/:id', playlistController.deletePlaylist);
router.post('/:id/tracks', playlistController.addTrack);
router.delete('/:id/tracks/:trackId', playlistController.removeTrack);

module.exports = router;

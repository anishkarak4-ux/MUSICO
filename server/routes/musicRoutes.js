const express = require('express');
const router = express.Router();
const musicController = require('../controllers/musicController');

router.get('/search', musicController.search);
router.get('/trending', musicController.trending);
router.get('/genres/:genre', musicController.genres);
router.post('/history', musicController.recordPlay);
router.get('/history', musicController.getHistory);

module.exports = router;

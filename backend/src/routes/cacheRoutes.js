const express = require('express');
const cacheController = require('../controllers/cacheController');
const { optionalProtect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/status', cacheController.getStatus);
router.post('/clear', optionalProtect, cacheController.clear);
router.delete('/clear', optionalProtect, cacheController.clear);

module.exports = router;

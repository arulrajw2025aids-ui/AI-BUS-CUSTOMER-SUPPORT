const express = require('express');
const multer = require('multer');
const aiController = require('../controllers/aiController');
const { protect, optionalProtect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { aiRateLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validateMiddleware');
const { askAIValidator, ingestFaqValidator } = require('../validators/aiValidator');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.txt', '.md', '.json'];
    const lower = (file.originalname || '').toLowerCase();
    if (allowed.some((ext) => lower.endsWith(ext))) {
      cb(null, true);
    } else {
      cb(new Error('Only .txt, .md, and .json FAQ files are supported'));
    }
  },
});

const router = express.Router();

router.get('/health', aiController.getHealth);

router.post('/ask', optionalProtect, aiRateLimiter, askAIValidator, validate, aiController.ask);

router.post(
  '/suggest-reply/:ticketId',
  protect,
  authorizeRoles('agent', 'admin'),
  aiRateLimiter,
  aiController.suggestReply
);

router.post(
  '/ingest-faq',
  optionalProtect,
  upload.single('file'),
  ingestFaqValidator,
  validate,
  aiController.ingestFaq
);

router.get('/status', protect, authorizeRoles('admin'), aiController.getStatus);

module.exports = router;

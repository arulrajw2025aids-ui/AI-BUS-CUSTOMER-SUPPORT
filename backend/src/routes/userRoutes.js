const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { adminCreateUserValidator } = require('../validators/authValidator');

const router = express.Router();

router.use(protect);

router.get('/agents', authorizeRoles('admin', 'agent'), userController.getAgents);

router
  .route('/')
  .get(authorizeRoles('admin'), userController.getUsers)
  .post(
    authorizeRoles('admin'),
    adminCreateUserValidator,
    validate,
    userController.createUser
  );

router.patch('/:id', authorizeRoles('admin'), userController.updateUser);

module.exports = router;

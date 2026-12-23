const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, requireAdmin } = require('../middleware/auth');

router.get('/cart', authenticate, userController.getMyCart);
router.put('/cart', authenticate, userController.saveMyCart);
router.get('/library', authenticate, userController.getMyLibrary);

router.get('/', authenticate, requireAdmin, userController.getUsers);
router.post('/', authenticate, requireAdmin, userController.createUser);
router.delete('/:id', authenticate, requireAdmin, userController.deleteUser);

module.exports = router;

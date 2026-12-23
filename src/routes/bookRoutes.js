const express = require('express');
const router = express.Router();
const bookController = require('../controllers/bookController');
const { authenticate, requireAdmin, optionalAuth } = require('../middleware/auth');
const { bookFilesUpload } = require('../middleware/upload');

// Public catalog routes
router.get('/', bookController.getBooks);
router.get('/:id', bookController.getBookById);

// E-book access & download routes (handles preview & purchased signed URLs)
router.get('/:id/access', optionalAuth, bookController.getBookAccess);
router.get('/:id/signed-url', optionalAuth, bookController.getBookAccess);
router.get('/:id/download', optionalAuth, bookController.downloadBook);
router.get('/:id/download-pdf', optionalAuth, bookController.downloadBook);

// Admin-only management routes (supports both PUT and PATCH)
router.post('/', authenticate, requireAdmin, bookFilesUpload, bookController.createBook);
router.put('/:id', authenticate, requireAdmin, bookFilesUpload, bookController.updateBook);
router.patch('/:id', authenticate, requireAdmin, bookFilesUpload, bookController.updateBook);
router.delete('/:id', authenticate, requireAdmin, bookController.deleteBook);

module.exports = router;

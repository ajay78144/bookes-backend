const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, optionalAuth } = require('../middleware/auth');

// Checkout Order creation (requires authenticated user so purchases bind to email/account)
router.post('/create-order', authenticate, paymentController.createOrder);

// Checkout payment verification
router.post('/verify', optionalAuth, paymentController.verifyPayment);

// Razorpay Webhooks (note: express.raw middleware is handled in app.js or route)
router.post('/webhook', express.raw({ type: 'application/json' }), paymentController.handleWebhook);

// Compatibility alias for storefront
router.post('/create-intent', optionalAuth, paymentController.createIntent);

// Fetch order status/details for payment confirmation pages
router.get('/order/:id', optionalAuth, paymentController.getPaymentOrder);

module.exports = router;

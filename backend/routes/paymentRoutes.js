const express = require('express');
const router = express.Router();
const { protect, parkerOnly, hostOnly } = require('../middleware/authMiddleware');
const { initiatePayment, verifyPayment, getWallet, getAnalytics } = require('../controllers/paymentController');

router.post('/initiate', protect, parkerOnly, initiatePayment);
router.post('/verify', protect, parkerOnly, verifyPayment);
router.get('/wallet', protect, hostOnly, getWallet);
router.get('/wallet/analytics', protect, hostOnly, getAnalytics);

module.exports = router;

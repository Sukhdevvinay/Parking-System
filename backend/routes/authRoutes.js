const express = require('express');
const router = express.Router();
const { sendOtp, verifyOtp, completeProfile, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.put('/profile', protect, completeProfile);
router.get('/me', protect, getMe);

module.exports = router;

const express = require('express');
const router = express.Router();
const { protect, parkerOnly, hostOnly } = require('../middleware/authMiddleware');
const {
    getMyBookings, getOwnerBookings, createBooking,
    acceptBooking, declineBooking, checkIn, checkOut, getQRCode
} = require('../controllers/bookingController');

router.get('/my', protect, parkerOnly, getMyBookings);
router.get('/owner', protect, hostOnly, getOwnerBookings);
router.post('/', protect, parkerOnly, createBooking);
router.patch('/:id/accept', protect, hostOnly, acceptBooking);
router.patch('/:id/decline', protect, hostOnly, declineBooking);
router.patch('/:id/checkin', protect, hostOnly, checkIn);
router.patch('/:id/checkout', protect, hostOnly, checkOut);
router.get('/:id/qr', protect, parkerOnly, getQRCode);

module.exports = router;

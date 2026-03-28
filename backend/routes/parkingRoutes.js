const express = require('express');
const router = express.Router();
const { protect, hostOnly, parkerOnly } = require('../middleware/authMiddleware');
const { createLot, getNearbyLots, getLotById, updateLot, getMyLots } = require('../controllers/parkingController');

router.get('/nearby', protect, parkerOnly, getNearbyLots);
router.get('/my', protect, hostOnly, getMyLots);
router.get('/:id', protect, getLotById);
router.post('/', protect, hostOnly, createLot);
router.put('/:id', protect, hostOnly, updateLot);

module.exports = router;

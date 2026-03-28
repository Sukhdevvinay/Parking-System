const express = require('express');
const router = express.Router();
const { protect, parkerOnly } = require('../middleware/authMiddleware');
const User = require('../models/User');

// @GET /api/user/profile
router.get('/profile', protect, parkerOnly, (req, res) => res.json(req.user));

// @PUT /api/user/vehicles — add vehicle
router.post('/vehicles', protect, parkerOnly, async (req, res) => {
    const { type, licensePlate, isPrimary } = req.body;
    if (isPrimary) req.user.vehicles.forEach(v => (v.isPrimary = false));
    req.user.vehicles.push({ type, licensePlate, isPrimary: isPrimary || false });
    await req.user.save();
    res.status(201).json(req.user.vehicles);
});

// @DELETE /api/user/vehicles/:vehicleId
router.delete('/vehicles/:vehicleId', protect, parkerOnly, async (req, res) => {
    req.user.vehicles.pull({ _id: req.params.vehicleId });
    await req.user.save();
    res.json({ message: 'Vehicle removed' });
});

module.exports = router;

const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const ParkingLot = require('../models/ParkingLot');
const Booking = require('../models/Booking');
const { getIO } = require('../sockets/socketManager');

// @GET /api/bookings/my — Parker: get own bookings
const getMyBookings = async (req, res) => {
    const bookings = await Booking.find({ userId: req.user._id })
        .populate('parkingLotId', 'name address location pricePerHour images')
        .sort({ createdAt: -1 });
    res.json(bookings);
};

// @GET /api/bookings/owner — Host: get incoming bookings
const getOwnerBookings = async (req, res) => {
    const bookings = await Booking.find({ ownerId: req.user._id })
        .populate('userId', 'name phone vehicles')
        .populate('parkingLotId', 'name address')
        .sort({ createdAt: -1 });
    res.json(bookings);
};

// @POST /api/bookings — Parker: create booking request
const createBooking = async (req, res) => {
    const { parkingLotId, vehicleId, estimatedHours } = req.body;
    try {
        // Find vehicle from user profile
        const vehicle = req.user.vehicles.id(vehicleId);
        if (!vehicle) throw new Error('Vehicle not found in profile');

        // Atomic slot decrement — prevents double booking
        const lot = await ParkingLot.findOneAndUpdate(
            { _id: parkingLotId, availableSlots: { $gt: 0 }, isActive: true },
            { $inc: { availableSlots: -1 } },
            { new: true }
        );
        if (!lot) throw new Error('No available slots at this parking lot');

        const estimatedCost = lot.pricePerHour * estimatedHours;

        const booking = await Booking.create({
            bookingId: uuidv4(),
            checkInToken: uuidv4(),
            userId: req.user._id,
            ownerId: lot.ownerId,
            parkingLotId: lot._id,
            vehicle: { type: vehicle.type, licensePlate: vehicle.licensePlate },
            estimatedHours,
            estimatedCost,
            status: 'pending'
        });

        // Populate before emitting
        const populated = await Booking.findById(booking._id)
            .populate('userId', 'name phone')
            .populate('parkingLotId', 'name address');

        const io = getIO();
        // Notify owner of new booking
        io.to(`owner:${lot.ownerId}`).emit('booking:new', populated);
        // Broadcast updated slot count to watchers
        io.to(`lot:${parkingLotId}`).emit('slot:updated', {
            lotId: parkingLotId,
            availableSlots: lot.availableSlots
        });

        res.status(201).json(booking);
    } catch (err) {
        res.status(409).json({ message: err.message });
    }
};

// @PATCH /api/bookings/:id/accept — Host: accept
const acceptBooking = async (req, res) => {
    const booking = await Booking.findOneAndUpdate(
        { _id: req.params.id, ownerId: req.user._id, status: 'pending' },
        { status: 'accepted' },
        { new: true }
    ).populate('parkingLotId', 'name address location');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const io = getIO();
    io.to(`user:${booking.userId}`).emit('booking:accepted', {
        bookingId: booking._id,
        checkInToken: booking.checkInToken,
        lot: booking.parkingLotId
    });
    res.json(booking);
};

// @PATCH /api/bookings/:id/decline — Host: decline
const declineBooking = async (req, res) => {
    try {
        const booking = await Booking.findOneAndUpdate(
            { _id: req.params.id, ownerId: req.user._id, status: 'pending' },
            { status: 'declined' },
            { new: true }
        );
        if (!booking) throw new Error('Booking not found');

        // Return slot
        await ParkingLot.findByIdAndUpdate(
            booking.parkingLotId,
            { $inc: { availableSlots: 1 } }
        );

        const io = getIO();
        io.to(`user:${booking.userId}`).emit('booking:declined', { bookingId: booking._id });

        res.json(booking);
    } catch (err) {
        res.status(404).json({ message: err.message });
    }
};

// @PATCH /api/bookings/:id/checkin — Host: verify QR token
const checkIn = async (req, res) => {
    const { token } = req.body;
    const booking = await Booking.findOne({
        _id: req.params.id,
        ownerId: req.user._id,
        status: 'accepted',
        checkInToken: token
    });
    if (!booking) return res.status(400).json({ message: 'Invalid token or booking state' });

    booking.status = 'active';
    booking.tokenVerified = true;
    booking.actualStartTime = new Date();
    await booking.save();

    const io = getIO();
    io.to(`user:${booking.userId}`).emit('booking:checkedin', { bookingId: booking._id, startTime: booking.actualStartTime });
    res.json({ message: 'Check-in successful', booking });
};

// @PATCH /api/bookings/:id/checkout — Host: end session
const checkOut = async (req, res) => {
    const booking = await Booking.findOne({ _id: req.params.id, ownerId: req.user._id, status: 'active' })
        .populate('parkingLotId', 'pricePerHour');
    if (!booking) return res.status(404).json({ message: 'Active booking not found' });

    booking.actualEndTime = new Date();
    const durationHrs = (booking.actualEndTime - booking.actualStartTime) / 3600000;
    booking.actualCost = Math.ceil(durationHrs * booking.parkingLotId.pricePerHour);
    booking.status = 'completed';
    await booking.save();

    // Return the slot
    await ParkingLot.findByIdAndUpdate(booking.parkingLotId._id, { $inc: { availableSlots: 1 } });

    const io = getIO();
    io.to(`user:${booking.userId}`).emit('booking:completed', {
        bookingId: booking._id,
        actualCost: booking.actualCost,
        duration: durationHrs.toFixed(2)
    });
    res.json(booking);
};

// @GET /api/bookings/:id/qr — Parker: get QR token as data URL
const getQRCode = async (req, res) => {
    const QRCode = require('qrcode');
    const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const qrDataUrl = await QRCode.toDataURL(booking.checkInToken);
    res.json({ qr: qrDataUrl, token: booking.checkInToken });
};

module.exports = { getMyBookings, getOwnerBookings, createBooking, acceptBooking, declineBooking, checkIn, checkOut, getQRCode };

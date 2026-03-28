const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    bookingId: { type: String, required: true, unique: true }, // UUID v4
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', required: true },
    parkingLotId: { type: mongoose.Schema.Types.ObjectId, ref: 'ParkingLot', required: true },
    vehicle: {
        type: { type: String, enum: ['Car', 'Bike'] },
        licensePlate: String
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'declined', 'active', 'completed', 'cancelled'],
        default: 'pending'
    },
    estimatedHours: { type: Number, required: true },
    estimatedCost: { type: Number, required: true },
    actualStartTime: Date,
    actualEndTime: Date,
    actualCost: Number,
    checkInToken: { type: String, unique: true }, // UUID for QR
    tokenVerified: { type: Boolean, default: false },
    paymentStatus: {
        type: String,
        enum: ['unpaid', 'paid', 'refunded'],
        default: 'unpaid'
    },
    transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' }
}, { timestamps: true });

module.exports = mongoose.model('Booking', bookingSchema);

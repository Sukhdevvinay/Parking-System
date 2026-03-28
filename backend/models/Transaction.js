const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
    transactionId: { type: String, required: true, unique: true }, // UUID v4
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', required: true },
    totalAmount: { type: Number, required: true },
    commissionAmount: { type: Number, default: 0 },
    ownerAmount: { type: Number, default: 0 },
    paymentGatewayRef: String, // Razorpay order id
    paymentGatewayPaymentId: String,
    paymentGatewayStatus: String,
    status: {
        type: String,
        enum: ['initiated', 'success', 'failed', 'refunded'],
        default: 'initiated'
    },
    splitStatus: {
        type: String,
        enum: ['pending', 'done', 'failed'],
        default: 'pending'
    }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);

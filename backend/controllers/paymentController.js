const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const Owner = require('../models/Owner');
const crypto = require('crypto');

// Razorpay (lazy init so it works even without valid keys in dev)
let razorpayInstance = null;
const getRazorpay = () => {
    if (!razorpayInstance) {
        const Razorpay = require('razorpay');
        razorpayInstance = new Razorpay({
            key_id: process.env.RAZORPAY_KEY_ID,
            key_secret: process.env.RAZORPAY_KEY_SECRET
        });
    }
    return razorpayInstance;
};

// @POST /api/payments/initiate
const initiatePayment = async (req, res) => {
    const { bookingId } = req.body;
    const booking = await Booking.findOne({ _id: bookingId, userId: req.user._id, status: 'completed', paymentStatus: 'unpaid' });
    if (!booking) return res.status(404).json({ message: 'Completed unpaid booking not found' });

    const amount = (booking.actualCost || booking.estimatedCost) * 100; // paise

    // Create Razorpay order
    const order = await getRazorpay().orders.create({
        amount,
        currency: 'INR',
        receipt: `booking_${bookingId}`,
        payment_capture: 1
    });

    // Create transaction record
    const txn = await Transaction.create({
        transactionId: uuidv4(),
        bookingId: booking._id,
        userId: req.user._id,
        ownerId: booking.ownerId,
        totalAmount: booking.actualCost || booking.estimatedCost,
        paymentGatewayRef: order.id,
        status: 'initiated'
    });

    res.json({ orderId: order.id, amount, transactionId: txn.transactionId, key: process.env.RAZORPAY_KEY_ID });
};

// @POST /api/payments/verify — Razorpay webhook / client verification
const verifyPayment = async (req, res) => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, transactionId } = req.body;

    // Signature verification
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body).digest('hex');

    if (expectedSignature !== razorpay_signature) {
        return res.status(400).json({ message: 'Payment signature invalid' });
    }

    try {
        // Idempotency guard — only process if still 'initiated'
        const txn = await Transaction.findOneAndUpdate(
            { transactionId, status: 'initiated' },
            { status: 'success', paymentGatewayPaymentId: razorpay_payment_id, paymentGatewayStatus: 'paid' },
            { new: true }
        );
        if (!txn) throw new Error('Transaction already processed');

        // Commission split
        const COMMISSION = parseFloat(process.env.COMMISSION_RATE || 0.10);
        const commission = Math.round(txn.totalAmount * COMMISSION);
        const ownerPayout = txn.totalAmount - commission;

        // Credit owner wallet
        await Owner.findByIdAndUpdate(txn.ownerId, { $inc: { walletBalance: ownerPayout } });

        // Mark split done with amounts
        await Transaction.findByIdAndUpdate(txn._id, {
            splitStatus: 'done',
            commissionAmount: commission,
            ownerAmount: ownerPayout
        });

        // Mark booking paid
        await Booking.findByIdAndUpdate(txn.bookingId, { paymentStatus: 'paid', transactionId: txn._id });

        res.json({ message: 'Payment verified and wallet updated', ownerPayout, commission });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// @GET /api/wallet — Owner: wallet + earnings
const getWallet = async (req, res) => {
    const txns = await Transaction.find({ ownerId: req.user._id, splitStatus: 'done' })
        .populate('bookingId', 'bookingId createdAt')
        .sort({ createdAt: -1 });
    res.json({ balance: req.user.walletBalance, transactions: txns });
};

// @GET /api/wallet/analytics — Owner: daily/weekly/monthly revenue
const getAnalytics = async (req, res) => {
    const now = new Date();
    const dayStart = new Date(now.setHours(0, 0, 0, 0));
    const weekStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const agg = (since) => Transaction.aggregate([
        { $match: { ownerId: req.user._id, splitStatus: 'done', createdAt: { $gte: since } } },
        { $group: { _id: null, total: { $sum: '$ownerAmount' }, count: { $sum: 1 } } }
    ]);

    const [day, week, month] = await Promise.all([agg(dayStart), agg(weekStart), agg(monthStart)]);
    res.json({
        daily: day[0] || { total: 0, count: 0 },
        weekly: week[0] || { total: 0, count: 0 },
        monthly: month[0] || { total: 0, count: 0 }
    });
};

module.exports = { initiatePayment, verifyPayment, getWallet, getAnalytics };

const mongoose = require('mongoose');

const ownerSchema = new mongoose.Schema({
    name: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, unique: true, sparse: true },
    googleId: { type: String, sparse: true },
    role: { type: String, default: 'host' },
    isVerified: { type: Boolean, default: false },
    walletBalance: { type: Number, default: 0 },
    otp: String,
    otpExpiry: Date,
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Owner', ownerSchema);

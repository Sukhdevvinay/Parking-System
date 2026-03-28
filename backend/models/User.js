const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
    type: { type: String, enum: ['Car', 'Bike'], required: true },
    licensePlate: { type: String, required: true, uppercase: true, trim: true },
    isPrimary: { type: Boolean, default: false }
});

const userSchema = new mongoose.Schema({
    name: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, unique: true, sparse: true },
    googleId: { type: String, sparse: true },
    role: { type: String, default: 'parker' },
    vehicles: [vehicleSchema],
    walletBalance: { type: Number, default: 0 },
    otp: String,
    otpExpiry: Date,
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);

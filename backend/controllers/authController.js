const User = require('../models/User');
const Owner = require('../models/Owner');
const { generateToken } = require('../middleware/authMiddleware');

// Stub OTP sender — replace with real Twilio in production
const sendOTP = async (phone, otp) => {
    console.log(`📱 [OTP STUB] Sending ${otp} to ${phone}`);
    // Real: await twilioClient.messages.create({ body: `Your ParkEase OTP: ${otp}`, from: process.env.TWILIO_PHONE, to: phone });
};

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// @POST /api/auth/send-otp
const sendOtp = async (req, res) => {
    const { phone, role } = req.body; // role: 'parker' | 'host'
    if (!phone) return res.status(400).json({ message: 'Phone required' });

    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    const Model = role === 'host' ? Owner : User;
    let account = await Model.findOne({ phone });
    if (!account) {
        account = await Model.create({ phone, otp, otpExpiry, role: role === 'host' ? 'host' : 'parker' });
    } else {
        account.otp = otp;
        account.otpExpiry = otpExpiry;
        await account.save();
    }

    await sendOTP(phone, otp);
    res.json({ message: 'OTP sent successfully', dev_otp: otp }); // remove dev_otp in production
};

// @POST /api/auth/verify-otp
const verifyOtp = async (req, res) => {
    const { phone, otp, role } = req.body;
    const Model = role === 'host' ? Owner : User;
    const account = await Model.findOne({ phone });

    if (!account) return res.status(404).json({ message: 'Account not found' });
    if (account.otp !== otp) return res.status(400).json({ message: 'Invalid OTP' });
    if (account.otpExpiry < new Date()) return res.status(400).json({ message: 'OTP expired' });

    account.otp = undefined;
    account.otpExpiry = undefined;
    await account.save();

    const token = generateToken(account._id, account.role);
    res.json({ token, user: { id: account._id, name: account.name, phone: account.phone, role: account.role } });
};

// @PUT /api/auth/complete-profile
const completeProfile = async (req, res) => {
    const { name, email } = req.body;
    req.user.name = name || req.user.name;
    req.user.email = email || req.user.email;
    await req.user.save();
    res.json({ message: 'Profile updated', user: req.user });
};

// @GET /api/auth/me
const getMe = async (req, res) => {
    res.json(req.user);
};

module.exports = { sendOtp, verifyOtp, completeProfile, getMe };

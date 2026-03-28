const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Owner = require('../models/Owner');

const protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            // Check both tables
            req.user = await User.findById(decoded.id).select('-otp -otpExpiry');
            if (!req.user) {
                req.user = await Owner.findById(decoded.id).select('-otp -otpExpiry');
            }
            if (!req.user) return res.status(401).json({ message: 'User not found' });
            next();
        } catch (err) {
            return res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }
    if (!token) return res.status(401).json({ message: 'Not authorized, no token' });
};

const parkerOnly = (req, res, next) => {
    if (req.user && req.user.role === 'parker') return next();
    return res.status(403).json({ message: 'Access denied: Parkers only' });
};

const hostOnly = (req, res, next) => {
    if (req.user && req.user.role === 'host') return next();
    return res.status(403).json({ message: 'Access denied: Hosts only' });
};

const generateToken = (id, role) =>
    jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '7d' });

module.exports = { protect, parkerOnly, hostOnly, generateToken };

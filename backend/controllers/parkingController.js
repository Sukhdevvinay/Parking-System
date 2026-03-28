const ParkingLot = require('../models/ParkingLot');

// @POST /api/parking — Host: create lot
const createLot = async (req, res) => {
    const { name, address, coordinates, totalSlots, pricePerHour, amenities, vehicleTypes, images } = req.body;
    const lot = await ParkingLot.create({
        ownerId: req.user._id,
        name, address,
        location: { type: 'Point', coordinates },
        totalSlots,
        availableSlots: totalSlots,
        pricePerHour,
        amenities: amenities || [],
        vehicleTypes: vehicleTypes || ['Both'],
        images: images || []
    });
    res.status(201).json(lot);
};

// @GET /api/parking/nearby — find lots by location
const getNearbyLots = async (req, res) => {
    const { lat, lng, radius = 5000 } = req.query; // radius in meters, default 5km
    if (!lat || !lng) return res.status(400).json({ message: 'lat and lng required' });

    const lots = await ParkingLot.find({
        isActive: true,
        location: {
            $near: {
                $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
                $maxDistance: parseInt(radius)
            }
        }
    }).populate('ownerId', 'name');

    // Calculate distance for each lot
    const R = 6371000;
    const lotsWithDistance = lots.map(lot => {
        const [lotLng, lotLat] = lot.location.coordinates;
        const dLat = ((lotLat - lat) * Math.PI) / 180;
        const dLng = ((lotLng - lng) * Math.PI) / 180;
        const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat * Math.PI) / 180) * Math.cos((lotLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
        const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return { ...lot.toObject(), distanceMeters: Math.round(dist) };
    });

    res.json(lotsWithDistance);
};

// @GET /api/parking/:id — single lot
const getLotById = async (req, res) => {
    const lot = await ParkingLot.findById(req.params.id).populate('ownerId', 'name phone');
    if (!lot) return res.status(404).json({ message: 'Lot not found' });
    res.json(lot);
};

// @PUT /api/parking/:id — Host: update lot
const updateLot = async (req, res) => {
    const lot = await ParkingLot.findOneAndUpdate(
        { _id: req.params.id, ownerId: req.user._id },
        req.body,
        { new: true }
    );
    if (!lot) return res.status(404).json({ message: 'Lot not found' });
    res.json(lot);
};

// @GET /api/parking/my — Host: get own lots
const getMyLots = async (req, res) => {
    const lots = await ParkingLot.find({ ownerId: req.user._id });
    res.json(lots);
};

module.exports = { createLot, getNearbyLots, getLotById, updateLot, getMyLots };

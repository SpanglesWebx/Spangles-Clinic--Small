import Room from "../models/Room.js";
import RoomBooking from "../models/RoomBooking.js";
import IPRecord from "../models/IPRecord.js";

// Helper to update cleaning status based on time
const updateCleaningStatuses = async () => {
    const now = new Date();
    await Room.updateMany(
        { status: 'Cleaning', cleaningUntil: { $lte: now } },
        { $set: { status: 'Available', cleaningUntil: null, category: null, patientId: null } }
    );
};

export const getRooms = async (req, res) => {
    try {
        await updateCleaningStatuses();
        const rooms = await Room.find();
        res.json(rooms);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const createRoom = async (req, res) => {
    try {
        const { id, type, feature, block, floor, category, price } = req.body;
        if (!id || !type) {
            return res.status(400).json({ success: false, message: 'ID and Type are required.' });
        }
        
        const existingRoom = await Room.findOne({ id });
        if (existingRoom) {
            return res.status(400).json({ success: false, message: 'Room ID already exists.' });
        }

        const newRoom = new Room({
            id,
            type,
            feature,
            block,
            floor,
            category,
            price: price || 0,
            status: 'Available'
        });
        
        await newRoom.save();
        res.json({ success: true, room: newRoom });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const allocateRoom = async (req, res) => {
    try {
        const { patientId, type, feature, roomId, category } = req.body;
        console.log("allocateRoom called with:", { patientId, type, feature, roomId, category });
        await updateCleaningStatuses();

        let room;
        if (roomId) {
            room = await Room.findOne({ id: roomId, status: 'Available' });
            if (!room) {
               // Maybe the room exists but is not available?
               const existing = await Room.findOne({ id: roomId });
               console.log("Room requested was", roomId, "existing status:", existing?.status, "patientId:", existing?.patientId);
               if (existing && existing.status === 'Occupied' && existing.patientId === patientId) {
                   // Patient already occupies this room, consider it a success!
                   console.log("Patient already occupies this room, returning success.");
                   return res.json({ success: true, room: existing, booking: null, alreadyOccupied: true });
               }
            }
        } else {
            const query = { status: 'Available' };
            if (type && type !== 'All') query.type = type;
            if (feature && feature !== 'All') query.feature = feature;
            room = await Room.findOne(query);
        }

        if (room) {
            room.status = 'Occupied';
            room.patientId = patientId;
            room.category = category || room.category || 'General';
            room.checkIn = new Date();
            await room.save();

            const booking = new RoomBooking({
                patientId,
                roomId: room.id,
                checkIn: room.checkIn,
                status: 'Active',
                category: room.category
            });
            await booking.save();

            const ipNumber = `IP-${patientId.substring(0, 6)}`.toUpperCase();
            await IPRecord.findOneAndUpdate(
                { ipNumber },
                { 
                    $setOnInsert: { patientId, status: 'Admitted' },
                    $set: { roomNo: room.id, ward: room.category || room.type || 'General Ward' }
                },
                { upsert: true }
            );

            res.json({ success: true, room, booking });
        } else {
            console.log("No matching room found to allocate.");
            res.status(404).json({ success: false, message: `Room ${roomId || ''} not available or no matching rooms found.` });
        }
    } catch (error) {
        console.error("allocateRoom error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export const vacateRoom = async (req, res) => {
    try {
        const { roomId } = req.body;
        const room = await Room.findOne({ id: roomId });
        
        if (room && room.status === 'Occupied') {
            room.status = 'Cleaning';
            const oldPatientId = room.patientId;
            room.patientId = null;
            // 2 hours cleaning time
            room.cleaningUntil = new Date(Date.now() + 2 * 60 * 60 * 1000);
            await room.save();

            // Update booking status
            await RoomBooking.findOneAndUpdate(
                { roomId, patientId: oldPatientId, status: 'Active' },
                { $set: { status: 'Completed', checkOut: new Date() } }
            );

            res.json({ success: true, room });
        } else {
            res.status(400).json({ success: false, message: 'Room not found or not occupied.' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const updateStatus = async (req, res) => {
    try {
        const { roomId, status, reason, reservedBy, reservationTime } = req.body;
        const room = await Room.findOne({ id: roomId });
        
        if (room) {
            room.status = status;
            if (status === 'Reserved') {
                room.reservedBy = reservedBy;
                room.reservationTime = reservationTime;
                room.statusReason = reason;
            } else if (status === 'Available') {
                room.reservedBy = null;
                room.reservationTime = null;
                room.statusReason = null;
                room.patientId = null;
            }
            await room.save();
            res.json({ success: true, room });
        } else {
            res.status(404).json({ success: false, message: 'Room not found.' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const updateOccupancy = async (req, res) => {
    try {
        const { roomId, plannedVacateTime } = req.body;
        const room = await Room.findOne({ id: roomId });
        
        if (room && room.status === 'Occupied') {
            room.plannedVacateTime = plannedVacateTime;
            await room.save();
            res.json({ success: true, room });
        } else {
            res.status(400).json({ success: false, message: 'Room not occupied.' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const createRoomsBulk = async (req, res) => {
    try {
        const { rooms } = req.body;
        console.log(`Attempting to bulk create ${rooms?.length} rooms`);
        
        if (!rooms || !Array.isArray(rooms)) {
            return res.status(400).json({ success: false, message: 'Rooms array is required.' });
        }

        // Check for existing room IDs
        const ids = rooms.map(r => r.id);
        const existingRooms = await Room.find({ id: { $in: ids } });
        if (existingRooms.length > 0) {
            const existingIds = existingRooms.map(r => r.id);
            console.log('Conflict: Some room IDs already exist:', existingIds);
            return res.status(400).json({ 
                success: false, 
                message: `The following Room IDs already exist: ${existingIds.join(', ')}` 
            });
        }

        const formattedRooms = rooms.map(room => ({
            ...room,
            status: room.status || 'Available'
        }));

        const result = await Room.insertMany(formattedRooms);
        console.log(`Successfully created ${result.length} rooms`);
        res.json({ success: true, message: `${result.length} rooms created successfully.` });
    } catch (error) {
        console.error('Bulk creation error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteAllRooms = async (req, res) => {
    try {
        await Room.deleteMany({});
        await RoomBooking.deleteMany({}); // Also clear bookings
        res.json({ success: true, message: 'All rooms and bookings cleared successfully.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// Optional: Seed initial rooms
export const seedRooms = async (req, res) => {
    try {
        // Disabled default seeding to allow fresh start
        res.json({ success: true, message: 'Seeding is currently disabled for a fresh start.' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

export const getBookings = async (req, res) => {
    try {
        const bookings = await RoomBooking.find().sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

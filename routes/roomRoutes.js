import express from "express";
import { 
    getRooms, 
    createRoom, 
    allocateRoom, 
    vacateRoom, 
    updateStatus, 
    updateOccupancy,
    seedRooms,
    createRoomsBulk,
    deleteAllRooms,
    getBookings
} from "../controllers/roomController.js";

const router = express.Router();

router.get("/", getRooms);
router.get("/bookings", getBookings);
router.post("/", createRoom);
router.post("/bulk", createRoomsBulk);
router.post("/allocate", allocateRoom);
router.post("/vacate", vacateRoom);
router.post("/status", updateStatus);
router.post("/update-occupancy", updateOccupancy);
router.post("/seed", seedRooms);
router.delete("/all", deleteAllRooms);

export default router;

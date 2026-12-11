
import express from "express";

import {
    createEvent,
    getAllEvents,
    getEventById,
    updateEvent,
    deleteEvent,
    getMyEvents
} from "../controllers/eventController.js";

import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Get all events (Public)
router.get("/", getAllEvents);

// Get my events (Protected)
router.get("/my-events", authMiddleware, getMyEvents);

// Get single event (Public)
router.get("/:id", getEventById);

// Create event (Protected)
router.post("/", authMiddleware, createEvent);

// Update event (Protected)
router.put("/:id", authMiddleware, updateEvent);

// Delete event (Protected)
router.delete("/:id", authMiddleware, deleteEvent);

export default router;

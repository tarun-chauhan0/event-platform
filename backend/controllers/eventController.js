
import Event from "../models/Event.js";

// CREATE EVENT
export const createEvent = async (req, res) => {
    try {
        const { title, description, date, location, category, image } = req.body;

        if (!title || !description || !date || !location || !category) {
            return res.status(400).json({
                message: "Please fill all required fields"
            });
        }

        const event = await Event.create({
            title,
            description,
            date,
            location,
            category,
            image,
            createdBy: req.user.id
        });

        res.status(201).json({
            message: "Event created successfully",
            event
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// GET ALL EVENTS
export const getAllEvents = async (req, res) => {
    try {
        const events = await Event.find()
            .populate("createdBy", "firstName lastName email");

        res.status(200).json({
            message: "Events fetched successfully",
            events
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// GET SINGLE EVENT
export const getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id)
            .populate("createdBy", "firstName lastName email");

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        res.status(200).json({
            message: "Event fetched successfully",
            event
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// UPDATE EVENT
export const updateEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        if (event.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not authorized to update this event"
            });
        }

        const updatedEvent = await Event.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        res.status(200).json({
            message: "Event updated successfully",
            event: updatedEvent
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// DELETE EVENT
export const deleteEvent = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        if (event.createdBy.toString() !== req.user.id) {
            return res.status(403).json({
                message: "You are not authorized to delete this event"
            });
        }

        await Event.findByIdAndDelete(req.params.id);

        res.status(200).json({
            message: "Event deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};


// Get events created by the logged-in user
export const getMyEvents = async (req, res) => {
    try {
        const events = await Event.find({
            createdBy: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            message: "My events fetched successfully",
            events
        });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching my events",
            error: error.message
        });
    }
};

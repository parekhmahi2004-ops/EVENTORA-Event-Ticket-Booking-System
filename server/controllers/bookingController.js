const Booking = require('../models/Bookings.js');
const OTP = require('../models/OTP');
const Event = require('../models/Event');
const { sendOTPEmail, sendBookingEmail } = require('../utils/email');

const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

exports.sendBookingOTP = async (req, res) => {
    try {
        const otp = generateOTP();
        await OTP.findOneAndDelete({ email: req.user.email, action: 'event_booking' });
        await OTP.create({ email: req.user.email, otp, action: 'event_booking' });
        await sendOTPEmail(req.user.email, otp, 'Event Booking');
        return res.json({ message: 'OTP sent to email' });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

exports.bookEvent = async (req, res) => {
    try {
        const { eventId, seats = 1, otp } = req.body;
        const otpRecord = await OTP.findOne({ email: req.user.email, action: 'event_booking' });

        if (!otpRecord || otpRecord.otp !== String(otp)) {
            return res.status(400).json({ error: 'Invalid or expired OTP' });
        }

        const seatCount = Number(seats);
        if (!Number.isInteger(seatCount) || seatCount < 1) {
            return res.status(400).json({ error: 'Invalid seat count' });
        }

        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        if (event.totalSeats < seatCount) {
            return res.status(400).json({ error: 'Not enough seats available' });
        }

        const existingBooking = await Booking.findOne({
            user: req.user._id,
            eventId,
            status: { $ne: 'canceled' }
        });
        if (existingBooking) {
            return res.status(400).json({ error: 'You have already booked this event' });
        }

        const booking = await Booking.create({
            user: req.user._id,
            eventId,
            seats: seatCount,
            status: 'pending',
            paymentStatus: 'not_paid',
            amount: event.ticketPrice * seatCount
        });

        await OTP.deleteMany({ email: req.user.email, action: 'event_booking' });
        return res.status(201).json({
            message: 'Booking created, please check your email for instructions to proceed to payment',
            bookingId: booking._id
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

exports.confirmBooking = async (req, res) => {
    try {
        const { paymentStatus } = req.body;
        if (!['paid', 'not_paid'].includes(paymentStatus)) {
            return res.status(400).json({ error: 'Invalid payment status' });
        }

        const booking = await Booking.findById(req.params.id).populate('eventId user');
        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        if (booking.status === 'confirmed') {
            return res.status(400).json({ error: 'Booking is already confirmed' });
        }

        if (booking.status === 'canceled') {
            return res.status(400).json({ error: 'Canceled bookings cannot be confirmed' });
        }

        const event = booking.eventId;
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        const seatCount = Number(booking.seats) || 1;
        if (event.totalSeats < seatCount) {
            return res.status(400).json({ error: 'No enough seats available for this event' });
        }

        booking.status = 'confirmed';
        booking.paymentStatus = paymentStatus;
        await booking.save();

        event.totalSeats -= seatCount;
        await event.save();

        const recipient = booking.user && booking.user.email ? booking.user.email : req.user.email;
        await sendBookingEmail(recipient, booking, 'Booking Confirmation');
        return res.json({ message: 'Booking confirmed' });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

exports.getmyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ user: req.user._id }).populate('eventId');
        return res.json(bookings);
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        if (booking.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ error: 'You are not authorized to cancel this booking' });
        }

        if (booking.status === 'canceled') {
            return res.status(400).json({ error: 'Booking is already canceled' });
        }

        const wasConfirmed = booking.status === 'confirmed';
        booking.status = 'canceled';
        await booking.save();

        if (wasConfirmed) {
            const event = await Event.findById(booking.eventId);
            if (event) {
                event.totalSeats += Number(booking.seats) || 1;
                await event.save();
            }
        }

        return res.json({ message: 'Booking canceled' });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};
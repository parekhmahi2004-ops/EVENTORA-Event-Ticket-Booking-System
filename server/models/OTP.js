const  mongoose = require("mongoose");
const { createTestAccount } = require("nodemailer");

const otpSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true
    },
    otp: {
        type: String,
        required: true
    },

    action: {
        type: String,
        enum: ['account_verification', 'event_booking'],
        required: true
    },

    createAt: {
        type: Date,
        default: Date.now,
        expires: 300 // OTP expires after 5 minutes
    }
});

module.exports = mongoose.model('OTP', otpSchema);
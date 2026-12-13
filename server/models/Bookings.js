const mongoose = require('mongoose');
const bookingSchema = new mongoose.Schema({
  userID: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  eventID: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
   status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled'],
   },

   paymentStatus: {
    type: String,
    enum: ['non_paid', 'paid'],
    default: 'non_paid'
   },

   amount: {
    type: Number,
    required: true
   }

},
{ timestamps: true });


module.exports = mongoose.model('Booking', bookingSchema);
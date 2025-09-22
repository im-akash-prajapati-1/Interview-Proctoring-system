const mongoose = require('mongoose');

const LogSchema = new mongoose.Schema({
  candidateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate' },
  type: { type: String, required: true }, // e.g., 'looking_away', 'no_face', 'multiple_faces', 'object:cell phone'
  timestamp: { type: Date, default: Date.now },
  details: { type: Object } // e.g., {duration: 6, bbox: {...}}
});

module.exports = mongoose.model('Log', LogSchema);

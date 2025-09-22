const mongoose = require('mongoose');

const CandidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  videos: [
    {
      url: String,
      public_id: String,
      uploadedAt: { type: Date, default: Date.now }
    }
  ]
});

module.exports = mongoose.model('Candidate', CandidateSchema);

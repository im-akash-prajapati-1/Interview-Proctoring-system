const Candidate = require('../models/Candidate');
const Log = require('../models/Log');

// Get all candidates with session info
exports.getCandidates = async (req, res) => {
  try {
    const candidates = await Candidate.find().sort({ createdAt: -1 });
    const data = await Promise.all(
      candidates.map(async c => {
        const logCount = await Log.countDocuments({ candidateId: c._id });
        return {
          id: c._id,
          name: c.name,
          email: c.email,
          createdAt: c.createdAt,
          logCount
        };
      })
    );
    res.json({ success: true, candidates: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

const Log = require('../models/Log');
const Candidate = require('../models/Candidate');

exports.createLog = async (req, res) => {
  try {
    const { candidateId, name, email, type, details } = req.body;

    let candidate;
    if (candidateId) {
      const byId = await Candidate.findById(candidateId);
      if (byId && byId.name === name && byId.email === email) {
        candidate = byId;
      }
    }
    if (!candidate) {
      candidate = await Candidate.findOne({ name, email });
    }
    if (!candidate) {
      candidate = new Candidate({ name, email });
      await candidate.save();
    }
    const log = new Log({
      candidateId: candidate._id,
      type,
      details,
      timestamp: new Date()
    });
    await log.save();

    res.json({ success: true, log });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};

exports.getLogsByCandidate = async (req, res) => {
  try {
    const { candidateId } = req.params;
    const logs = await Log.find({ candidateId }).sort({ timestamp: 1 });
    res.json({ success: true, logs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

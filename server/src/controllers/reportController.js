const Log = require('../models/Log');
const Candidate = require('../models/Candidate');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

function calculateIntegrityScore(logs, durationSeconds) {
  let score = 100;
  let focusLostCount = logs.filter(l => l.type === 'looking_away' || l.type === 'no_face').length;
  let phoneCount = logs.filter(l => l.type.startsWith('object:')).length;
  score -= Math.min(50, focusLostCount * 5);
  score -= Math.min(30, phoneCount * 10);
  if (score < 0) score = 0;
  return score;
}

exports.generateReport = async (req, res) => {
  try {
    const { candidateId } = req.params;
    const candidate = await Candidate.findById(candidateId);
    if (!candidate) return res.status(404).json({ success: false, error: 'Candidate not found' });

    const logs = await Log.find({ candidateId }).sort({ timestamp: 1 });

    let start = logs.length ? logs[0].timestamp : new Date();
    let end = logs.length ? logs[logs.length - 1].timestamp : new Date();
    const durationSeconds = Math.round((new Date(end) - new Date(start)) / 1000);

    const integrityScore = calculateIntegrityScore(logs, durationSeconds);

    const doc = new PDFDocument();
    const fileName = `report-${candidateId}-${Date.now()}.pdf`;
    const filePath = path.join(__dirname, '..', '..', 'uploads', fileName);

    fs.mkdirSync(path.join(__dirname, '..', '..', 'uploads'), { recursive: true });

    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    doc.fontSize(20).text('Proctoring Report', { align: 'center' });
    doc.moveDown();

    doc.fontSize(12).text(`Candidate Name: ${candidate.name}`);
    doc.text(`Email: ${candidate.email || 'N/A'}`);
    doc.text(`Generated At: ${new Date().toLocaleString()}`);
    doc.text(`Interview Duration (sec): ${durationSeconds}`);
    doc.text(`Integrity Score: ${integrityScore}`);
    doc.moveDown();

    if (candidate.videos && candidate.videos.length > 0) {
      doc.fontSize(14).text('Uploaded Videos:', { underline: true });
      candidate.videos.forEach(v => {
        const uploadedAt = v.uploadedAt ? new Date(v.uploadedAt).toLocaleString() : 'Unknown time';
        doc.fontSize(10)
          .fillColor('blue')
          .text(`${uploadedAt} — ${v.url}`, { link: v.url, underline: true });
        doc.fillColor('black');
      });
      doc.moveDown();
    }
    doc.fontSize(14).text('Events:', { underline: true });
    logs.forEach((l) => {
      const time = new Date(l.timestamp).toLocaleString();
      let detailsText = '';

      if (l.type.startsWith('object:')) {
        detailsText = `Detected ${l.type.replace('object:', '')}`;
      } else if (l.type === 'looking_away') {
        detailsText = `Candidate looked away for ${(l.details?.since / 1000).toFixed(1)}s`;
      } else if (l.type === 'no_face') {
        detailsText = `No face detected for ${(l.details?.since / 1000).toFixed(1)}s`;
      } else if (l.type.includes('recording')) {
        detailsText = l.type.replace('_', ' ');
      } else if (l.type === 'video_uploaded') {
        detailsText = l.details?.url ? `Video uploaded → ${l.details.url}` : JSON.stringify(l.details || {});
      } else {
        detailsText = JSON.stringify(l.details || {});
      }

      doc.fontSize(10).text(`${time} — ${l.type} — ${detailsText}`);
    });

    doc.end();

    stream.on('finish', () => {
      res.download(filePath, fileName, (err) => {
        if (err) console.error(err);
      });
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

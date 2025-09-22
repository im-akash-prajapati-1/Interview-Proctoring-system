const express = require('express');
const router = express.Router();
const multer = require('multer');
const uploadController = require('./controllers/uploadController');
const { createLog, getLogsByCandidate } = require('./controllers/logController');
const { generateReport } = require('./controllers/reportController');
const { getCandidates } = require('./controllers/candidateController');

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 } 
});

router.post('/logs', createLog);
router.get('/logs/:candidateId', getLogsByCandidate);

router.post('/upload-video', upload.single('video'), uploadController.uploadVideoToCloudinary);

router.get('/report/:candidateId', generateReport);
router.get('/candidates', getCandidates);

module.exports = router;

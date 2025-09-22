const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');
const Candidate = require('../models/Candidate');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

exports.uploadVideoToCloudinary = (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file provided' });

    const { candidateId, name, email } = req.body;
    const resolveCandidate = async () => {
      let candidate = null;
      if (candidateId) {
        try {
          candidate = await Candidate.findById(candidateId);
        } catch (e) {
          candidate = null;
        }
      }

      if (!candidate && name && email) {
        candidate = await Candidate.findOne({ name, email });
      }

      if (!candidate) {
        if(name && email) {
          candidate = new Candidate({ name, email });
          await candidate.save();
        }else{
          return res.status(400).json({ success: false, error: 'Candidate information missing' });
        }
      }
      return candidate;
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      { resource_type: 'video', folder: 'proctoring_videos' },
      async (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          return res.status(500).json({ success: false, error: 'Cloudinary upload failed' });
        }

        try {
          const candidate = await resolveCandidate();

          candidate.videos = candidate.videos || [];
          candidate.videos.push({
            url: result.secure_url,
            public_id: result.public_id,
            uploadedAt: new Date()
          });
          await candidate.save();
          return res.json({ success: true, url: result.secure_url, public_id: result.public_id, candidateId: candidate._id });
        } catch (err) {
          console.error('Saving candidate/video error:', err);
          return res.status(500).json({ success: false, error: 'Saving video metadata failed' });
        }
      }
    );

    streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
  } catch (err) {
    console.error('uploadVideoToCloudinary exception:', err);
    return res.status(500).json({ success: false, error: 'Upload failed' });
  }
};

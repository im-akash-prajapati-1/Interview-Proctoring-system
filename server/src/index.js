require('dotenv').config();
const express = require('express');
const connectDB = require('./db');
const routes = require('./routes');
const morgan = require('morgan');
const cors = require('cors');
const path = require('path');

const allowedOrigins = [
  "http://localhost:5173",
  "https://video-proctoring-system-g069bz48j.vercel.app",
];

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));
app.use(morgan('dev'));

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI

connectDB(MONGO_URI);

app.use('/api', require('./routes'));

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

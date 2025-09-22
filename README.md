# 🎥 Video Proctoring System

A **MERN stack** application for conducting online interviews and assessments with **AI-powered proctoring features**.  
It uses **TensorFlow.js** models to detect candidate focus, multiple faces, and restricted objects in real time, and uploads interview recordings to **Cloudinary** for permanent storage.  

---

## 🚀 Features

- 🔐 **Candidate Authentication**: Candidate must enter **name & email** before starting.
- 🎥 **Live Video Recording**: Records candidate video/audio with webcam.
- 🤖 **AI-powered Detection**:
  - No face detection (> 10s)
  - Multiple faces detection
  - Looking away (> 5s)
  - Object detection (phones, books, laptops, etc.)
- ⚡ **Real-time Alerts & Logs** displayed in the interviewer’s dashboard.
- ☁️ **Cloud Storage (Cloudinary)**: Stores interview recordings securely, returns permanent video links.
- 📊 **Report Generation (PDF)**:
  - Candidate details
  - Integrity score
  - Timeline of events (logs)
  - Video URLs for review
- 📂 **Session Management**: Each candidate session stored separately.  
  Recruiters can view/download reports of all candidates anytime.

---

## 🛠️ Tech Stack

### Frontend
- React (Vite)
- React Webcam
- Tailwind CSS / Custom CSS
- Axios

### Backend
- Node.js + Express
- MongoDB (Atlas)
- Mongoose
- Cloudinary (video storage)
- Multer (in-memory upload)
- PDFKit (report generation)

### AI / ML
- TensorFlow.js
- BlazeFace (face detection)
- CocoSSD (object detection)

---

## 📂 Project Structure

```bash
video-proctoring/
│
├── client/ # React frontend
│ ├── src/
│ │ ├── pages/
│ │ │ └── InterviewScreen.jsx
│ │ │ └── interviewScreen.css
│ │ ├── App.jsx
│ │ ├── App.css
│ │ ├── index.css
│ │ └── main.jsx
│ ├── .env
│ ├──.gitignore
│ └── public/
│
├── server/ # Express backend
│ ├── models/
│ │ ├── Candidate.js
│ │ └── Log.js
│ ├── controllers/
│ │ ├── logController.js
│ │ ├── candidateController.js
│ │ ├── reportController.js
│ │ └── uploadController.js
│ ├── routes.js
│ ├── db.js
│ └── index.js
│
├── README.md
└── .env # Environment variables (ignored)
```
---

## ⚙️ Setup Instructions

### 🔑 Prerequisites
- Node.js (v18+ recommended)
- MongoDB Atlas account
- Cloudinary account (free tier is enough)
- Git

### 🔧 Installation

1. **Clone repository**
   ```bash
   git clone https://github.com/im-akash-prajapati-1/video-proctoring.git
   cd video-proctoring
   
2. **Setup backend**
   ```bash
   cd server
   npm install
   ```
   **Create .env in server/:**
   ```bash
   PORT=5000
   MONGODB_URI=your_mongodb_connection_string
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   CLIENT_ORIGIN=http://localhost:5173
   ```
   **Start server:**
   ```bash
   npm run dev
   ```
3. **Setup frontend**
   ```bash
   cd client
   npm install
   ```
   **Create .env in client/:**
   ```bash
   VITE_API_URL=http://localhost:5000/api
   ```
   **Start client:**
   ```bash
   npm run dev
   ```
### **📊 Sample Report**

- Generated reports include:
- Candidate name & email
- Session start/end
- Integrity score
- Logs (events with timestamps)
- Uploaded video links

**🔒 Security Notes**

- .env is ignored in Git.
- Rotate MongoDB / Cloudinary secrets if .env was ever exposed.
- Client uses only VITE_API_URL (safe), while sensitive keys remain on server.

**👨‍💻 Author**

Akash Prajapati

**📜 License**

This project is for educational & assignment purposes. Free to use with attribution.

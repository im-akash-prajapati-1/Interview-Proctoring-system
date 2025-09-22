import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
import * as blazeface from '@tensorflow-models/blazeface';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';
import axios from 'axios';
import './interviewScreen.css';

const SERVER = import.meta.env.VITE_API_URL;
console.log("SERVER:", SERVER);

const videoConstraints = {
  width: 960,
  height: 540,
  facingMode: "user"
};

export default function InterviewScreen() {
  const webcamRef = useRef(null);
  const [faceModel, setFaceModel] = useState(null);
  const [objModel, setObjModel] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const [candidateId, setCandidateId] = useState(null);
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [allCandidates, setAllCandidates] = useState([]);

  const LOOK_AWAY_THRESHOLD = 5000;
  const NO_FACE_THRESHOLD = 10000;

  const lastFaceSeenRef = useRef(Date.now());
  const lastLookingAtRef = useRef(Date.now());
  const facePresentRef = useRef(false);

  useEffect(() => {
    const load = async () => {
      const f = await blazeface.load();
      setFaceModel(f);
      const o = await cocoSsd.load();
      setObjModel(o);
      console.log('Models loaded');
    };
    load();
  }, []);

  useEffect(() => {
    let interval = null;
    if (faceModel && objModel) {
      interval = setInterval(() => {
        analyzeFrame();
      }, 400);
    }
    return () => clearInterval(interval);
  }, [faceModel, objModel]);

  useEffect(() => {
    axios.get(`${SERVER}/candidates`)
      .then(res => {
        if (res.data && res.data.candidates) {
          setAllCandidates(res.data.candidates);
        }
      })
      .catch(err => console.error(err));
  }, [candidateId]);

  const pushAlert = (type, msg, details = {}) => {
    const id = Date.now();
    setAlerts(prev => [{ id, type, msg }, ...prev].slice(0, 6));

    axios.post(`${SERVER}/logs`, {
      candidateId: candidateId || undefined,
      name: candidateName,
      email: candidateEmail,
      type,
      details
    })
    .then(res => {
      if (res.data && res.data.log) {
        setLogs(prev => [...prev, res.data.log]);
        if (res.data.log.candidateId) {
          setCandidateId(res.data.log.candidateId);
        }
      }
    })
    .catch(err => console.error(err));
  };

  const analyzeFrame = async () => {
    if (!webcamRef.current || !faceModel || !objModel) return;
    const video = webcamRef.current.video;
    if (!video || video.paused || video.ended) return;

    try {
      const predictions = await faceModel.estimateFaces(video, false);
      const objects = await objModel.detect(video);

      const faces = (predictions || []).filter(p => {
        const [x1, y1] = p.topLeft;
        const [x2, y2] = p.bottomRight;
        const w = x2 - x1;
        const h = y2 - y1;
        return (p.probability[0] > 0.9) && w > 100 && h > 100;
      });

      if (faces.length === 0) {
        if (facePresentRef.current) {
          facePresentRef.current = false;
          lastFaceSeenRef.current = Date.now();
        }
        const since = Date.now() - lastFaceSeenRef.current;
        if (since > NO_FACE_THRESHOLD) {
          pushAlert('no_face', 'No face detected for >10s', { since });
        }
      } else {
        facePresentRef.current = true;
        lastFaceSeenRef.current = Date.now();
        if (faces.length > 1) {
          pushAlert('multiple_faces', `Multiple faces detected (${faces.length})`, { count: faces.length });
        }
        const videoRect = { width: video.videoWidth, height: video.videoHeight };
        const main = faces[0];
        const [x1, y1] = main.topLeft;
        const [x2, y2] = main.bottomRight;
        const cx = (x1 + x2) / 2;
        const dxRatio = Math.abs(cx - (videoRect.width / 2)) / (videoRect.width / 2);

        if (dxRatio < 0.35) {
          lastLookingAtRef.current = Date.now();
        } else {
          const since = Date.now() - lastLookingAtRef.current;
          if (since > LOOK_AWAY_THRESHOLD) {
            pushAlert('looking_away', 'User looking away for >5s', { since });
          }
        }
      }
      objects.forEach(obj => {
        const label = (obj.class || '').toLowerCase();
        if (label.includes('cell') || label.includes('phone')) {
          pushAlert('object:cell_phone', 'Mobile phone detected', { score: obj.score, bbox: obj.bbox });
        } else if (label.includes('book') || label.includes('paper') || label.includes('notebook')) {
          pushAlert('object:book', 'Book / paper detected', { score: obj.score, bbox: obj.bbox });
        } else if (label.includes('laptop') || label.includes('keyboard')) {
          pushAlert('object:device', 'Extra electronic device detected', { score: obj.score, bbox: obj.bbox });
        }
      });

    } catch (err) {
      console.error('Analyze frame error', err);
    }
  };


  const startRecording = () => {
    setCandidateId(null);

    const stream = webcamRef.current.video.srcObject || webcamRef.current.stream;
    if (!stream) return;
    recordedChunksRef.current = [];

    let mediaRecorder;
    try {
      mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm; codecs=vp9' });
    } catch {
      mediaRecorder = new MediaRecorder(stream);
    }
    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.ondataavailable = e => {
      if (e.data.size > 0) recordedChunksRef.current.push(e.data);
    };
    mediaRecorder.onstop = async () => {
      const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
      const form = new FormData();
      const filename = `candidate-${Date.now()}.webm`;
      form.append('video', blob, filename);
      form.append('candidateId', candidateId || '');
      form.append('name', candidateName);
      form.append('email', candidateEmail);
      try {
        const resp = await axios.post(`${SERVER}/upload-video`, form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (resp.data && resp.data.candidateId) {
          setCandidateId(resp.data.candidateId);
        }   
        if (resp.data && resp.data.url) {
          pushAlert('video_uploaded', 'Interview video uploaded', { url: resp.data.url });
        } else {
          pushAlert('video_uploaded', 'Interview video uploaded (no url returned)', {});
        }
        setCandidateId(null);
        setCandidateName('');
        setCandidateEmail('')
      } catch (err) {
        console.error('Upload failed', err);
        pushAlert('upload_failed', 'Video upload failed', { error: err.message });
      }
    };
    mediaRecorder.start();
    setRecording(true);
    pushAlert('recording_started', 'Recording started');
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
    pushAlert('recording_stopped', 'Recording stopped');
  };

  const downloadReport = async () => {
    if (!candidateId) {
      alert('No logs yet to generate report.');
      return;
    }
    try {
      const resp = await axios.get(`${SERVER}/report/${candidateId}`, { responseType: 'blob' });
      const blob = new Blob([resp.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-${candidateName}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Failed to get report.');
    }
  };

  return (
    <div className="interview-container">

      <aside className="left-panel">
        <div className="panel-header">
          <h3>Interview</h3>
          <p className="sub">Candidate details & controls</p>
        </div>

        <div className="candidate-block">
          <p className="label">Name</p>
          <input
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            className="input-name"
            placeholder="Candidate name"
          />
        </div>

        <div className="candidate-block">
          <p className="label">Email</p>
          <input
            type="email"
            value={candidateEmail}
            onChange={(e) => setCandidateEmail(e.target.value)}
            className="input-name"
            placeholder="Candidate email"
          />
        </div>

        <div className="controls">
          <button 
            onClick={() => { setLogs([]); setAlerts([]); }} 
            className="btn btn-ghost"
          >
            Clear Logs
          </button>
          {!recording ? (
            <button 
              onClick={startRecording} 
              className="btn btn-primary"
              disabled={!candidateName || !candidateEmail}
            >
              Start Recording
            </button>
          ) : (
            <button onClick={stopRecording} className="btn btn-danger">Stop Recording</button>
          )}
          <button onClick={downloadReport} className="btn btn-ghost" disabled={!candidateId}>
            Download Report
          </button>
        </div>
      </aside>

      <main className="center-panel">
        <div className="video-card">
          <h3 className="video-title">Live Interview Feed</h3>
          <div className="video-wrap">
            <Webcam
              audio={true}
              mirrored
              ref={webcamRef}
              videoConstraints={videoConstraints}
              className="webcam-frame"
            />
          </div>
        </div>

        <div className="logs-panel mobile-hidden">
          <h4>Recent logs</h4>
          <div className="log-list">
            {logs.slice().reverse().map((l, idx) => (
              <div key={idx} className="log-item">
                <div className="log-top">
                  <strong>{l.type}</strong>
                  <span className="log-time">{new Date(l.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="log-details">{JSON.stringify(l.details || {})}</div>
              </div>
            ))}
            {logs.length === 0 && <div className="muted">No logs yet</div>}
          </div>
        </div>
      </main>

      <aside className="right-panel">
        <div className="card">
          <h4>Logs</h4>
          <div className="card-body small-scroll">
            <ul className="simple-list">
              {logs.slice().reverse().map((l, idx) => (
                <li key={idx}>
                  <div className="li-top">
                    <span className="li-title">{l.type}</span>
                    <span className="li-time">{new Date(l.timestamp).toLocaleTimeString()}</span>
                  </div>
                </li>
              ))}
              {logs.length === 0 && <li className="muted">No logs</li>}
            </ul>
          </div>
        </div>

        <div className="card">
          <h4>Real-time Alerts</h4>
          <div className="card-body">
            {alerts.map(a => (
              <div key={a.id} className={`alert ${a.type.startsWith('object') ? 'alert-warn' : a.type === 'no_face' ? 'alert-danger' : 'alert-info'}`}>
                <div className="alert-msg">{a.msg}</div>
                <div className="alert-time">{new Date(a.id).toLocaleTimeString()}</div>
              </div>
            ))}
            {alerts.length === 0 && <div className="muted">No alerts yet</div>}
          </div>
        </div>

        <div className="card">
          <h4>All Sessions</h4>
          <div className="card-body small-scroll">
            {allCandidates.map(c => (
              <div key={c.id} className="session-item">
                <div>
                  <strong>{c.name}</strong> <br />
                  <span className="text-xs">{c.email}</span><br />
                  <span className="text-xs">{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <button
                  className="btn btn-ghost text-xs"
                  onClick={async () => {
                    try {
                      const resp = await axios.get(`${SERVER}/report/${c.id}`, { responseType: 'blob' });
                      const blob = new Blob([resp.data], { type: 'application/pdf' });
                      const url = window.URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `report-${c.name}-${c.id}.pdf`;
                      a.click();
                      window.URL.revokeObjectURL(url);
                    } catch (err) {
                      console.error(err);
                      alert('Failed to download report.');
                    }
                  }}
                >
                  Download
                </button>
              </div>
            ))}
            {allCandidates.length === 0 && <div className="muted">No sessions yet</div>}
          </div>
        </div>
      </aside>
    </div>
  );
}

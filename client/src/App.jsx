import React from 'react';
import InterviewScreen from   './Pages/InterviewScreen';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white p-6">
      <div className="max-w-5xl mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800 font-serif text-center">Video Proctoring System</h1>
        </header>
        <InterviewScreen />
      </div>
    </div>
  );
}

import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';

const ComplaintForm = () => {
  const { setComplaints, complaints, setLoading } = useContext(AppContext);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImages((prev) => [...prev, ev.target.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const openCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const video = document.createElement('video');
      video.srcObject = stream;
      video.play();
      const canvas = document.createElement('canvas');
      const capture = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        setImages((prev) => [...prev, dataUrl]);
        stream.getTracks().forEach((track) => track.stop());
        video.remove();
        canvas.remove();
      };
      // Simple UI prompt to capture
      if (window.confirm('Click OK to capture image from camera')) {
        capture();
      }
    } catch (err) {
      console.error('Camera error', err);
    }
  };

  const removeImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    const newComplaint = {
      id: Date.now(),
      title,
      description,
      status: 'submitted',
      images,
      department_id: 1,
      district: 'Unknown',
      rating: null,
      statusHistory: [{ stage: 'Complaint Submitted', timestamp: new Date().toISOString() }],
    };
    setComplaints([...complaints, newComplaint]);
    // Persist to localStorage sandbox
    const stored = JSON.parse(localStorage.getItem('sandbox_complaints') || '[]');
    stored.push(newComplaint);
    localStorage.setItem('sandbox_complaints', JSON.stringify(stored));
    // Reset form
    setTitle('');
    setDescription('');
    setImages([]);
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card p-4 space-y-4">
      <h2 className="text-xl font-bold" style={{ color: 'var(--primary-color)' }}>File a Complaint</h2>
      <div>
        <label className="block mb-1">Complaint Title (English / हिन्दी)</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Water Leakage / पानी रिसाव"
          className="w-full px-3 py-2 rounded bg-gray-800 text-white"
        />
      </div>
      <div>
        <label className="block mb-1">Description (English / हिन्दी / Mixed)</label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., Street light not working since 2 days / पिछले 2 दिनों से स्ट्रीट लाइट बंद है"
          className="w-full px-3 py-2 rounded bg-gray-800 text-white"
        />
      </div>
      <div className="flex space-x-2">
        <button type="button" onClick={() => document.getElementById('fileInput').click()} className="px-4 py-2 bg-var(--primary-color) text-white rounded glow-primary">
          Upload Image
        </button>
        <input id="fileInput" type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleFileChange} />
        <button type="button" onClick={openCamera} className="px-4 py-2 bg-var(--primary-color) text-white rounded glow-primary">
          Open Camera
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-2">
        {images.map((src, idx) => (
          <div key={idx} className="relative">
            <img src={src} alt={`preview-${idx}`} className="object-cover w-full h-24 rounded" />
            <button type="button" onClick={() => removeImage(idx)} className="absolute top-0 right-0 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center">✕</button>
          </div>
        ))}
      </div>
      <button type="submit" className="w-full py-2 bg-var(--primary-color) text-white rounded hover:opacity-90 transition">
        Submit Complaint
      </button>
    </form>
  );
};

export default ComplaintForm;

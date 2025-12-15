import React, { useState } from 'react';
import axios from 'axios';

export default function Upload({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const submit = async () => {
    if (!file) return alert('Choose a CSV file first');

    try {
      setUploading(true);
      const fd = new FormData();
      fd.append('file', file);

      await axios.post('/api/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      onUploaded();
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="pf-upload-card">

      {/* Heading */}
      <div className="pf-upload-heading">
        <div className="pf-upload-title-main">Upload CSV File</div>
        <div className="pf-upload-sub">Must contain: <code>date, store, product, sales</code></div>
      </div>

      {/* Upload Box */}
      <label className="pf-upload-box">
        <div className="pf-upload-icon">📁</div>

        <div style={{ flex: 1 }}>
          <div className="pf-upload-title">Choose CSV file</div>
          <div className="pf-upload-sub">Click to browse or drag & drop</div>

          {file && (
            <div className="pf-upload-filename">
              {file.name}
            </div>
          )}
        </div>

        <input
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => setFile(e.target.files[0] || null)}
        />
      </label>

      {/* Button */}
      <button
        onClick={submit}
        className="pf-btn pf-btn-primary"
        disabled={uploading}
      >
        {uploading ? "Uploading…" : file ? `Upload: ${file.name}` : "Upload"}
      </button>
    </div>
  );
}

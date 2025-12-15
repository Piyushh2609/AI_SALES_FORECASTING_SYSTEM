// App.js
import React, { useState } from 'react';
import axios from 'axios';
import Upload from './Upload';
import Forecast from './Forecast';
import './app.css'; // new stylesheet

export default function App() {
  const [predictions, setPredictions] = useState([]);
  const [loadingTrain, setLoadingTrain] = useState(false);
  const [loadingPredict, setLoadingPredict] = useState(false);
  const [notice, setNotice] = useState('');

  const train = async () => {
    try {
      setLoadingTrain(true);
      setNotice('');
      await axios.get('/api/train');
      setNotice('Model trained successfully.');
    } catch (err) {
      console.error(err);
      setNotice(err?.response?.data?.message || 'Training failed');
    } finally {
      setLoadingTrain(false);
      setTimeout(()=>setNotice(''), 4500);
    }
  };

  const predict = async () => {
    try {
      setLoadingPredict(true);
      setNotice('');
      const r = await axios.get('/api/predict');
      setPredictions(r.data || []);
      setNotice('Predictions received.');
    } catch (err) {
      console.error(err);
      setNotice(err?.response?.data?.message || 'Prediction failed');
    } finally {
      setLoadingPredict(false);
      setTimeout(()=>setNotice(''), 4500);
    }
  };

  return (
    <div className="pf-app">
      <header className="pf-header">
        <div className="pf-title">
          <h1>AI SALES FORECASTING MODEL</h1>
          <p className="pf-sub">Upload data · Train model · Forecast next months</p>
        </div>

      </header>

      <main className="pf-main">
        <section className="pf-panel pf-upload-panel">
          <div className="pf-panel-head">


          </div>
          <div className="pf-panel-body">
            {/* Your existing Upload component — logic untouched */}
            <Upload onUploaded={() => setNotice('Uploaded — please Train → Predict')} />
          </div>
        </section>

        <section className="pf-panel pf-actions-panel">
          <div className="pf-panel-head">
            <h2>Model</h2>
            <p className="muted">Train your model and generate predictions</p>
          </div>

          <div className="pf-panel-body pf-actions">
            <button
              className={`pf-btn pf-btn-outline ${loadingTrain ? 'disabled' : ''}`}
              onClick={train}
              disabled={loadingTrain}
            >
              {loadingTrain ? 'Training…' : 'Train Model'}
            </button>

            <button
              className={`pf-btn pf-btn-primary ${loadingPredict ? 'disabled' : ''}`}
              onClick={predict}
              disabled={loadingPredict}
            >
              {loadingPredict ? 'Predicting…' : 'Predict Next 6 Months'}
            </button>

            <button
              className="pf-btn pf-btn-ghost"
              onClick={() => { setPredictions([]); setNotice('Cleared predictions'); setTimeout(()=>setNotice(''),2200); }}
            >
              Clear
            </button>
          </div>

          <div className="pf-panel-foot">
            {notice && <div className="pf-notice">{notice}</div>}
          </div>
        </section>

        <section className="pf-panel pf-forecast-panel">
          <div className="pf-panel-head">
            <h2>Forecast</h2>
            <p className="muted">Results and charts</p>
          </div>

          <div className="pf-panel-body">
            {/* Your existing Forecast component — logic untouched */}
            <Forecast data={predictions} />
          </div>
        </section>
      </main>


    </div>
  );
}

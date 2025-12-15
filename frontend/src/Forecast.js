// Forecast.js — shows ONLY predictions (no historical data)
import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Line, Pie } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

const COLORS = [
  '#0ea5e9', '#0284c7', '#7c3aed', '#ef4444', '#10b981', '#f59e0b', '#06b6d4',
  '#8b5cf6', '#ef6c00', '#06d6a0'
];

export default function Forecast({ data }) {
  const [expanded, setExpanded] = useState(true);

  // compute labels, datasets and pieData from predictions ONLY
  const { labels, datasets, totalPredicted, monthsCount, pieData } = useMemo(() => {
    if (!data || !data.length) {
      return { labels: [], datasets: [], totalPredicted: 0, monthsCount: 0, pieData: null };
    }

    // Filter only prediction rows. Acceptable prediction fields: predicted, forecast, value
    const preds = data
      .map((r) => ({
        raw: r,
        date: r.date ?? r.month ?? r.label,
        store: r.store ?? r.location ?? 'Unknown',
        product: r.product ?? r.item ?? 'Unknown',
        value: Number(r.predicted ?? r.forecast ?? r.value ?? NaN),
      }))
      .filter((r) => !Number.isNaN(r.value) && r.date); // keep only valid predicted rows

    if (!preds.length) {
      return { labels: [], datasets: [], totalPredicted: 0, monthsCount: 0, pieData: null };
    }

    // unique sorted labels (dates)
    const labels = Array.from(new Set(preds.map((p) => p.date))).sort();

    // group by store-product for line series
    const groups = {};
    preds.forEach((p) => {
      const key = `${p.store} - ${p.product}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push({ date: p.date, value: p.value });
    });

    const groupKeys = Object.keys(groups);
    const datasets = groupKeys.map((k, i) => {
      const series = groups[k];
      const map = new Map(series.map((s) => [s.date, s.value]));
      const dataPoints = labels.map((l) => (map.has(l) ? map.get(l) : null));
      return {
        label: k,
        data: dataPoints,
        tension: 0.35,
        borderColor: COLORS[i % COLORS.length],
        backgroundColor: COLORS[i % COLORS.length],
        pointRadius: 3,
        spanGaps: true,
        fill: false,
      };
    });

    // total predicted (sum of prediction values)
    const totalPredicted = preds.reduce((s, p) => s + (Number(p.value) || 0), 0);
    const monthsCount = labels.length;

    // PIE: totals per product (Option B)
    const productTotals = {};
    preds.forEach((p) => {
      const prod = p.product || 'Unknown';
      productTotals[prod] = (productTotals[prod] || 0) + Number(p.value || 0);
    });
    const pieLabels = Object.keys(productTotals);
    const pieValues = pieLabels.map((k) => productTotals[k]);
    const pieData = {
      labels: pieLabels,
      datasets: [
        {
          data: pieValues,
          backgroundColor: pieLabels.map((_, i) => COLORS[i % COLORS.length]),
          borderColor: '#fff',
          borderWidth: 1,
        },
      ],
    };

    return { labels, datasets, totalPredicted, monthsCount, pieData };
  }, [data]);

  // if no prediction rows
  if (!datasets || datasets.length === 0) {
    return (
      <div className="pf-panel" style={{ marginTop: 12 }}>
        <div className="pf-panel-head">
          <h2>Predictions</h2>
          <div className="muted">No prediction data found. Ensure /api/predict returns predicted rows.</div>
        </div>
      </div>
    );
  }

  const chartData = { labels, datasets };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'nearest', intersect: false, axis: 'x' },
    plugins: {
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(15,23,42,0.95)',
        titleColor: '#fff',
        bodyColor: '#e6eef8',
        padding: 10,
        cornerRadius: 6,
        callbacks: {
          title: (items) => (items && items.length ? items[0].label : ''),
          label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y ?? '—'}`,
        },
      },
      legend: { position: 'top', labels: { boxWidth: 12, padding: 8 } },
      title: { display: false },
    },
    scales: {
      x: { grid: { display: false }, ticks: { autoSkip: true } },
      y: { beginAtZero: true, grid: { color: 'rgba(15,23,42,0.04)' } },
    },
    elements: { point: { radius: 3 }, line: { borderWidth: 2 } },
  };

  return (
    <div className="pf-panel pf-forecast-panel" style={{ paddingBottom: 12 }}>
      <div className="pf-panel-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Predictions</h2>
          <div className="muted">Forecast for next {monthsCount} months • {datasets.length} series</div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div className="pf-kpi" style={{ minWidth: 140, textAlign: 'right' }}>
            <div className="label">Total predicted</div>
            <div className="value">{Number(totalPredicted).toLocaleString()}</div>
          </div>

          <button
            className="pf-btn pf-btn-outline"
            onClick={() => setExpanded((s) => !s)}
            aria-expanded={expanded}
            title={expanded ? 'Hide details' : 'Show details'}
            style={{ height: 40 }}
          >
            {expanded ? 'Hide table' : 'Show table'}
          </button>
        </div>
      </div>

      <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16 }}>
        <div>
          <div className="pf-forecast-chart" role="img" aria-label="Predictions chart" style={{ height: 520 }}>
            <Line data={chartData} options={options} />
          </div>
        </div>

        <div className="pf-panel" style={{ padding: 12, height: '100%' }}>
          <h3 style={{ margin: 0, marginBottom: 8 }}>Predicted by Product</h3>
          {pieData && (
            <div style={{ width: '100%', maxWidth: 360 }}>
              <Pie data={pieData} />
              <div style={{ marginTop: 10, fontSize: 13, color: '#475569' }}>
                Slice = total predicted for each product
              </div>
            </div>
          )}
        </div>
      </div>

      {expanded && (
        <div style={{ marginTop: 12 }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="pf-table" role="table" aria-label="Prediction values">
              <thead>
                <tr>
                  <th>Month</th>
                  {datasets.map((d) => (
                    <th key={d.label}>{d.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {labels.map((l) => (
                  <tr key={l}>
                    <td style={{ fontWeight: 600 }}>{l}</td>
                    {datasets.map((d) => {
                      const idx = labels.indexOf(l);
                      const v = d.data[idx];
                      return <td key={d.label + '-' + l}>{v === null || v === undefined ? '—' : Number(v).toLocaleString()}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

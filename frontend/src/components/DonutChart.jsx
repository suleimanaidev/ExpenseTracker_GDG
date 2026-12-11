'use client';

import { useRef, useEffect, useState } from 'react';
import { formatCurrency } from '../lib/categories';

const readTheme = () =>
  typeof document === 'undefined' ? 'light' : document.documentElement.getAttribute('data-theme');

export default function DonutChart({ data, currency = 'PKR', size = 200 }) {
  const canvasRef = useRef(null);
  const [theme, setTheme] = useState(readTheme);
  const total = (data || []).reduce((sum, item) => sum + item.value, 0);

  // Redraw when the theme is toggled, otherwise the centre label keeps the old colour.
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const cx = size / 2,
      cy = size / 2;
    const outerR = size * 0.44,
      innerR = size * 0.27;
    const gap = data.length > 1 ? 0.03 : 0;
    const totalValue = data.reduce((s, d) => s + d.value, 0);

    ctx.clearRect(0, 0, size, size);

    let startAngle = -Math.PI / 2;
    data.forEach((d) => {
      const fullSweep = (d.value / (totalValue || 1)) * (2 * Math.PI);
      // Never let the visual gap eat a whole tiny slice. A negative sweep made
      // canvas.arc draw almost the full circle, so one small category painted
      // over every other slice.
      const sweep = Math.max(fullSweep - gap, Math.min(fullSweep, 0.004));
      const endAngle = startAngle + sweep;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, startAngle, endAngle);
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = d.color;
      ctx.fill();
      startAngle += fullSweep;
    });

    // Center. Canvas text cannot use CSS variables directly, so the theme colours
    // are read at draw time; a hard-coded dark label vanished on the dark theme.
    const styles = getComputedStyle(document.documentElement);
    ctx.fillStyle = styles.getPropertyValue('--text-muted').trim() || '#8A9099';
    ctx.font = `${size * 0.05}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Total', cx, cy - size * 0.04);
    ctx.fillStyle = styles.getPropertyValue('--text-primary').trim() || '#1C1D21';
    ctx.font = `600 ${size * 0.065}px Fraunces, serif`;
    ctx.fillText(formatCurrency(totalValue, currency), cx, cy + size * 0.05);
  }, [data, size, currency, theme]);

  const summary =
    data && data.length > 0
      ? `Spending by category: ${data
          .map((d) => {
            const share = total > 0 ? Math.round((d.value / total) * 100) : 0;
            return `${d.name} ${formatCurrency(d.value, currency)} (${share}%)`;
          })
          .join(', ')}`
      : 'No spending by category';

  return (
    <div className="donut-chart-wrap" role="img" aria-label={summary}>
      <div className="donut-canvas-container" style={{ width: size, height: size }}>
        <canvas ref={canvasRef} style={{ width: size, height: size }} aria-hidden="true" />
      </div>
      {data && data.length > 0 && (
        <div className="donut-legend">
          {data.map((d) => {
            const share = total > 0 ? (d.value / total) * 100 : 0;
            const shareLabel = share >= 10 ? Math.round(share) : share.toFixed(1);
            return (
              <div key={d.name} className="legend-row">
                <div className="legend-left">
                  <span className="legend-dot" style={{ backgroundColor: d.color }} />
                  <span className="legend-name">{d.name}</span>
                </div>
                <span className="legend-value num">
                  {formatCurrency(d.value, currency)}
                  <span className="legend-share">{shareLabel}%</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

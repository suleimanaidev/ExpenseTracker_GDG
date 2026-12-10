'use client';

import { useRef, useEffect, useState } from 'react';

export default function BarChart({ data, categories, currency = 'PKR', height = 220 }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [width, setWidth] = useState(0);

  // Keep the canvas in step with its container, including sidebar collapse and
  // window resizes, instead of only redrawing when the data changes.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const measure = () => setWidth(container.clientWidth);
    measure();

    if (typeof ResizeObserver === 'undefined') return undefined;

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !width || !data || data.length === 0) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const padL = 60,
      padR = 20,
      padT = 20,
      padB = 40;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;

    const rawMax = Math.max(...data.map((d) => d.total), 1);
    const maxVal = Math.ceil(rawMax / 100) * 100;

    ctx.clearRect(0, 0, width, height);

    const styles = getComputedStyle(document.documentElement);
    const read = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
    const gridColor = read('--border', '#4b4e56');
    const tickColor = read('--text-muted', '#a0a3aa');
    const barColor = read('--text-secondary', '#bfc1c6');
    const accent = '#FFC93C';

    // Grid
    const gridLines = 4;
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.font = '10px Inter, sans-serif';
    ctx.fillStyle = tickColor;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    const fmtTick = (val) => {
      if (val === 0) return '0';
      if (val >= 1000) {
        return Number((val / 1000).toFixed(1)) + 'k';
      }
      return Math.round(val).toString();
    };

    for (let i = 0; i <= gridLines; i++) {
      const y = padT + (chartH / gridLines) * i;
      const val = maxVal - (maxVal / gridLines) * i;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(width - padR, y);
      ctx.stroke();
      ctx.fillText(fmtTick(val), padL - 8, y);
    }
    ctx.setLineDash([]);

    // Bars
    const groupW = chartW / data.length;
    const barW = Math.min(groupW * 0.5, 40);

    data.forEach((d, i) => {
      const cx = padL + groupW * i + groupW / 2;
      const barH = (d.total / maxVal) * chartH;
      const x = cx - barW / 2;
      const y = padT + chartH - barH;

      // Determine bar color based on comparison
      const isLatest = i === data.length - 1;
      const color = isLatest ? accent : barColor;

      // Rounded top
      const radius = Math.min(4, barW / 2);
      ctx.beginPath();
      ctx.moveTo(x, padT + chartH);
      ctx.lineTo(x, y + radius);
      ctx.arcTo(x, y, x + radius, y, radius);
      ctx.lineTo(x + barW - radius, y);
      ctx.arcTo(x + barW, y, x + barW, y + radius, radius);
      ctx.lineTo(x + barW, padT + chartH);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Label
      ctx.fillStyle = tickColor;
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(d.label, cx, padT + chartH + 8);

      // Value on top
      ctx.fillStyle = isLatest ? accent : tickColor;
      ctx.textBaseline = 'bottom';
      ctx.font = '10px Inter, sans-serif';
      const symbols = { PKR: 'PKR ', USD: '$', EUR: '€', GBP: '£', INR: '₹' };
      const prefix = symbols[currency] || currency + ' ';
      ctx.fillText(
        d.total >= 1000 ? prefix + Math.round(d.total / 1000) + 'k' : prefix + d.total,
        cx,
        y - 4
      );
    });
  }, [data, height, currency, categories, width]);

  return (
    <div ref={containerRef} className="bar-chart-container">
      <canvas ref={canvasRef} />
    </div>
  );
}

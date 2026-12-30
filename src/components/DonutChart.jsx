import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { reduced } from '../hooks/useMotion';

export default function DonutChart({ title, subtitle, segments = [], centerLabel = 'Total' }) {
  const [hovered, setHovered] = useState(null);
  const rootRef = useRef(null);
  const numRef = useRef(null);

  const total = useMemo(() => segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0), [segments]);
  const dataKey = segments.map((s) => `${s.label}:${s.value}`).join('|');

  const size = 168;
  const stroke = 24;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  // Build SVG arc segments starting from 12 o'clock (-90deg)
  let offset = 0;
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const frac = total ? s.value / total : 0;
      const len = frac * circumference;
      const arc = { ...s, len, offset, pct: Math.round(frac * 100) };
      offset += len;
      return arc;
    });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (reduced()) {
      if (numRef.current) numRef.current.textContent = String(total);
      return;
    }
    const ctx = gsap.context(() => {
      // Gentle clockwise sweep for each donut slice
      root.querySelectorAll('.donut-slice').forEach((el, i) => {
        const target = el.getAttribute('data-dash');
        gsap.fromTo(
          el,
          { attr: { 'stroke-dasharray': `0 ${circumference}` } },
          {
            attr: { 'stroke-dasharray': target },
            duration: 0.78,
            delay: 0.06 + i * 0.07,
            ease: 'power2.out',
          }
        );
      });

      // Subtle legend fade-slide
      gsap.fromTo(
        '.donut-legend li',
        { opacity: 0, x: 8 },
        {
          opacity: 1,
          x: 0,
          duration: 0.42,
          stagger: 0.045,
          delay: 0.1,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
        }
      );

      // Smooth center count-up directly via ref (no re-render interference with SVG sweep)
      if (numRef.current) {
        const counter = { v: 0 };
        gsap.to(counter, {
          v: total,
          duration: 0.75,
          delay: 0.06,
          ease: 'power2.out',
          onUpdate: () => {
            if (numRef.current) numRef.current.textContent = String(Math.round(counter.v));
          },
        });
      }
    }, root);
    return () => ctx.revert();
  }, [dataKey, total, circumference]);

  const activeSeg = hovered !== null ? segments[hovered] : null;
  const centerText = activeSeg
    ? `${total ? Math.round((activeSeg.value / total) * 100) : 0}%`
    : centerLabel;

  return (
    <div className="card chart-card" ref={rootRef}>
      <div className="chart-head">
        <h3>{title}</h3>
        {subtitle && <span className="chart-sub">{subtitle}</span>}
      </div>
      <div className="donut-layout">
        <div className="donut-ring-wrap">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="donut-svg"
            role="img"
            aria-label={`${title}: ${segments.map((s) => `${s.label} ${s.value}`).join(', ')}`}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--surface-soft)"
              strokeWidth={stroke}
            />
            {arcs.map((arc) => {
              const idx = segments.findIndex((s) => s.label === arc.label);
              const isActive = hovered === idx;
              const dash = `${Math.max(arc.len - (arcs.length > 1 ? 2 : 0), 0)} ${circumference}`;
              return (
                <circle
                  key={arc.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={isActive ? stroke + 5 : stroke}
                  strokeDasharray={dash}
                  data-dash={dash}
                  strokeDashoffset={-arc.offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  className="donut-slice"
                  opacity={hovered === null || isActive ? 1 : 0.4}
                  onMouseEnter={() => setHovered(idx)}
                  onMouseLeave={() => setHovered(null)}
                />
              );
            })}
          </svg>
          <div className="donut-center">
            {activeSeg ? (
              <b>{activeSeg.value}</b>
            ) : (
              <b ref={numRef}>{total}</b>
            )}
            <span>{total ? centerText : 'No data'}</span>
          </div>
        </div>

        <ul className="donut-legend">
          {segments.map((s, i) => {
            const pct = total ? Math.round((s.value / total) * 100) : 0;
            const isActive = hovered === i;
            return (
              <li
                key={s.label}
                className={isActive ? 'active' : ''}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                <span className="legend-dot" style={{ background: s.color }} />
                <span className="legend-label" title={s.label}>{s.label}</span>
                <strong className="legend-num">{s.value}</strong>
                <em className="legend-pct">{pct}%</em>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

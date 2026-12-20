import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '../api.js';
import { cardinalOf, formatTick, formatValue, windSpeedColor } from '../fields.js';

// Géométrie du tracé, en pixels (la largeur est celle de la carte).
const H = 130;
const PAD_X = 24;
const MID_Y = 46;          // ligne des flèches
const AXIS_Y = H - 30;     // ligne de temps

// Nombre de créneaux temporels (une flèche chacun) selon la largeur disponible
const slotsFor = (width) => Math.max(6, Math.min(24, Math.floor((width - 2 * PAD_X) / 44)));

const LEGEND = [
    { label: '< 10', color: windSpeedColor(5) },
    { label: '10–20', color: windSpeedColor(15) },
    { label: '20–30', color: windSpeedColor(25) },
    { label: '> 30 km/h', color: windSpeedColor(35) },
];

// Moyenne vectorielle d'un créneau : la direction résultante est pondérée par la
// vitesse (composantes u/v), ce qui évite l'artefact de la moyenne arithmétique
// au passage 360°→0°. La vitesse affichée reste une moyenne scalaire.
function binSamples(samples) {
    let u = 0, v = 0, speedSum = 0;
    for (const { dir, speed } of samples) {
        const rad = (dir * Math.PI) / 180;
        u += speed * Math.sin(rad);
        v += speed * Math.cos(rad);
        speedSum += speed;
    }
    const meanDir = ((Math.atan2(u, v) * 180) / Math.PI + 360) % 360;
    return { dir: meanDir, speed: speedSum / samples.length };
}

// Répartit les relevés en `slots` créneaux égaux ; les créneaux vides sont omis.
function binByTime(samples, t0, range, slots) {
    const buckets = Array.from({ length: slots }, () => []);
    for (const s of samples) {
        buckets[Math.min(slots - 1, Math.floor(((s.t - t0) / range) * slots))].push(s);
    }
    return buckets
        .map((group, i) => (group.length
            ? { ...binSamples(group), t: t0 + ((i + 0.5) / slots) * range }
            : null))
        .filter(Boolean);
}

// Flèche orientée dans le sens où souffle le vent. `dir` est la provenance
// (convention météo, comme la rose) : la flèche est dessinée pointe en haut
// (= nord), puis tournée de `dir` + 180°.
function Arrow({ x, dir, speed }) {
    const len = 26 + Math.min(speed / 40, 1) * 34; // 26 → 60 px selon la vitesse
    const half = len / 2;
    const color = windSpeedColor(speed);
    return (
        <g transform={`translate(${x} ${MID_Y}) rotate(${dir + 180})`}>
            <line x1="0" y1={half} x2="0" y2={-half} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
            <path d={`M 0 ${-half} L -6 ${-half + 9} M 0 ${-half} L 6 ${-half + 9}`}
                stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <title>{`from ${cardinalOf(dir)} (${Math.round(dir)}°) · ${speed.toFixed(1)} km/h`}</title>
        </g>
    );
}

// Graphe temporel du vent : une flèche par créneau, orientée selon la direction
// et colorée selon la vitesse. Complète la rose (qui agrège tout sur la période)
// en montrant l'évolution relevé par relevé.
export default function WindTimeline({ duration, span = 12 }) {
    const chartRef = useRef(null);
    const [width, setWidth] = useState(0);
    const [samples, setSamples] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        let cancelled = false;
        setError(null);
        setSamples(null);

        Promise.all([
            apiFetch(`/api/data/avgDirection?duration=${encodeURIComponent(duration)}`),
            apiFetch(`/api/data/avgSpeed?duration=${encodeURIComponent(duration)}`),
        ]).then(([directions, speeds]) => {
            if (cancelled) return;
            const speedByTime = new Map(speeds.map((r) => [r._time, r._value]));
            const samples = [];
            for (const row of directions) {
                const speed = speedByTime.get(row._time);
                if (typeof row._value !== 'number' || typeof speed !== 'number') continue;
                samples.push({ t: new Date(row._time).getTime(), dir: row._value, speed });
            }
            setSamples(samples);
        }).catch((err) => { if (!cancelled) setError(err.message); });

        return () => { cancelled = true; };
    }, [duration]);

    // Le SVG est tracé à l'échelle 1:1 de la carte : les flèches gardent leur
    // taille sur mobile, c'est leur nombre qui s'adapte.
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(chartRef.current);
        return () => observer.disconnect();
    }, []);

    const isEmpty = samples && samples.length === 0;
    const ready = samples && !isEmpty && width > 0;

    const daily = ['-7d', '-30d'].includes(duration);
    const t0 = ready ? samples[0].t : 0;
    const range = ready ? Math.max(samples[samples.length - 1].t - t0, 1) : 1;
    const xOf = (t) => PAD_X + ((t - t0) / range) * (width - 2 * PAD_X);
    const arrows = ready ? binByTime(samples, t0, range, slotsFor(width)) : [];
    const tickCount = width < 500 ? 4 : 6;
    const ticks = ready
        ? Array.from({ length: tickCount }, (_, k) => t0 + (k / (tickCount - 1)) * range)
        : [];

    const speeds = ready ? samples.map((s) => s.speed) : [];
    const meanSpeed = speeds.length ? speeds.reduce((a, v) => a + v, 0) / speeds.length : 0;
    const maxSpeed = speeds.reduce((a, v) => Math.max(a, v), 0);

    return (
        <div className="card" style={{ '--span': span }}>
            <div className="card-header">
                <h2>💨 Wind over time</h2>
            </div>
            <div className="card-chart windtimeline" ref={chartRef}>
                {error && <p className="card-message">⚠️ {error}</p>}
                {!error && !samples && <p className="card-message">Loading…</p>}
                {!error && isEmpty && <p className="card-message">No data for this period.</p>}
                {!error && ready && (
                    <svg width={width} height={H} role="img"
                        aria-label="Wind direction and speed over time">
                        <line x1={PAD_X} y1={AXIS_Y} x2={width - PAD_X} y2={AXIS_Y}
                            stroke="rgba(148, 163, 184, 0.25)" strokeWidth="1" />
                        {ticks.map((t) => (
                            <g key={t}>
                                <line x1={xOf(t)} y1={AXIS_Y} x2={xOf(t)} y2={AXIS_Y + 5}
                                    stroke="rgba(148, 163, 184, 0.35)" strokeWidth="1" />
                                <text x={xOf(t)} y={AXIS_Y + 18} className="windtimeline-tick"
                                    textAnchor="middle">{formatTick(t, daily)}</text>
                            </g>
                        ))}
                        {arrows.map((b) => (
                            <Arrow key={b.t} x={xOf(b.t)} dir={b.dir} speed={b.speed} />
                        ))}
                    </svg>
                )}
            </div>
            <div className="card-stats">
                {ready && !isEmpty && (
                    <span className="stat">
                        avg {formatValue(meanSpeed)} · max {formatValue(maxSpeed)} km/h
                    </span>
                )}
                {LEGEND.map((item) => (
                    <span key={item.label} className="stat">
                        <i style={{ background: item.color }} />{item.label}
                    </span>
                ))}
                <span className="stat windtimeline-note">→ arrows point where the wind is blowing</span>
            </div>
        </div>
    );
}

import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './api.js';
import { DURATIONS } from './fields.js';
import CurrentConditions from './components/CurrentConditions.jsx';
import ChartCard from './components/ChartCard.jsx';
import AirQualityBand from './components/AirQualityBand.jsx';
import WindRose from './components/WindRose.jsx';
import WindTimeline from './components/WindTimeline.jsx';
import PipelinePage from './components/PipelinePage.jsx';
import LorawanPage from './components/LorawanPage.jsx';
import GatewayPage from './components/GatewayPage.jsx';

// Séries de chaque carte — constantes de module pour garder une identité stable
// entre les rendus (évite de refetch à chaque render de App).
const TEMPERATURE_SERIES = [
    { field: 'temperature', label: 'Air', color: '#fb923c' },
];
const HUMIDITY_SERIES = [{ field: 'humidity', label: 'Humidity', color: '#38bdf8' }];
const PRESSURE_SERIES = [{ field: 'pressure', label: 'Pressure', color: '#a78bfa' }];
const WIND_SERIES = [
    { field: 'avgSpeed', label: 'Mean wind', color: '#34d399' },
    { field: 'maxSpeed', label: 'Gusts', color: '#fbbf24' },
];
const RAIN_SERIES = [{ field: 'rainfall', label: 'Rainfall', color: '#38bdf8' }];
const BATTERY_SERIES = [{ field: 'batteryVoltage', label: 'Battery', color: '#4ade80' }];

export default function App() {
    const [duration, setDuration] = useState('-24h');
    const [latest, setLatest] = useState(null);
    const [lastUpdate, setLastUpdate] = useState(null);
    const [latestError, setLatestError] = useState(null);
    const [route, setRoute] = useState(() => window.location.hash);

    useEffect(() => {
        const onHashChange = () => setRoute(window.location.hash);
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    const loadLatest = useCallback(async () => {
        try {
            const data = await apiFetch('/api/latest');
            setLatest(data);
            setLatestError(null);
            const times = Object.values(data).map((entry) => new Date(entry.time).getTime());
            if (times.length) setLastUpdate(new Date(Math.max(...times)));
        } catch (err) {
            // On garde les dernières valeurs connues, mais on affiche l'échec
            setLatestError(err.message);
        }
    }, []);

    // Les pages secondaires gèrent leurs propres données : pas de polling ici
    const isSubPage = route === '#/cicd' || route === '#/lorawan' || route === '#/gateway';

    useEffect(() => {
        if (isSubPage) return undefined;
        loadLatest();
        const id = setInterval(loadLatest, 60_000);
        return () => clearInterval(id);
    }, [isSubPage, loadLatest]);

    if (route === '#/cicd') return <PipelinePage />;
    if (route === '#/lorawan') return <LorawanPage />;
    if (route === '#/gateway') return <GatewayPage />;

    return (
        <div className="app">
            <header className="topbar">
                <div>
                    <h1>🌤️ LoRaWAN Weather Station</h1>
                    <p className="subtitle">Newton High School — Clichy</p>
                </div>
                <div>
                    {latestError && (
                        <p className="data-error">
                            ⚠️ Data unavailable ({latestError})
                        </p>
                    )}
                    {lastUpdate && (
                        <p className="last-update">
                            Last reading: {lastUpdate.toLocaleString('en-GB')}
                        </p>
                    )}
                </div>
            </header>

            <main>
                <CurrentConditions latest={latest} />

                <div className="toolbar">
                    <h2>History</h2>
                    <div className="duration-buttons">
                        {DURATIONS.map(({ value, label }) => (
                            <button
                                key={value}
                                className={value === duration ? 'active' : ''}
                                onClick={() => setDuration(value)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="charts-grid">
                    <ChartCard title="Temperature" icon="🌡️" duration={duration}
                        series={TEMPERATURE_SERIES} unit="°C" decimals={1} span={8} />
                    <WindRose duration={duration} span={4} />
                    <ChartCard title="Humidity" icon="💧" duration={duration}
                        series={HUMIDITY_SERIES} unit="%" decimals={0} />
                    <ChartCard title="Pressure" icon="🌀" duration={duration}
                        series={PRESSURE_SERIES} unit="hPa" decimals={0} />
                    <ChartCard title="Wind" icon="💨" duration={duration}
                        series={WIND_SERIES} unit="km/h" decimals={1} span={8} />
                    <ChartCard title="Battery" icon="🔋" duration={duration}
                        series={BATTERY_SERIES} unit="V" decimals={2} span={4} />
                    <WindTimeline duration={duration} span={12} />
                    <ChartCard title="Rainfall" icon="🌧️" duration={duration}
                        series={RAIN_SERIES} unit="mm" decimals={1} type="bar" fn="sum" cumulative />
                    <AirQualityBand duration={duration} />
                </div>
            </main>

            <footer>
                <a href="/api-docs" target="_blank" rel="noreferrer">API documentation</a>
                <span>·</span>
                <a href="#/lorawan">LoRaWAN network</a>
                <span>·</span>
                <a href="#/gateway">Gateway traffic</a>
                <span>·</span>
                <a href="#/cicd">CI/CD pipeline</a>
                <span>·</span>
                <a href="/station-3d.html">3D digital twin</a>
            </footer>
        </div>
    );
}

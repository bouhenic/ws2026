import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from './api.js';
import { DURATIONS } from './fields.js';
import Layout from './components/Layout.jsx';
import CurrentConditions from './components/CurrentConditions.jsx';
import ChartCard from './components/ChartCard.jsx';
import AirQualityBand from './components/AirQualityBand.jsx';
import WindRose from './components/WindRose.jsx';
import WindTimeline from './components/WindTimeline.jsx';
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

// Sans nouveau relevé, les graphiques sont quand même rechargés à ce rythme :
// la plage glisse, les points trop anciens doivent en sortir.
const MAX_CHART_AGE = 10 * 60_000;

export default function App() {
    const [duration, setDuration] = useState('-24h');
    const [latest, setLatest] = useState(null);
    const [lastUpdate, setLastUpdate] = useState(null);
    const [latestError, setLatestError] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const charts = useRef(null); // { reading, at } : relevé et heure du dernier chargement
    const [route, setRoute] = useState(() => window.location.hash);

    useEffect(() => {
        const onHashChange = () => {
            setRoute(window.location.hash);
            window.scrollTo(0, 0);
        };
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);

    const loadLatest = useCallback(async () => {
        try {
            const data = await apiFetch('/api/latest');
            setLatest(data);
            setLatestError(null);
            const times = Object.values(data).map((entry) => new Date(entry.time).getTime());
            if (!times.length) return;
            const reading = Math.max(...times);
            setLastUpdate(new Date(reading));

            // Au premier passage les cartes viennent de se charger elles-mêmes
            const now = Date.now();
            if (!charts.current) {
                charts.current = { reading, at: now };
            } else if (reading > charts.current.reading || now - charts.current.at >= MAX_CHART_AGE) {
                charts.current = { reading, at: now };
                setRefreshKey((key) => key + 1);
            }
        } catch (err) {
            // On garde les dernières valeurs connues, mais on affiche l'échec
            setLatestError(err.message);
        }
    }, []);

    // Les pages secondaires gèrent leurs propres données : pas de polling ici
    const isSubPage = route === '#/lorawan' || route === '#/gateway';

    useEffect(() => {
        if (isSubPage) return undefined;
        charts.current = null;
        loadLatest();
        const id = setInterval(loadLatest, 60_000);
        return () => clearInterval(id);
    }, [isSubPage, loadLatest]);

    if (route === '#/lorawan') return <LorawanPage />;
    if (route === '#/gateway') return <GatewayPage />;

    return (
        <Layout page="#/" lang="en" title="🌤️ LoRaWAN Weather Station"
            subtitle="Newton High School — Clichy"
            aside={(
                <div>
                    {latestError && (
                        <p className="data-error">⚠️ Data unavailable ({latestError})</p>
                    )}
                    {lastUpdate && (
                        <p className="last-update">Last reading: {lastUpdate.toLocaleString('en-GB')}</p>
                    )}
                </div>
            )}>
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
                <ChartCard title="Temperature" icon="🌡️" duration={duration} refreshKey={refreshKey}
                    series={TEMPERATURE_SERIES} unit="°C" decimals={1} span={8} />
                <WindRose duration={duration} refreshKey={refreshKey} span={4} />
                <ChartCard title="Wind" icon="💨" duration={duration} refreshKey={refreshKey}
                    series={WIND_SERIES} unit="km/h" decimals={1} span={8} />
                <ChartCard title="Rainfall" icon="🌧️" duration={duration} refreshKey={refreshKey}
                    series={RAIN_SERIES} unit="mm" decimals={1} type="bar" fn="sum" cumulative span={4} />
                <WindTimeline duration={duration} refreshKey={refreshKey} span={12} />
                <ChartCard title="Humidity" icon="💧" duration={duration} refreshKey={refreshKey}
                    series={HUMIDITY_SERIES} unit="%" decimals={0} span={4} />
                <ChartCard title="Pressure" icon="🌀" duration={duration} refreshKey={refreshKey}
                    series={PRESSURE_SERIES} unit="hPa" decimals={0} span={4} />
                <ChartCard title="Battery" icon="🔋" duration={duration} refreshKey={refreshKey}
                    series={BATTERY_SERIES} unit="V" decimals={2} span={4} />
                <AirQualityBand duration={duration} refreshKey={refreshKey} current={latest?.iaq?.value} span={12} />
            </div>
        </Layout>
    );
}

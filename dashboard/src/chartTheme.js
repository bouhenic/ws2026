// Chart.js configuré une seule fois aux couleurs du thème : tous les graphiques
// importent Chart d'ici. Garder ces valeurs alignées sur styles.css.
import Chart from 'chart.js/auto';

Chart.defaults.color = '#8fa3bd';                         // --muted
Chart.defaults.borderColor = 'rgba(148, 163, 184, 0.12)'; // --line
Chart.defaults.plugins.legend.labels.color = '#e6edf6';   // --text
Chart.defaults.plugins.legend.labels.boxWidth = 12;
Chart.defaults.plugins.legend.labels.boxHeight = 12;

export default Chart;

// Gabarit commun aux pages : menu, titre, contenu, pied de page.
// `lang` : l'accueil est en anglais, les pages pédagogiques en français.
const NAV = [
    { href: '#/', en: 'Dashboard', fr: 'Dashboard' },
    { href: '#/lorawan', en: 'LoRaWAN', fr: 'LoRaWAN' },
    { href: '#/gateway', en: 'Gateway', fr: 'Passerelle' },
    { href: '/station-3d.html', en: '3D twin', fr: 'Jumeau 3D' },
];

const FOOTER = [
    { href: '/api-docs', en: 'API documentation', fr: 'Documentation de l\'API' },
    { href: 'https://github.com/bouhenic/ws2026', en: 'Source code', fr: 'Code source' },
    { href: 'https://www.thethingsnetwork.org/', en: 'The Things Network', fr: 'The Things Network' },
];

export default function Layout({ page, title, subtitle, aside, lang = 'fr', children }) {
    return (
        <div className="app" lang={lang}>
            <nav className="topnav" aria-label={lang === 'en' ? 'Main' : 'Principale'}>
                {NAV.map((item) => (
                    <a key={item.href} href={item.href}
                        aria-current={item.href === page ? 'page' : undefined}>
                        {item[lang]}
                    </a>
                ))}
            </nav>

            <header className="topbar">
                <div>
                    <h1>{title}</h1>
                    <p className="subtitle">{subtitle}</p>
                </div>
                {aside}
            </header>

            <main>{children}</main>

            <footer>
                {FOOTER.map((item) => (
                    <a key={item.href} href={item.href} target="_blank" rel="noreferrer">{item[lang]}</a>
                ))}
            </footer>
        </div>
    );
}

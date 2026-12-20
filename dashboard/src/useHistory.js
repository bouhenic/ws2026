import { useEffect, useState } from 'react';

// Charge l'historique d'une carte, puis le recharge quand `refreshKey` change.
// `load` (useCallback) identifie la requête : il change avec la plage de temps.
// Un rechargement est discret : les données affichées restent en place pendant la
// requête et en cas d'échec. `refreshed` permet de ne pas rejouer l'animation.
export default function useHistory(load, refreshKey) {
    const [state, setState] = useState({ source: null, data: null, error: null, refreshed: false });

    useEffect(() => {
        let cancelled = false;

        load()
            .then((data) => {
                if (cancelled) return;
                setState((prev) => ({
                    source: load,
                    data,
                    error: null,
                    refreshed: prev.source === load && prev.data !== null,
                }));
            })
            .catch((err) => {
                if (cancelled) return;
                setState((prev) => (prev.source === load && prev.data !== null
                    ? prev
                    : { source: load, data: null, error: err.message, refreshed: false }));
            });

        return () => { cancelled = true; };
    }, [load, refreshKey]);

    // L'erreur d'une plage précédente ne concerne pas la plage en cours
    return { ...state, error: state.source === load ? state.error : null };
}

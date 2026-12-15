/**
 * Couleurs des graphiques. Une seule série : orange GoodFood. Plusieurs séries : ordre fixe
 * vérifié (bande de luminance, daltonisme, contraste sur fond blanc), jamais recyclé.
 */
export const SERIES_COLORS = ['#E85D04', '#4A63C8', '#1F9E89'] as const;
export const PRIMARY_SERIES = SERIES_COLORS[0];
/** Gris neutre pour « autres » ou une valeur de contexte. */
export const CONTEXT_COLOR = '#9AA0B4';

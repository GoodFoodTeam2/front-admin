import {
  createTheme,
  type CSSVariablesResolver,
  type MantineColorsTuple,
} from '@mantine/core';

/**
 * Palette GoodFood (charte graphique) :
 * #03071E bleu nuit, #370617 bordeaux, #6A040F grenat, #DC2F02 rouge,
 * #E85D04 orange foncé, #F48C06 orange, #FAA307 ambre, #FFF0D6 crème.
 */
export const brand = {
  night: '#03071E',
  burgundy: '#370617',
  garnet: '#6A040F',
  red: '#DC2F02',
  orangeDark: '#E85D04',
  orange: '#F48C06',
  amber: '#FAA307',
  cream: '#FFF0D6',
} as const;

/** Nuances de l'orange GoodFood, du crème (0) au grenat (9). */
const goodfood: MantineColorsTuple = [
  brand.cream,
  '#FFE3B3',
  '#FDCD80',
  '#FBB848',
  brand.amber,
  brand.orange,
  brand.orangeDark,
  brand.red,
  '#A8150A',
  brand.garnet,
];

/** Nuances du bleu nuit, utilisées pour la barre latérale et les textes forts. */
const night: MantineColorsTuple = [
  '#EEF0F8',
  '#D6DAEA',
  '#AAB1CF',
  '#7C86B2',
  '#56628F',
  '#3A456F',
  '#252F55',
  '#151C3B',
  '#0A1029',
  brand.night,
];

export const theme = createTheme({
  primaryColor: 'goodfood',
  primaryShade: { light: 6, dark: 5 },
  colors: { goodfood, night },
  black: brand.night,
  defaultRadius: 'md',
  fontFamily:
    'Inter, "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif',
  headings: {
    fontFamily:
      'Inter, "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif',
    fontWeight: '700',
  },
  radius: { md: '10px', lg: '16px' },
  shadows: {
    xs: '0 1px 2px rgba(3, 7, 30, 0.05)',
    sm: '0 1px 3px rgba(3, 7, 30, 0.06), 0 1px 2px rgba(3, 7, 30, 0.04)',
    md: '0 4px 16px rgba(3, 7, 30, 0.06)',
  },
  components: {
    Card: {
      defaultProps: {
        radius: 'lg',
        withBorder: true,
        shadow: 'sm',
        padding: 'lg',
      },
    },
    Paper: { defaultProps: { radius: 'lg' } },
    Button: { defaultProps: { radius: 'md' } },
    Badge: {
      defaultProps: { radius: 'sm', variant: 'light' },
      // Un badge (statut, alerte) ne se tronque jamais : il garde la largeur de son texte.
      styles: { root: { minWidth: 'max-content' } },
    },
  },
});

/** Fond de page légèrement grisé (maquette) en clair, bleu nuit en sombre. */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { '--mantine-color-body': '#F7F8FA' },
  dark: { '--mantine-color-body': brand.night },
});

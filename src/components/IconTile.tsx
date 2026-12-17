import { ThemeIcon, type MantineColor } from '@mantine/core';
import type { Icon } from '@tabler/icons-react';

type IconTileProps = {
  icon: Icon;
  size?: number;
  /** Couleur de l'icône (fond clair assorti) ; orange GoodFood par défaut. */
  color?: MantineColor;
};

/** Pictogramme sur fond crème des cartes de la maquette. */
export function IconTile({
  icon: TileIcon,
  size = 48,
  color = 'goodfood',
}: IconTileProps) {
  return (
    <ThemeIcon
      size={size}
      radius="md"
      variant="light"
      color={color}
      style={{
        background:
          color === 'goodfood' ? 'var(--mantine-color-goodfood-0)' : undefined,
        color:
          color === 'goodfood' ? 'var(--mantine-color-goodfood-5)' : undefined,
      }}
    >
      <TileIcon size={size * 0.55} stroke={1.7} />
    </ThemeIcon>
  );
}

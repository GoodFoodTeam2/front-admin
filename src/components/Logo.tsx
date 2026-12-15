import { Group, Image, Stack, Text } from '@mantine/core';
import logoMark from '../assets/logo-mark.svg';

type LogoProps = {
  size?: number;
  /** Afficher le nom « GoodFood » à côté du pictogramme. */
  withText?: boolean;
  /** Texte clair, pour un fond sombre. */
  inverted?: boolean;
  /** Sous-titre sous le nom (rôle de l'utilisateur...). */
  caption?: string;
};

export function Logo({
  size = 36,
  withText = false,
  inverted = false,
  caption,
}: LogoProps) {
  return (
    <Group gap="xs" wrap="nowrap">
      <Image
        src={logoMark}
        alt={withText ? '' : 'GoodFood'}
        w={size}
        h={size}
        fit="contain"
      />
      {withText && (
        <Stack gap={0}>
          <Text
            fw={800}
            fz={size * 0.55}
            lh={1.1}
            c={inverted ? 'goodfood.5' : 'night.9'}
            style={{ letterSpacing: '-0.01em' }}
          >
            GoodFood
          </Text>
          {caption && (
            <Text size="sm" c={inverted ? 'night.2' : 'dimmed'}>
              {caption}
            </Text>
          )}
        </Stack>
      )}
    </Group>
  );
}

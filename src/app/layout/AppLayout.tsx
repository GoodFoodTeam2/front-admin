import {
  AppShell,
  Avatar,
  Burger,
  Button,
  Group,
  Menu,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { useDisclosure, useLocalStorage } from '@mantine/hooks';
import {
  IconChevronDown,
  IconLayoutSidebarLeftExpand,
  IconLogout,
  IconMenu2,
} from '@tabler/icons-react';
import { NavLink, Outlet } from 'react-router';
import { useCurrentUser, useAuth } from '../../auth/useAuth';
import { displayName, ROLE_LABELS } from '../../auth/session';
import { Logo } from '../../components/Logo';
import { navigationFor } from '../navigation';
import { RestaurantSwitcher } from '../../restaurants/RestaurantSwitcher';
import classes from './AppLayout.module.css';

const NAVBAR_WIDTH = 296;
const NAVBAR_COLLAPSED_WIDTH = 84;

export function AppLayout() {
  const user = useCurrentUser();
  const { logout } = useAuth();
  const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] =
    useDisclosure(false);
  const [collapsed, setCollapsed] = useLocalStorage({
    key: 'goodfood.back-office.navbar-collapsed',
    defaultValue: false,
  });
  const sections = navigationFor(user.role);
  const roleLabel = ROLE_LABELS[user.role];

  return (
    <AppShell
      layout="alt"
      header={{ height: 64 }}
      navbar={{
        width: collapsed ? NAVBAR_COLLAPSED_WIDTH : NAVBAR_WIDTH,
        breakpoint: 'sm',
        collapsed: { mobile: !mobileOpened },
      }}
      padding={{ base: 'md', md: 'xl' }}
    >
      <AppShell.Header className={classes.header}>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger
              opened={mobileOpened}
              onClick={toggleMobile}
              hiddenFrom="sm"
              size="sm"
              aria-label="Ouvrir le menu"
            />
            <RestaurantSwitcher />
          </Group>

          <Menu position="bottom-end" width={240} shadow="md">
            <Menu.Target>
              <UnstyledButton
                className={classes.user}
                aria-label="Menu du compte"
              >
                <Group gap="sm" wrap="nowrap">
                  <Avatar
                    color="goodfood.6"
                    variant="filled"
                    radius="xl"
                    name={displayName(user)}
                  />
                  <Stack gap={0} visibleFrom="sm">
                    <Text size="sm" fw={600} lh={1.2}>
                      {displayName(user)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {roleLabel}
                    </Text>
                  </Stack>
                  <IconChevronDown size={16} />
                </Group>
              </UnstyledButton>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>{user.email}</Menu.Label>
              <Menu.Item
                color="red"
                leftSection={<IconLogout size={16} />}
                onClick={() => void logout()}
              >
                Se déconnecter
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar
        className={classes.navbar}
        data-collapsed={collapsed || undefined}
      >
        <div className={classes.brand}>
          <Logo
            size={collapsed ? 40 : 36}
            withText={!collapsed}
            inverted
            caption={roleLabel}
          />
        </div>

        <AppShell.Section grow component={ScrollArea} className={classes.links}>
          <nav aria-label="Navigation principale">
            {sections.map((section, index) => (
              <Stack key={section.title ?? index} gap={6} mb="md">
                {section.title && !collapsed && (
                  <Text className={classes.sectionTitle}>{section.title}</Text>
                )}
                {section.items.map((item) => (
                  <Tooltip
                    key={item.to}
                    label={item.label}
                    position="right"
                    disabled={!collapsed}
                    withArrow
                  >
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={classes.link}
                      onClick={closeMobile}
                      aria-label={collapsed ? item.label : undefined}
                    >
                      <item.icon
                        size={22}
                        stroke={1.7}
                        className={classes.linkIcon}
                      />
                      {!collapsed && <span>{item.label}</span>}
                      {item.badge && <item.badge compact={collapsed} />}
                    </NavLink>
                  </Tooltip>
                ))}
              </Stack>
            ))}
          </nav>
        </AppShell.Section>

        <div className={classes.footer}>
          <Button
            fullWidth
            size="md"
            color="goodfood.6"
            className={classes.collapseButton}
            leftSection={
              collapsed ? (
                <IconLayoutSidebarLeftExpand size={20} />
              ) : (
                <IconMenu2 size={20} />
              )
            }
            onClick={() => setCollapsed((value) => !value)}
            visibleFrom="sm"
            aria-label={collapsed ? 'Déplier le menu' : 'Réduire le menu'}
          >
            {!collapsed && 'Réduire'}
          </Button>
        </div>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}

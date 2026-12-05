import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

import {
  TabList,
  Tabs,
  TabSlot,
  TabTrigger,
} from 'expo-router/ui';

import {
  BottomTabBar,
  BottomTabButton,
} from '@/components/sport';

import { useSesion } from '@/context/SesionContext';

import {
  BottomTabBarStyles as s,
  ScreenStyles,
} from '@/theme';

export default function AppTabs() {
  const router = useRouter();

  const { rolActivo, puedeOrganizar } = useSesion();

  const esOrganizador =
    rolActivo === 'organizador' && puedeOrganizar;

  return (
    <Tabs style={[ScreenStyles.tabs, local.tabs]}>

      <TabSlot style={[ScreenStyles.slot, local.slot]} />

      <TabList asChild>
        <BottomTabBar
          createLabel={
            esOrganizador
              ? 'Gestionar torneos'
              : 'Crear pichanga'
          }
          onCreate={() => {
            if (esOrganizador) {
              router.push('/torneos');
            } else {
              router.push('/crear');
            }
          }}
        >
          <TabTrigger name="index" href="/" asChild>
            <BottomTabButton
              label={esOrganizador ? 'Panel' : 'Inicio'}
              iconName="home-outline"
              activeIconName="home"
            />
          </TabTrigger>

          {!esOrganizador && (
            <TabTrigger
              name="retos"
              href="/retos"
              asChild
            >
              <BottomTabButton
                label="Retos"
                iconName="football-outline"
                activeIconName="football"
              />
            </TabTrigger>
          )}

          <TabTrigger
            name="torneos"
            href="/torneos"
            asChild
          >
            <BottomTabButton
              label={
                esOrganizador
                  ? 'Mis torneos'
                  : 'Explorar'
              }
              iconName="trophy-outline"
              activeIconName="trophy"
            />
          </TabTrigger>

          <TabTrigger
            name="stats"
            href="/stats"
            asChild
          >
            <BottomTabButton
              label={
                esOrganizador
                  ? 'Reportes'
                  : 'Estadísticas'
              }
              iconName="stats-chart-outline"
              activeIconName="stats-chart"
            />
          </TabTrigger>

          <TabTrigger
            name="perfil"
            href="/perfil"
            asChild
          >
            <BottomTabButton
              label="Perfil"
              iconName="person-outline"
              activeIconName="person"
            />
          </TabTrigger>

          <TabTrigger
            name="catalogo"
            href="/catalogo"
            style={s.hidden}
          />

        </BottomTabBar>
      </TabList>
    </Tabs>
  );
}

const local = StyleSheet.create({
  tabs: {
    flex: 1,
    position: 'relative',
    width: '100%',
    overflow: 'visible',
  },

  slot: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    zIndex: 0,
  },
});
import { type ReactNode } from 'react';
import {
  View,
  StyleSheet,
  type ViewProps,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabBarStyles as s } from '@/theme';
import { FloatingActionButton } from './FloatingActionButton';

export type BottomTabBarProps = ViewProps & {
  children: ReactNode;
  splitAt?: number;
  createLabel: string;
  onCreate: () => void;
};

export function BottomTabBar({
  children,
  splitAt: _splitAt,
  createLabel,
  onCreate,
  style,
  ...rest
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      {...rest}
      pointerEvents="box-none"
      style={[style, s.wrap, local.container]}
    >
      <View
        pointerEvents="box-none"
        style={[s.inner, local.inner]}
      >
        <View
          accessible={false}
          pointerEvents="none"
          style={s.surface}
        />

        <View
          style={[
            s.row,
            {
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          {children}
        </View>

        <View
          pointerEvents="box-none"
          style={[s.fabSlot, local.fab]}
        >
          <FloatingActionButton
            label={createLabel}
            onPress={onCreate}
          />
        </View>
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    zIndex: 999,
    elevation: 30,
    flexShrink: 0,
    overflow: 'visible',
  },

  inner: {
    position: 'relative',
    overflow: 'visible',
  },

  fab: {
    zIndex: 1000,
    elevation: 31,
  },
});
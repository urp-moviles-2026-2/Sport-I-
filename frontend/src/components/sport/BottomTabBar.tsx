import { type ReactNode } from 'react';
import { View,StyleSheet,type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
export type BottomTabBarProps=ViewProps&{children:ReactNode};
export function BottomTabBar({children,style,...rest}:BottomTabBarProps){const insets=useSafeAreaInsets();return <View {...rest} style={[style,s.bar,{paddingBottom:Math.max(insets.bottom,8)}]}>{children}</View>}
const s=StyleSheet.create({bar:{backgroundColor:'#101511',borderTopWidth:1,borderTopColor:'#344330',flexDirection:'row',alignItems:'center',width:'100%',flexShrink:0,paddingHorizontal:5,paddingTop:5}});

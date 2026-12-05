import { StyleSheet,View,Pressable } from 'react-native';
import Ionicons from '@/components/PelotaIcon';
import {useRouter} from 'expo-router';
import { TabList,Tabs,TabSlot,TabTrigger } from 'expo-router/ui';
import { BottomTabBar,BottomTabButton } from '@/components/sport';
import { useSesion } from '@/context/SesionContext';
import { ScreenStyles } from '@/theme';
export default function AppTabs(){
 const router=useRouter();
 const {rolActivo,puedeOrganizar}=useSesion();const org=rolActivo==='organizador'&&puedeOrganizar;
 return <Tabs style={[ScreenStyles.tabs,local.tabs]}>
  <View style={local.slot}><TabSlot style={local.slot}/><Pressable accessibilityRole="button" accessibilityLabel="Asistente IA" onPress={()=>router.push('/chat')} style={local.fab}><Ionicons name="sparkles" size={25} color="#0D1115"/></Pressable></View>
  <TabList asChild><BottomTabBar>
   <TabTrigger name="index" href="/" asChild><BottomTabButton label="Inicio" iconName="home-outline" activeIconName="home"/></TabTrigger>
   <TabTrigger name="torneos" href="/torneos" asChild><BottomTabButton label="Torneos" iconName="trophy-outline" activeIconName="trophy"/></TabTrigger>
   <TabTrigger name="actividad" href="/actividad" asChild><BottomTabButton label={org?'Competición':'Comunidad'} iconName={org?'football-outline':'people-outline'} activeIconName={org?'football':'people'}/></TabTrigger>
   <TabTrigger name="stats" href="/stats" asChild><BottomTabButton label="Stats" iconName="stats-chart-outline" activeIconName="stats-chart"/></TabTrigger>
   <TabTrigger name="perfil" href="/perfil" asChild><BottomTabButton label="Perfil" iconName="person-outline" activeIconName="person"/></TabTrigger>
  </BottomTabBar></TabList>
 </Tabs>;
}
const local=StyleSheet.create({tabs:{flex:1,width:'100%'},slot:{flex:1,minHeight:0,width:'100%'},fab:{position:'absolute',bottom:14,right:16,width:52,height:52,borderRadius:26,alignItems:'center',justifyContent:'center',backgroundColor:'#BEF829',elevation:8,zIndex:10}});

import { type ReactNode, type ComponentProps } from 'react';
import Ionicons from '@/components/PelotaIcon';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, type Href } from 'expo-router';
import {useSesion} from '@/context/SesionContext';

export type DashboardAction = { title: string; detail: string; icon: ComponentProps<typeof Ionicons>['name']; href: Href };
export const colors = { bg:'#0D1115', surface:'#1C2025', green:'#BEF829', muted:'#A7B1A9', white:'#FFFFFF' };
export function ActionCards({items, compact=false}:{items:DashboardAction[];compact?:boolean}) {
 const router=useRouter();
 return <View style={styles.grid}>{items.map(item=><Pressable key={item.title} accessibilityRole="button" accessibilityLabel={item.title} onPress={()=>router.push(item.href)} style={({pressed})=>[styles.action,compact&&styles.compact,pressed&&styles.pressed]}>
   <View style={styles.actionTop}><View style={styles.icon}><Ionicons name={item.icon} size={23} color={colors.green}/></View><Ionicons name="arrow-forward" color={colors.muted} size={17}/></View>
   <Text style={styles.actionTitle}>{item.title}</Text><Text style={styles.detail}>{item.detail}</Text>
 </Pressable>)}</View>;
}
export function Dashboard({name,organizer=false,children,after,items}:{name:string;organizer?:boolean;children?:ReactNode;after?:ReactNode;items:DashboardAction[]}) {
 const router=useRouter();
 const {perfil}=useSesion();
 return <SafeAreaView edges={['top','left','right']} style={styles.page}>
  <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
   <View style={styles.header}><View style={{flex:1}}><Text style={styles.brand}>PelotaYa</Text><Text style={styles.detail}>{organizer?'MODO ORGANIZADOR':'MODO PELOTERO'}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Notificaciones" onPress={()=>router.push('/notificaciones')} style={styles.icon}><Ionicons name="notifications-outline" color={colors.green} size={24}/></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Mi perfil" onPress={()=>router.push('/perfil')} style={{width:44,height:44,borderRadius:22,borderWidth:1,borderColor:colors.green,alignItems:'center',justifyContent:'center',overflow:'hidden'}}>{perfil?.avatar_url?<Image source={{uri:perfil.avatar_url}} style={{width:44,height:44}}/>:<Text style={{color:colors.green,fontWeight:'800'}}>{name.slice(0,2).toUpperCase()}</Text>}</Pressable></View>
   <Text style={styles.title}>Hola, {name}</Text>
   <View style={styles.hero}>
    <View style={styles.heroPhoto}><Image source={require('@/assets/images/pelotaya/player.png')} style={styles.photo} resizeMode="cover"/><View style={styles.photoShade}/><View style={styles.photoTag}><Text style={styles.eyebrow}>FÚTBOL AMATEUR</Text></View></View>
    <View style={styles.heroBody}><Text style={styles.heroTitle}>{organizer?'Organiza tu próximo campeonato':'Tu próximo desafío empieza aquí'}</Text><Text style={styles.detail}>{organizer?'Reúne equipos y lleva tus competiciones al siguiente nivel.':'Encuentra torneos, juega con tus amigos y mejora tu nivel.'}</Text><Pressable accessibilityRole="button" onPress={()=>router.push(organizer?'/gestion-torneos/crear':'/torneos')} style={({pressed})=>[styles.cta,pressed&&styles.pressed]}><Text style={styles.ctaText}>{organizer?'Crear torneo':'Explorar torneos'}</Text><Ionicons name="arrow-forward" size={19} color={colors.bg}/></Pressable></View>
   </View>
   {children}
   <Text style={styles.section}>Tu cancha hoy</Text><ActionCards items={items} compact/>{after}
  </ScrollView>
 </SafeAreaView>;
}
export function DashboardMenu({title,subtitle,items,children}:{title:string;subtitle:string;items:DashboardAction[];children?:ReactNode}) {
 return <SafeAreaView edges={['top','left','right']} style={styles.page}><ScrollView contentContainerStyle={[styles.content,{paddingBottom:96}]}><Text style={styles.brand}>PELOTAYA</Text><Text style={styles.title}>{title}</Text><Text style={styles.detail}>{subtitle}</Text>{children}<ActionCards items={items}/></ScrollView></SafeAreaView>;
}
export const styles=StyleSheet.create({
 page:{flex:1,backgroundColor:colors.bg},scroll:{flex:1},content:{width:'100%',maxWidth:760,alignSelf:'center',padding:20,paddingBottom:94,gap:16},
 header:{flexDirection:'row',alignItems:'center',gap:12},brand:{fontSize:22,fontWeight:'900',letterSpacing:2,color:colors.green},title:{fontSize:28,fontWeight:'800',color:colors.white},section:{fontSize:19,fontWeight:'800',color:colors.white},
 detail:{color:colors.muted,fontSize:13,lineHeight:19},hero:{backgroundColor:'#253322',borderRadius:22,overflow:'hidden',borderWidth:1,borderColor:'#405535'},heroPhoto:{height:150,overflow:'hidden',backgroundColor:'#253322'},photo:{width:'100%',height:'100%'},photoShade:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(13,17,21,0.15)'},photoTag:{position:'absolute',top:14,left:14,backgroundColor:'#101511',paddingHorizontal:10,paddingVertical:7,borderRadius:20},eyebrow:{color:colors.green,fontWeight:'800',fontSize:10,letterSpacing:1.2},heroBody:{padding:18,gap:10},heroTitle:{fontSize:25,lineHeight:30,fontWeight:'900',color:colors.white},cta:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:colors.green,borderRadius:13,padding:14,minHeight:48},ctaText:{color:colors.bg,fontWeight:'800',fontSize:15},
 grid:{flexDirection:'row',flexWrap:'wrap',gap:10},action:{backgroundColor:colors.surface,borderRadius:16,borderWidth:1,borderColor:'#303A32',padding:15,gap:9,flexBasis:'100%',flexGrow:1},compact:{flexBasis:'46%'},actionTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},icon:{backgroundColor:'#283525',width:44,height:44,borderRadius:14,alignItems:'center',justifyContent:'center'},actionTitle:{color:colors.white,fontSize:16,fontWeight:'800'},pressed:{opacity:0.75},fab:{position:'absolute',right:20,bottom:16,width:56,height:56,borderRadius:28,backgroundColor:colors.green,alignItems:'center',justifyContent:'center',elevation:8,shadowColor:'#000',shadowOpacity:0.3,shadowRadius:8,shadowOffset:{width:0,height:4}},
});

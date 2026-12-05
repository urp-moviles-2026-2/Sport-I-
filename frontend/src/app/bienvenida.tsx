import {View,Text,StyleSheet} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRouter} from 'expo-router';
import {PrimaryButton} from '@/components/sport';
import {Brand,WelcomeBackground,a} from '@/components/sport/AccessLayout';
export default function Bienvenida(){const router=useRouter();return <View style={a.page}><WelcomeBackground/><SafeAreaView style={s.safe}><View style={s.top}><Brand/><Text style={s.tag}>FÚTBOL AMATEUR</Text></View><View style={s.bottom}><Text style={s.title}>Compite, arma tu equipo y sube tu ELO.</Text><Text style={s.detail}>Encuentra torneos, organiza triangulares con tus amigos y registra cada gol de tu carrera amateur.</Text><PrimaryButton label="Crear cuenta gratis" onPress={()=>router.push('/registro')}/><PrimaryButton label="Ya tengo cuenta" variant="secondary" onPress={()=>router.push('/login')}/></View></SafeAreaView></View>}
const s=StyleSheet.create({safe:{flex:1,padding:24,justifyContent:'space-between'},top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},tag:{color:'#BEF829',fontSize:10,fontWeight:'800',backgroundColor:'#202B20',padding:8,borderRadius:20},bottom:{gap:14,paddingBottom:16},title:{color:'white',fontSize:34,fontWeight:'900',lineHeight:40},detail:{color:'#D7DFDA',fontSize:15,lineHeight:22}});

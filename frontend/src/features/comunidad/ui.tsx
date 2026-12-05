import { Text, TextInput, View, StyleSheet, type TextInputProps } from 'react-native';
import type { ReactNode } from 'react';
import { PrimaryButton } from '@/components/sport';
export const c = StyleSheet.create({
  page: {flex:1, backgroundColor:'#0D1115'}, content:{padding:20,gap:14,paddingBottom:96},
  title:{color:'#fff',fontSize:27,fontWeight:'800'}, heading:{color:'#BEF829',fontSize:19,fontWeight:'700'},
  text:{color:'#E5E7EB',fontSize:15,lineHeight:22}, muted:{color:'#A7B1A9',fontSize:13,lineHeight:19},
  card:{backgroundColor:'#1C2025',borderRadius:16,padding:16,gap:10}, row:{flexDirection:'row',flexWrap:'wrap',gap:8},
  input:{color:'#fff',backgroundColor:'#101511',borderColor:'#465344',borderWidth:1,borderRadius:10,padding:12},
  error:{color:'#F87171',fontSize:14}, score:{fontSize:36,fontWeight:'900',color:'#BEF829',textAlign:'center'},
});
export function Campo(props: TextInputProps) { return <TextInput placeholderTextColor="#89928B" {...props} style={[c.input,props.style]} />; }
export function Tarjeta({children}:{children:ReactNode}) { return <View style={c.card}>{children}</View>; }
export function Opciones<T extends string | number>({valores,valor,onChange,label}:{valores:readonly T[];valor:T;onChange:(v:T)=>void;label?:(v:T)=>string}) {
  return <View style={c.row}>{valores.map(v=><PrimaryButton key={String(v)} label={label?.(v) ?? String(v)} variant={valor===v?'primary':'secondary'} onPress={()=>onChange(v)} />)}</View>;
}

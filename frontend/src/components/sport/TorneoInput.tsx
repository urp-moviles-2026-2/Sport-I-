import { TextInput, Text, View } from 'react-native';
import { SportColors as c } from '@/theme';
export function TorneoInput({label,value,onChangeText}:{label:string;value:string;onChangeText:(v:string)=>void}) {
 return <View style={{gap:6}}><Text style={{color:c.text}}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} placeholder={label} placeholderTextColor={c.muted} style={{color:c.text,backgroundColor:c.elevated,borderRadius:10,padding:12,borderWidth:1,borderColor:c.border}} /></View>;
}

import { Redirect, useLocalSearchParams } from 'expo-router';
export default function DetalleTorneoLegacy() {
  const {id}=useLocalSearchParams<{id:string}>();
  return <Redirect href={{pathname:'/explorar-torneos/[id]',params:{id}}} />;
}

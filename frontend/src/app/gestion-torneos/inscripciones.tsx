import {Redirect,useLocalSearchParams} from 'expo-router';
export default function Screen(){const {id}=useLocalSearchParams<{id:string}>();return <Redirect href={id?{pathname:'/competicion',params:{tid:id,section:'inscripciones'}}:'/gestion-torneos'}/>;}

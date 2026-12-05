import { useSesion } from '@/context/SesionContext';
import { DashboardMenu } from '@/components/sport/FinalDashboard';
import ComunidadScreen from '@/features/comunidad/ComunidadScreen';
export default function ActividadTab(){const {rolActivo,puedeOrganizar}=useSesion();if(rolActivo==='organizador'&&puedeOrganizar)return <DashboardMenu title="Competición" subtitle="Administra las fases y los resultados de tus campeonatos." items={[
 {title:'Llaves y partidos',detail:'Genera llaves, asigna árbitros y registra resultados',icon:'football-outline',href:'/competicion'},
 {title:'Torneos e inscripciones',detail:'Gestiona participantes y estados',icon:'clipboard-outline',href:'/torneos'},
 {title:'Campeones',detail:'Consulta el resultado de cada campeonato',icon:'trophy-outline',href:'/competicion/campeon'},
 ]}/>;return <ComunidadScreen tab/>;}

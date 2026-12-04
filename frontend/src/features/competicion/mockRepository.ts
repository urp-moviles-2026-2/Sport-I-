import AsyncStorage from '@react-native-async-storage/async-storage';
import {LocalRepository} from './repository';
export const createRepository=(userId:string,organizer:boolean)=>new LocalRepository(AsyncStorage,userId,organizer);

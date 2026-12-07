import Storage from 'expo-sqlite/kv-store';
import {Platform} from 'react-native';
import * as Notifications from 'expo-notifications';
import {parseEcho,matchingEchoSchedule,isEchoId,isEchoNotification,echoTestContent,replaceEchoSchedule,clearEchoSchedule,ECHO_TITLE,ECHO_TEST_ID,type EchoPreferences,type EchoStatus,type EchoScheduler} from '@/core/reminders/morningEcho';
const KEY='rem-oracle.morning-echo.preferences.v1';
const QUIET='morning-echo-quiet-v1',SOUND='morning-echo-sound-v1';
let tail:Promise<unknown>=Promise.resolve();
function serial<T>(action:()=>Promise<T>):Promise<T>{const run=tail.catch(()=>undefined).then(action);tail=run;return run;}
const scheduler:EchoScheduler={
 list:async()=> (await Notifications.getAllScheduledNotificationsAsync()).map(n=>n.identifier),
 cancel:Notifications.cancelScheduledNotificationAsync,
 schedule:async item=>{await Notifications.scheduleNotificationAsync({
  identifier:item.identifier,
  content:{title:ECHO_TITLE,body:item.message,sound:item.sound?'default':false,data:{kind:'morning-echo',sound:item.sound},...(Platform.OS==='ios'?{interruptionLevel:item.sound?'active':'passive'} as const:{})},
  trigger:{type:Notifications.SchedulableTriggerInputTypes.WEEKLY,weekday:item.weekday,hour:item.hour,minute:item.minute,...(Platform.OS==='android'?{channelId:item.sound?SOUND:QUIET}:{})}
 });},
};
async function permitted(){const p=await Notifications.getPermissionsAsync();return p.granted||p.ios?.status===Notifications.IosAuthorizationStatus.PROVISIONAL;}
async function status():Promise<EchoStatus>{
 const preferences=parseEcho(await Storage.getItem(KEY));
 const permission=await permitted(),ids=await scheduler.list(),scheduled=ids.filter(isEchoId).length;
 return {preferences,permission,scheduled,available:true,notice:!preferences.enabled?(scheduled?'Reminder requests remain. Switch off and save to remove them.':'Morning Echo is off.'):!permission?'Notifications are blocked by device settings.':!matchingEchoSchedule(preferences,ids)?'Schedule incomplete. Save to repair it.':'Reminder scheduled. Device power settings and Do Not Disturb may affect delivery.'};
}
async function ensureEchoPermission(){
  if(Platform.OS==='android'){
   await Notifications.setNotificationChannelAsync(QUIET,{name:'Morning Echo · silent',importance:Notifications.AndroidImportance.LOW,sound:null,enableVibrate:false,showBadge:false,lockscreenVisibility:Notifications.AndroidNotificationVisibility.PRIVATE});
   await Notifications.setNotificationChannelAsync(SOUND,{name:'Morning Echo · sound',importance:Notifications.AndroidImportance.DEFAULT,sound:'default',enableVibrate:false,showBadge:false,lockscreenVisibility:Notifications.AndroidNotificationVisibility.PRIVATE});
  }
  if(!await permitted()){await Notifications.requestPermissionsAsync();if(!await permitted())throw Error('Notifications are not allowed. You can enable them in device settings.');}
}
export const loadEcho=()=>serial(status);
// One explicit, immediate test. No repeating request or preference write.
export const testEcho=(value:EchoPreferences)=>serial(async()=>{
 await ensureEchoPermission();
 const p=parseEcho(JSON.stringify(value));
 await Notifications.dismissNotificationAsync(ECHO_TEST_ID).catch(()=>undefined);
 await Notifications.cancelScheduledNotificationAsync(ECHO_TEST_ID).catch(()=>undefined);
 await Notifications.scheduleNotificationAsync({
   identifier:ECHO_TEST_ID,
   content:{...echoTestContent(p),...(Platform.OS==='ios'?{interruptionLevel:p.sound?'active':'passive'} as const:{})},
   trigger:Platform.OS==='android'?{channelId:p.sound?SOUND:QUIET}:null
 });
});

export const saveEcho=(value:EchoPreferences)=>serial(async()=>{
 const p=parseEcho(JSON.stringify(value));
 if(value.enabled&&!p.enabled)throw Error('Choose a valid time and at least one day.');
 if(p.enabled){
  await ensureEchoPermission();
 }
 try{
  await replaceEchoSchedule(scheduler,p);
  await Storage.setItem(KEY,JSON.stringify(p));
 }catch(error){
  // Fail to off rather than leave an unknown partial repeating schedule.
  await clearEchoSchedule(scheduler).catch(()=>undefined);
  await Storage.setItem(KEY,JSON.stringify({...p,enabled:false})).catch(()=>undefined);
  throw error;
 }
 return status();
});
export const echoSupported=true;
Notifications.setNotificationHandler({handleNotification:async notification=>{
 const echo=isEchoNotification(notification.request.identifier,notification.request.content.data?.kind);
 const sound=echo&&notification.request.content.data?.sound===true;
 return {shouldShowBanner:false,shouldShowList:echo,shouldPlaySound:sound,shouldSetBadge:false};
}});

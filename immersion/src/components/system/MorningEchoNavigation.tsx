import {useEffect,useRef} from 'react';
import {usePathname,useRootNavigationState,router} from 'expo-router';
import * as Notifications from 'expo-notifications';
import {isEchoId} from '@/core/reminders/morningEcho';
import {useSettingsStore} from '@/stores/useSettingsStore';
// Wait for the existing opening/onboarding; never bypass draft recovery.
export function MorningEchoNavigation(){
 const response=Notifications.useLastNotificationResponse();
 const pathname=usePathname(),root=useRootNavigationState();
 const onboarded=useSettingsStore(s=>s.hasCompletedOnboarding);
 const handled=useRef('');
 useEffect(()=>{
  if(!root?.key||!onboarded||pathname==='/'||pathname==='/onboarding'||!response)return;
  const request=response.notification.request;
  if(response.actionIdentifier!==Notifications.DEFAULT_ACTION_IDENTIFIER||!isEchoId(request.identifier)||request.content.data.kind!=='morning-echo')return;
  const event=request.identifier+':'+response.notification.date;
  if(handled.current===event)return;handled.current=event;
  if(pathname!=='/dream/new')router.push('/dream/new');
  Notifications.clearLastNotificationResponse();
 },[response,pathname,root?.key,onboarded]);
 return null;
}

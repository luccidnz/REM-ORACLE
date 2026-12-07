import {useEffect,useRef} from 'react';
import {usePathname,useRootNavigationState,router} from 'expo-router';
import * as Notifications from 'expo-notifications';
import {shouldOpenEcho} from '@/core/reminders/morningEcho';
// Register foreground notification behaviour at app startup, not on first Settings visit.
import '@/services/reminders/morningEcho';
import {useSettingsStore} from '@/stores/useSettingsStore';
// Wait for the existing opening/onboarding; never bypass draft recovery.
export function MorningEchoNavigation(){
 const response=Notifications.useLastNotificationResponse();
 const pathname=usePathname(),root=useRootNavigationState();
 const onboarded=useSettingsStore(s=>s.hasCompletedOnboarding);
 const handled=useRef('');
 useEffect(()=>{
  if(!response)return;
  const request=response.notification.request;
  if(!shouldOpenEcho({ready:Boolean(root?.key),onboarded,pathname,identifier:request.identifier,kind:request.content.data?.kind,defaultAction:response.actionIdentifier===Notifications.DEFAULT_ACTION_IDENTIFIER}))return;
  const event=request.identifier+':'+response.notification.date;
  if(handled.current===event)return;handled.current=event;
  if(pathname!=='/dream/new')router.push('/dream/new');
  Notifications.clearLastNotificationResponse();
 },[response,pathname,root?.key,onboarded]);
 return null;
}

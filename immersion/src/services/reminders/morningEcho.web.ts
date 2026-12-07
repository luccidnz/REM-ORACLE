import {defaultEcho,type EchoPreferences,type EchoStatus} from '@/core/reminders/morningEcho';
export const echoSupported=false;
export async function loadEcho():Promise<EchoStatus>{return {preferences:defaultEcho(),scheduled:0,available:false,permission:false,notice:'Preview only. Scheduled reminders are available in the native app, not the browser tester.'};}
export async function saveEcho(_value:EchoPreferences):Promise<EchoStatus>{throw Error('Scheduled notifications are not supported in this browser build.');}
export async function testEcho(_value:EchoPreferences):Promise<void>{throw Error('Test notifications require the native app.');}

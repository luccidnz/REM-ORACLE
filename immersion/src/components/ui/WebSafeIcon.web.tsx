import type {ComponentProps,ReactNode} from 'react';
import type {ColorValue} from 'react-native';
import type {Ionicons} from '@expo/vector-icons';
type Name=ComponentProps<typeof Ionicons>['name'];
// Browser-native vector icons avoid web-font loading failures and distinguish
// destructive actions, navigation, and discovery even when colour is absent.
const add=<path d="M12 5v14M5 12h14"/>;
const close=<path d="m6 6 12 12M18 6 6 18"/>;
const star=<path d="m12 3 2.8 5.9 6.5.8-4.8 4.6 1.2 6.5-5.7-3.1-5.7 3.1 1.2-6.5L2.7 9.7l6.5-.8Z"/>;
const pin=<><path d="m15 3 6 6-3 1-3.6 4.6.1 3.1-2 2-6.2-6.2 2-2 3.1.1L16 8Z"/><path d="m9 15-5 5"/></>;
const eye=<><path d="M2 12s3.8-6 10-6 10 6 10 6-3.8 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.7"/></>;
const sparkles=<><path d="m12 2 2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3Z"/><path d="M5 2v4M3 4h4M20 18v4M18 20h4"/></>;
const lock=<><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>;
const volume=<><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></>;
const mute=<><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="m16 9 6 6m0-6-6 6"/></>;
const mic=<><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/></>;
const map=<><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15M15 6v15"/></>;
const moon=<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.7 8.7 0 1 0 11 11Z"/>;
const person=<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="9" r="3"/><path d="M5.5 19a7 7 0 0 1 13 0"/></>;
const symbols:Partial<Record<Name,ReactNode>>={
 add,close,
 'search-outline':<><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
 'close-circle':<><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/></>,
 'albums-outline':<><rect x="5" y="6" width="15" height="15" rx="2"/><path d="M16 3H5a2 2 0 0 0-2 2v11M8 16l3-3 3 3 2-2 3 3"/></>,
 'eye-outline':eye,
 'star-outline':star,star:<g fill="currentColor">{star}</g>,
 'pin-outline':pin,pin:<g fill="currentColor">{pin}</g>,
 'chevron-forward':<path d="m9 5 7 7-7 7"/>,
 'chevron-back':<path d="m15 5-7 7 7 7"/>,
 'arrow-forward':<path d="M4 12h16m-6-6 6 6-6 6"/>,
 sparkles,'sparkles-outline':sparkles,
 'time-outline':<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
 'git-compare-outline':<><path d="M3 7h16m-4-4 4 4-4 4M21 17H5m4-4-4 4 4 4"/></>,
 'lock-closed':lock,'lock-closed-outline':lock,
 'settings-outline':<><path d="m10 3 4 0 .7 2.7 2 .9 2.6-1 2 3.5-2 2 .1 2.2 2 2-2 3.5-2.6-1-2 .9L14 21h-4l-.7-2.7-2-.9-2.6 1-2-3.5 2-2-.1-2.2-2-2 2-3.5 2.6 1 2-.9Z"/><circle cx="12" cy="12" r="3"/></>,
 'shield-checkmark-outline':<><path d="M12 2 4 5v6c0 5 3.3 8.4 8 11 4.7-2.6 8-6 8-11V5Z"/><path d="m8 12 3 3 5-6"/></>,
 'cloud-offline-outline':<><path d="M4 16a5 5 0 0 1 1-9 7 7 0 0 1 12 2 4 4 0 0 1 3 7M7 18h10M3 3l18 18"/></>,
 'information-circle-outline':<><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7" r=".6" fill="currentColor"/></>,
 'business-outline':<><path d="M4 21V4h11v17M15 10h5v11M2 21h20M8 8h3M8 12h3M8 16h3"/></>,
 'calendar-outline':<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2m4 0h2m-8 3h2"/></>,
 'mic-outline':mic,mic,
 stop:<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/>,
 'hardware-chip-outline':<><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4M18 9h4m-4 6h4"/></>,
 'phone-portrait-outline':<><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/></>,
 'accessibility-outline':<><circle cx="12" cy="4" r="2"/><path d="m4 8 8 2 8-2M12 10v4m0 0-4 8m4-8 4 8"/></>,
 'volume-high-outline':volume,'volume-medium':volume,'volume-mute-outline':mute,
 'checkmark-circle':<><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
 'ellipse-outline':<circle cx="12" cy="12" r="8"/>,
 'trash-outline':<><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></>,
 'locate-outline':<><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></>,
 pause:<><path d="M9 5v14M15 5v14" strokeWidth="3"/></>,
 play:<path d="m8 5 12 7-12 7Z" fill="currentColor"/>,
 'warning-outline':<><path d="M12 3 22 20H2Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".5" fill="currentColor"/></>,
 'map-outline':map,map,
 'moon-outline':moon,moon:<g fill="currentColor">{moon}</g>,
 'person-circle-outline':person,'person-circle':person,
 'bug-outline':<><rect x="7" y="7" width="10" height="13" rx="5"/><path d="m9 7-3-4m9 4 3-4M3 9l4 2m10 0 4-2M3 15h4m10 0h4M12 10v10"/></>,
 'planet-outline':<><circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="11" ry="3.5" transform="rotate(-32 12 12)"/></>,
 'git-network-outline':<><circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M5 17v-5h14v5"/></>,
 'finger-print-outline':<><path d="M4 12a8 8 0 0 1 16 0M7 16v-4a5 5 0 0 1 10 0v3M10 20v-8a2 2 0 0 1 4 0v7M4 16v2m13 0-1 3"/></>
};
export function WebSafeIcon({name,size,color}:{name:Name;size:number;color:ColorValue}){
 const ink=typeof color==='string'?color:'currentColor';
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={ink} color={ink} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{display:'block',flexShrink:0}}>{symbols[name]??<path d="m12 4 8 8-8 8-8-8Z"/>}</svg>;
}

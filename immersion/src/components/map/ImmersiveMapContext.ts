import { createContext } from 'react';

// Transient app chrome state only: never persisted in the dream vault.
export const ImmersiveMapContext=createContext<(active:boolean)=>void>(()=>{});

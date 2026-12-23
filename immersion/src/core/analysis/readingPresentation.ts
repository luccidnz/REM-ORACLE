import type { DreamRecord } from '../models.js';
import { analyseDream, ENGINE_VERSION } from './deterministicAnalyzer.js';

// Presentation only. Never change saved analysis, graph metadata or the vault.
// Unknown/future versions and externally authored analyses are left untouched.
export function needsReadingRefresh(dream:DreamRecord){
 const version=dream.analysis.engineVersion??'';
 if(dream.analysis.source!=='local-oracle-v1'||version===ENGINE_VERSION)return false;
 if(version==='local-oracle-1.2.9')return /\b(?:eagles?|owls?|birds?|flew|soared|(?:north|south|stewart|great barrier|waiheke)\s+island)\b/i.test(dream.content);
 return /^local-oracle-1\.(?:[01](?:\.\d+)?|2\.[0-8])$/.test(version);
}
export function readingPresentation(dream:DreamRecord){
 const saved=dream.analysis;
 if(!needsReadingRefresh(dream))return {analysis:saved,recomputed:false};
 const date=new Date(dream.createdAt);
 if(!Number.isFinite(date.getTime()))return {analysis:saved,recomputed:false};
 return {analysis:analyseDream(dream,date),recomputed:true};
}

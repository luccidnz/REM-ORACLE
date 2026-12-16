import type { DreamRecord } from '../models.js';
import { analyseDream, ENGINE_VERSION } from './deterministicAnalyzer.js';

// Presentation only. Never change saved analysis, graph metadata or the vault.
// Unknown/future versions and externally authored analyses are left untouched.
export function readingPresentation(dream:DreamRecord){
 const saved=dream.analysis;
 const version=saved.engineVersion??'';
 const older=/^local-oracle-1\.(?:[01](?:\.\d+)?|2\.[0-7])$/.test(version);
 if(saved.source!=='local-oracle-v1'||!older||version===ENGINE_VERSION)return {analysis:saved,recomputed:false};
 const date=new Date(dream.createdAt);
 if(!Number.isFinite(date.getTime()))return {analysis:saved,recomputed:false};
 return {analysis:analyseDream(dream,date),recomputed:true};
}

// Verify durable user-owned fields without coupling verification to derived
// graph coordinates, reading versions or analysis JSON representation.
export type VaultIdentity={id:string;title:string;content:string;dreamDate:string;createdAt:string;updatedAt:string;isLucid:boolean;isPinned:boolean;isFavourite:boolean;audioUri?:string|null};
export function sameVaultIdentity(a:VaultIdentity,b:VaultIdentity){
 return a.id===b.id&&a.title===b.title&&a.content===b.content&&a.dreamDate===b.dreamDate&&a.createdAt===b.createdAt&&a.updatedAt===b.updatedAt&&a.isLucid===b.isLucid&&a.isPinned===b.isPinned&&a.isFavourite===b.isFavourite&&(a.audioUri??null)===(b.audioUri??null);
}
export function verifyVaultIdentities(expected:readonly VaultIdentity[],actual:readonly VaultIdentity[]){
 if(actual.length!==expected.length)throw new Error('Vault record count could not be confirmed.');
 const byId=new Map(actual.map(d=>[d.id,d]));
 if(byId.size!==actual.length||new Set(expected.map(d=>d.id)).size!==expected.length)throw new Error('Vault record identities could not be confirmed.');
 for(const d of expected){const found=byId.get(d.id);if(!found||!sameVaultIdentity(d,found))throw new Error('Vault record readback could not be confirmed.');}
 return actual.length;
}
// A single-record deletion must not erase the only recovery copy of OTHER
// records. A full, explicitly confirmed vault replacement is a separate path.
export function hasUnrelatedMissingCheckpointRecords(current:readonly {id:string}[],checkpoint:readonly {id:string}[],deletingId:string){
 const ids=new Set(current.map(d=>d.id));
 return checkpoint.some(d=>d.id!==deletingId&&!ids.has(d.id));
}

// Compare sets, not totals: an equal-sized checkpoint can still contain a
// missing dream while lacking a new one. Never expose record contents.
export function checkpointCoverage(currentIds:readonly string[],checkpoint:readonly {id:string}[]){
 const current=new Set(currentIds),saved=new Set(checkpoint.map(d=>d.id));
 let missingFromJournal=0,missingFromCheckpoint=0;
 for(const id of saved)if(!current.has(id))missingFromJournal++;
 for(const id of current)if(!saved.has(id))missingFromCheckpoint++;
 return {missingFromJournal,missingFromCheckpoint};
}

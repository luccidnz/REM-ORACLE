// Existing records always win. A duplicate ID in one backup is imported once.
export function missingVaultRecords<T extends {id:string}>(existing:readonly T[],incoming:readonly T[]){
  const expectedIds=new Set(existing.map(record=>record.id));
  const missing:T[]=[];
  for(const record of incoming){
    if(expectedIds.has(record.id))continue;
    expectedIds.add(record.id);
    missing.push(record);
  }
  return {missing,expectedIds,skipped:incoming.length-missing.length};
}

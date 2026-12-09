import sqlite3, tempfile, pathlib, subprocess, json
root=pathlib.Path(__file__).resolve().parent.parent
module=(root/'immersion/public/vault-record-inspector.mjs').as_uri()
with tempfile.TemporaryDirectory() as tmp:
    for page_size in (512,4096,65536):
        for count in (0,3,300):
            path=pathlib.Path(tmp)/f'{page_size}-{count}.db'
            with sqlite3.connect(path) as db:
                db.execute(f'PRAGMA page_size={page_size}')
                db.execute('CREATE TABLE dreams(id TEXT PRIMARY KEY, content TEXT)')
                db.execute('CREATE TABLE dream_connections(id TEXT PRIMARY KEY)')
                db.executemany('INSERT INTO dreams VALUES(?,?)',[(str(i),'fictional '* (1 if i%2 else 1200)) for i in range(count)])
                db.executemany('INSERT INTO dream_connections VALUES(?)',[(str(i),) for i in range(count//2)])
            before=path.read_bytes()
            js="import {inspectSQLite} from "+json.dumps(module)+";import {readFileSync} from 'node:fs';const b=readFileSync(process.argv[1]);console.log(JSON.stringify(inspectSQLite(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))));"
            actual=json.loads(subprocess.check_output(['node','--input-type=module','-e',js,str(path)],text=True))
            assert actual['dreamRows']==count and actual['connectionRows']==count//2, actual
            assert path.read_bytes()==before
            print(f'PASS page size {page_size}, dreams {count}')

import runpy
from pathlib import Path
scope = runpy.run_path(str(Path(__file__).with_name('ci-scope.py')))['scope']
light, full = (False,False,False), (True,True,True)
for action in ['opened','reopened','synchronize']:
    for path, expected in [
        ('docs/a.md',light),('immersion/src/core/analysis/reading.ts',light),
        ('immersion/src/components/map/Map.tsx',(True,False,False)),
        ('immersion/app/(tabs)/map.tsx',(True,False,False)),
        ('immersion/src/stores/useDreamStore.ts',(True,False,True)),
        ('immersion/src/db/database.web.ts',(True,False,True)),
        ('immersion/src/services/backup/save.ts',(True,False,True)),
        ('immersion/src/components/Voice.native.tsx',(False,True,False)),
        ('immersion/android/vault.kt',full),('immersion/package-lock.json',full),
        ('unknown',full),('.github/workflows/validate.yml',full)]:
        assert scope(action,False,'renaissance/a',[path])==expected,path
        assert scope(action,True,'renaissance/a',[path])==light
        assert scope(action,False,'release/v1',[path])==full
        assert scope('ready_for_review',True,'work',[path])==full
        assert scope('workflow_dispatch',False,'',[path])==full
assert scope('synchronize',False,'work',[])==full
assert scope('converted_to_draft',False,'work',['unknown'])==light
assert scope('opened',False,'work',['android/build.gradle','immersion/src/db/store.ts'])==full

"""Select checks for a whole PR. Unknown paths receive full coverage."""
import os
import re
import subprocess


def scope(action, draft, branch, paths):
    if action in ('workflow_dispatch', 'ready_for_review'):
        return True, True, True
    if draft or action == 'converted_to_draft':
        return False, False, False
    if branch.startswith('release/') or not paths:
        return True, True, True
    browser = android = vault = False
    for path in paths:
        p = path.lower()
        if re.search(r'vault|storage|migration|schema|database|backup|restore|persist|sqlite|codex|releasewatcher|/stores/|/db/|encrypt|recovery', p):
            browser = vault = True
            if re.search(r'android|native|gradle|manifest|plugin|package|workflow|\.zip$', p):
                android = True
        elif re.search(r'android|\.native\.|gradle|/plugins/', p):
            android = True
        elif p.startswith(('docs/', 'immersion/tests/')) or p.endswith('.md'):
            continue
        elif p.startswith(('immersion/src/core/map/', 'immersion/src/core/analysis/', 'immersion/src/core/insights/')) and p.endswith('.ts'):
            continue
        elif p.startswith(('immersion/app/', 'immersion/src/components/', 'immersion/src/theme/')) or p == 'scripts/browser-smoke.mjs':
            browser = True
        else:
            return True, True, True
    return browser, android, vault


if __name__ == '__main__':
    action = os.environ['CI_ACTION']
    draft = os.environ['CI_DRAFT'] == 'true'
    paths = []
    if action not in ('workflow_dispatch', 'ready_for_review', 'converted_to_draft') and not draft:
        base = os.environ['CI_BASE']
        # Compare both trees, including deleted paths and both sides of renames.
        # Base drift can add checks. A missing comparison must never skip them.
        try:
            subprocess.run(['git','fetch','--no-tags','--depth=1','origin',base], check=True)
            paths = subprocess.check_output(['git','diff','--no-renames','--name-only','-z',base,'HEAD']).decode().split(chr(0))[:-1]
        except (subprocess.CalledProcessError, UnicodeError):
            print('::warning::Unable to compare trees. Running all checks.')
    checks = scope(action, draft, os.environ['GITHUB_HEAD_REF'], paths)
    with open(os.environ['GITHUB_OUTPUT'], 'a') as out, open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as summary:
        for key, value in zip(('browser', 'android', 'vault'), checks):
            print(f'{key}={str(value).lower()}', file=out)
            print(f'- {key} requested = {value}', file=summary)

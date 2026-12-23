import json
import shutil
import subprocess
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parents[2]
MODULES = [ROOT / name for name in json.loads((ROOT / 'modules.json').read_text('utf-8'))['modules']]
OUTPUT = ROOT / 'dist/preview'


def run(*args):
    subprocess.run(args, cwd=ROOT, check=True)


def preview():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    run('node', TOOLS / 'compile.cjs', OUTPUT / 'game.js')
    interface = next(module for module in MODULES if module.name == '20-UI') / 'src'
    shutil.copyfile(interface / 'review.html', OUTPUT / 'index.html')
    shutil.copyfile(interface / 'review.css', OUTPUT / 'review.css')
    for module in MODULES:
        for asset in (module / 'assets').rglob('*'):
            if asset.suffix in {'.png', '.mp3', '.jpg', '.webp', '.mp4'}:
                destination = OUTPUT / asset.relative_to(module)
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(asset, destination)
    print(OUTPUT / 'index.html')


def execute(command, browser):
    if command in {'preview', 'build'}:
        preview()
    elif command == 'matrix':
        run('node', TOOLS / 'compile.cjs', '--matrix')
    elif command == 'test':
        for name in ['sluice', 'lockworks', 'spacing', 'seraph', 'b7_opening', 'extended_curve', 'decisions', 'scale_test', 'pose_export', 'l4_motion_audit', 'l4_mechanics', 'blade_anchor', 'trajectory', 'l4_vfx_binding', 'victory', 'l4_victory', 'l4_levels', 'l4_boss_calibration', 'l4_report', 'strategy_spread']:
            test = next(module / 'tests' / (name + '.cjs') for module in MODULES if (module / 'tests' / (name + '.cjs')).exists())
            run('node', test)
        if browser:
            preview()
            run(sys.executable, '-B', '-X', 'utf8', ROOT / '08-engineering/23-QA/tests/review_test.py')
            run(sys.executable, '-B', '-X', 'utf8', ROOT / '08-engineering/23-QA/tests/l4_level_browser.py')
    else:
        from catalog import catalog
        catalog(ROOT, MODULES, command == 'index')

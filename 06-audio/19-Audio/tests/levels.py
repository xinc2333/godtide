"""Render every generated sound offline in Chrome and check its level, balance and joins.

    python -X utf8 -B 06-audio/19-Audio/tests/levels.py effects
    python -X utf8 -B 06-audio/19-Audio/tests/levels.py scenes [first] [count]
    python -X utf8 -B 06-audio/19-Audio/tests/levels.py journey
    python -X utf8 -B 06-audio/19-Audio/tests/levels.py excerpts <folder>

Numbers only: nothing here can say whether the music is pleasant.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from statistics import median
from urllib.parse import unquote
import json
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
HITS = [{'primary': 1, 'arm': arm, 'force': .5, 'bolt': arm == 1} for arm in range(3)] + [
    {'primary': 1, 'arm': 0, 'force': .9, 'heavy': 1}, {'primary': 1, 'arm': 0, 'plate': 1}, {'arm': 0, 'crit': 1, 'force': .7}]
KINDS = {'stationOpen': ['shop', 'camp', 'event', 'vault'], 'boonProc': ['fire', 'ice', 'bolt', 'blood', 'shield', 'star'],
         'roomEnter': ['battle', 'elite', 'boss', 'shop']}
PLAIN = ('kill elite shellBreak hurt clash dash slash heavy shot perfect level upgrade pickup win death start gateFinish closeIn drawReady ult skill cast '
         'counter flowCatch shutter wingLock wingFire cleaver arcLock arcDrop beam bellIn bellOut bell reprise crumple barrier executable glass awaken '
         'uiMove uiPress uiBack uiConfirm uiClaim '
         'lootDrop lootTaken gateOpen gateChosen purchase crystal relicGain flowLost champion bossEnter wardenEnter wardenPhase fortune mend').split()
# scene, heat, elite, fewest and most notes in an ordinary bar
SCENES = [('menu', .4, False, 0, 12), ('calm', .4, False, 1, 16), ('rest', .4, False, 0, 12), ('upper', .35, False, 5, 40), ('upper', .95, False, 5, 60),
          ('lower', .6, False, 5, 60), ('lower', .7, True, 5, 60), ('warden', .7, False, 5, 60), ('boss', .75, False, 5, 60), ('finale', .85, False, 5, 60),
          ('win', .4, False, 0, 20), ('dead', .3, False, 0, 16)]
JOURNEY = [(0, 'menu', .4), (6, 'upper', .5), (16, 'rest', .4), (22, 'calm', .4), (29, 'lower', .7), (39, 'warden', .7), (47, 'boss', .75), (55, 'finale', .9), (63, 'win', .4)]


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    folder = ROOT / '.cache/levels'

    def log_message(self, *args):
        pass

    def do_POST(self):
        self.folder.mkdir(parents=True, exist_ok=True)
        (self.folder / Path(unquote(self.path)).name).write_bytes(self.rfile.read(int(self.headers['Content-Length'])))
        self.send_response(200)
        self.end_headers()


def tidy(report, name, ceiling=-.5):
    assert not report['bad'], (name, 'not a number')
    assert report['peak'] < ceiling, (name, 'peak', report['peak'])
    assert abs(report['dc']) < .002, (name, 'offset', report['dc'])


def effects(call):
    jobs = [('hit', event) for event in HITS] + [(key, {'kind': kind, 'act': 1}) for key, kinds in KINDS.items() for kind in kinds]
    jobs += [('flowUp', {'level': n}) for n in (1, 2, 3)] + [('wardenCast', {'pattern': n}) for n in range(3)]
    jobs += [(key, {'arm': 1, 'kind': 0, 'rank': 3, 'amount': 12, 'grounded': True}) for key in PLAIN]
    for key, event in jobs:
        report = call('effect', {'type': key, 'event': event})
        name = key + ' ' + str(event.get('kind', event.get('level', event.get('pattern', '')))) if key in KINDS or key in ('flowUp', 'wardenCast') else key
        tidy(report, name)
        assert report['momentary'] > -68, (name, 'silent', report['momentary'])
        print(f"{name:22} peak {report['peak']:6.1f}  loudest 0.1 s {report['crack']:6.1f}  middle {report['middle']} Hz")


def scenes(call, first=0, count=99):
    hit = median(call('effect', {'type': 'hit', 'event': event})['crack'] for event in HITS)
    print(f'landed blow {hit:.1f}')
    for name, heat, elite, low, high in SCENES[first:first + count]:
        report = call('music', {'moves': [[0, name, {'heat': heat, 'elite': elite}]], 'seconds': 64})
        tidy(report, name, -3)
        gap = hit - report['integrated']
        notes = [n for _, _, n in report['bars'][:-1]]
        assert low <= min(notes) and max(notes) <= high, (name, notes)
        assert report['quietest'] > -52, (name, 'gap', report['quietest'])
        if name not in ('menu', 'calm', 'rest', 'win', 'dead'):
            assert 7.5 <= gap <= 12.5, (name, 'under the blow by', gap)
        assert report['voices'] <= 14, (name, report['voices'])
        print(f"{name:7}{heat}{' elite' if elite else ''} peak {report['peak']:.1f} loudness {report['integrated']:.1f} ({gap:.1f} under) quietest {report['quietest']:.1f} "
              f"corner {report['jump']:.3f} middle {report['middle']} Hz centroid {report['centroid']} notes/bar {min(notes)}-{max(notes)} "
              f"voices {report['mean']:.1f} mean {report['voices']} most, build {report['build']:.0f} ms, write {report['write']:.0f} ms")


def journey(call):
    report = call('music', {'moves': [[t, name, {'heat': heat}] for t, name, heat in JOURNEY], 'seconds': 74, 'name': 'journey.wav'})
    tidy(report, 'journey', -3)
    assert report['quietest'] > -52, report['quietest']
    assert [row[2] for row in report['joins']] == [row[1] for row in JOURNEY[1:]], report['joins']
    for (at, old, new), (asked, _, _), seam in zip(report['joins'], JOURNEY[1:], report['seams']):
        assert 0 <= at - asked < 2.8, (old, new, at - asked)
        assert seam < .06, (old, new, 'click', seam)
        print(f'{old:7}-> {new:7} asked {asked} changed {at:.2f} corner {seam:.4f}')
    print('largest corner anywhere', round(report['jump'], 3), 'quietest', round(report['quietest'], 1))


def excerpts(call, folder):
    Handler.folder = Path(folder)
    # Ten decibels above the in-game default, so the files are comfortable on their own.
    for name, scene, heat, at in [('upstream-fight', 'upper', .85, 14), ('boss', 'finale', .9, 14), ('menu', 'menu', .4, 2)]:
        report = call('music', {'moves': [[0, scene, {'heat': heat}]], 'seconds': at + 20, 'volume': 2, 'name': name + '.wav', 'excerpt': [at, 20], 'seed': 7})
        tidy(report, name)
        print(name, f"peak {report['peak']:.1f} loudness {report['integrated']:.1f}")


if __name__ == '__main__':
    task, *rest = sys.argv[1:] or ['effects']
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT))) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        base, errors = f'http://127.0.0.1:{server.server_port}/', []
        try:
            with sync_playwright() as pw:
                browser = pw.chromium.launch(channel='chrome', headless=True)
                page = browser.new_page()
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(base + 'package.json')
                page.set_content(f'<script type=module src="{base}06-audio/19-Audio/tests/levels.js"></script>')
                page.wait_for_function('window.levels', timeout=15000)
                {'effects': effects, 'scenes': scenes, 'journey': journey, 'excerpts': excerpts}[task](
                    lambda kind, job: page.evaluate('([kind,job])=>levels[kind](job)', [kind, job]), *(int(v) if v.isdigit() else v for v in rest))
                browser.close()
        finally:
            server.shutdown()
        assert not errors, errors
    print('PASS', task)

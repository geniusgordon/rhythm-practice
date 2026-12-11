"""Observe the migrated React UI for ten real minutes without a fake clock."""
import json
import subprocess
import time
from pathlib import Path
ROOT = Path(__file__).resolve().parent
SESSION = 'react-soak'


def browser(*args):
    result = subprocess.run(['agent-browser', '--session', SESSION, *args], capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise RuntimeError(result.stdout + result.stderr)
    return result.stdout.strip()


def evaluate(script):
    value = json.loads(browser('eval', script))
    return json.loads(value) if isinstance(value, str) else value


report = {'status': 'running', 'observations': []}
try:
    browser('open', 'http://127.0.0.1:5174')
    browser('set', 'viewport', '1280', '720')
    browser('click', '#write-note')
    browser('fill', '#bpm', '200')
    browser('press', 'Tab')
    browser('click', '#start')
    started = time.monotonic()
    for index in range(11):
        if index:
            time.sleep(max(0, started + index * 60 - time.monotonic()))
        sample = evaluate("JSON.stringify({time:Number(document.querySelector('#practice').dataset.timeMs),running:!document.querySelector('#stop').disabled,events:document.querySelectorAll('.event').length,marks:document.querySelectorAll('#feedback-score *').length,height:document.documentElement.scrollHeight,viewport:innerHeight,heap:performance.memory?.usedJSHeapSize})")
        sample['elapsedSeconds'] = round(time.monotonic() - started, 2)
        assert sample['running'], sample
        assert sample['height'] == sample['viewport'], sample
        assert sample['marks'] < 150, sample
        if report['observations']:
            assert sample['time'] > report['observations'][-1]['time'], sample
            assert sample['events'] == report['observations'][0]['events'], sample
        report['observations'].append(sample)
        print(json.dumps(sample), flush=True)
    browser('press', 'j')
    browser('press', 'Escape')
    report['summary'] = browser('eval', "document.querySelector('#summary').innerText")
    report['errors'] = browser('errors')
    assert not report['errors'], report['errors']
    browser('screenshot', str(ROOT / 'react-soak-final.png'))
    report['status'] = 'passed'
except Exception as error:
    report['status'] = 'failed'
    report['error'] = str(error)
    raise
finally:
    (ROOT / 'react-soak-result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
    browser('close')

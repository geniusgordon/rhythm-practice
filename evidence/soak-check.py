"""Observe a real Chromium practice session for ten minutes, without a fake clock."""
import json
import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SESSION = 'rhythm-soak'

def browser(*args):
    result = subprocess.run(['agent-browser', '--session', SESSION, *args], capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise RuntimeError(result.stdout + result.stderr)
    return result.stdout.strip()

def observe():
    return json.loads(browser('eval', "JSON.stringify({time:Number(document.querySelector('#practice').dataset.timeMs),cycle:document.querySelector('#cycle').textContent,state:document.querySelector('#session-state').textContent,running:!document.querySelector('#stop').disabled,heap:performance.memory?.usedJSHeapSize,eventButtons:document.querySelectorAll('.event').length,pressed:document.querySelectorAll('kbd.down').length})"))

observations = []
report = {'status': 'running', 'observations': observations}
try:
    browser('open', 'http://127.0.0.1:5173')
    browser('fill', '#bpm', '200')
    browser('click', '#start')
    started = time.monotonic()
    for index in range(11):
        if index:
            time.sleep(max(0, started + index * 60 - time.monotonic()))
        sample = observe()
        # CLI JSON serializes returned strings; decode one more layer when needed.
        if isinstance(sample, str):
            sample = json.loads(sample)
        sample['elapsedSeconds'] = round(time.monotonic() - started, 2)
        assert sample['running'], sample
        assert sample['eventButtons'] == 56, sample
        if observations:
            assert sample['time'] > observations[-1]['time'], sample
        observations.append(sample)
        print(json.dumps(sample), flush=True)
    browser('press', 'f')
    browser('press', 'j')
    browser('press', 'Escape')
    report['summary'] = browser('eval', "document.querySelector('#summary').innerText")
    report['pageErrors'] = browser('errors')
    assert not report['pageErrors'], report['pageErrors']
    report['status'] = 'passed'
    report['limits'] = 'Visual/DOM progress only; no acoustic gap, physical hardware, Safari, or detailed audio heap proof.'
except Exception as error:
    report['status'] = 'failed observation'
    report['error'] = str(error)
    raise
finally:
    (ROOT / 'soak-result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
    try:
        browser('close')
    except Exception:
        pass

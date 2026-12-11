"""Observe the general editor for ten real minutes, without a fake clock."""
import json
import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SESSION = 'general-soak'


def browser(*args):
    result = subprocess.run(['agent-browser', '--session', SESSION, *args], capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise RuntimeError(result.stdout + result.stderr)
    return result.stdout.strip()


def evaluate(script):
    result = json.loads(browser('eval', script))
    return json.loads(result) if isinstance(result, str) else result


observations = []
report = {'status': 'running', 'observations': observations}
try:
    browser('open', 'http://127.0.0.1:5173')
    browser('set', 'viewport', '1280', '720')
    browser('select', '#meter-preset', '6/8')
    browser('click', '#apply-meter')
    browser('click', '#add-measure')
    browser('click', '#write-note')
    browser('select', '#hand', 'left')
    browser('click', '#cursor-start')
    browser('select', '#duration', '64')
    browser('select', '#dots', '2')
    browser('click', '#write-note')
    browser('fill', '#bpm', '200')
    browser('click', '#start')
    started = time.monotonic()
    for index in range(11):
        if index:
            time.sleep(max(0, started + index * 60 - time.monotonic()))
        sample = evaluate("JSON.stringify({time:Number(document.querySelector('#practice').dataset.timeMs),cycle:document.querySelector('#cycle').textContent,state:document.querySelector('#session-state').textContent,running:!document.querySelector('#stop').disabled,heap:performance.memory?.usedJSHeapSize,eventButtons:document.querySelectorAll('.event').length,feedbackNodes:document.querySelector('#feedback-score').querySelectorAll('*').length,height:document.documentElement.scrollHeight,viewport:innerHeight,meter:document.querySelector('#meter-label').textContent})")
        sample['elapsedSeconds'] = round(time.monotonic() - started, 2)
        assert sample['running'], sample
        assert sample['meter'] == '6/8 · 2 小節循環', sample
        assert sample['height'] == sample['viewport'], sample
        assert sample['feedbackNodes'] < 150, sample
        if observations:
            assert sample['time'] > observations[-1]['time'], sample
            assert sample['eventButtons'] == observations[0]['eventButtons'], sample
        observations.append(sample)
        print(json.dumps(sample), flush=True)
    browser('press', 'f')
    browser('press', 'j')
    browser('press', 'Escape')
    report['summary'] = browser('eval', "document.querySelector('#summary').innerText")
    report['pageErrors'] = browser('errors')
    assert not report['pageErrors'], report['pageErrors']
    browser('screenshot', str(ROOT / 'general-soak-final.png'))
    report['status'] = 'passed'
    report['limits'] = 'DOM progress and bounded visible marks only; no acoustic gap, physical hardware, or Safari proof.'
except Exception as error:
    report['status'] = 'failed observation'
    report['error'] = str(error)
    raise
finally:
    (ROOT / 'general-soak-result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2))
    try:
        browser('close')
    except Exception:
        pass

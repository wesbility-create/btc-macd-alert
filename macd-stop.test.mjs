import test from 'node:test';
import assert from 'node:assert/strict';
import {detectSignal,detectSignalAt,enrich,formatMessage} from './monitor.mjs';

for(const [direction,side] of [[1,'LONG'],[-1,'SHORT']]){
  test(`${side} requires a body across the final EMA25`,()=>{
    const bars=Array.from({length:52},(_,i)=>({
      time:i*300000,closeTime:(i+1)*300000-1,open:100,close:100,low:99,high:101
    }));
    const last=bars.at(-1);
    Object.assign(last,{open:100-direction,close:100+direction*13,low:85,high:115});
    const signal=detectSignal(bars);
    assert.equal(signal.side,side);
    assert.ok(Math.abs(signal.ema25-(100+direction))<1e-10);
    assert.match(formatMessage(signal),/EMA25/);
    assert.equal(signal.stop,undefined);
    bars[48][direction===1?'low':'high']=100-direction*2;
    assert.equal(detectSignal(bars).stop,100-direction*2);
    const c=enrich(bars);
    const bar=c.at(-1);
    bar.open=bar.ema25+direction;
    assert.equal(detectSignalAt(c,51),null); // Wick crosses but body stays on one side.
    bar.open=bar.ema25;
    assert.equal(detectSignalAt(c,51),null);
    bar.open=bar.ema25-direction;
    bar.close=bar.ema25;
    assert.equal(detectSignalAt(c,51),null);
  });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleReview } from '../src/services/scheduler.js';
const now=new Date('2026-01-01T00:00:00.000Z');
test('Again resets repetitions and schedules relearning',()=>{const result=scheduleReview({easeFactor:2.5,interval:8,repetitionCount:4,state:'review',lapseCount:0},'again',now);assert.equal(result.repetitionCount,0);assert.equal(result.state,'relearning');assert.equal(result.lapseCount,1);assert.ok(result.dueDate>now);});
test('Good graduates a new card to a one-day interval',()=>{const result=scheduleReview({easeFactor:2.5,interval:0,repetitionCount:0,state:'new'},'good',now);assert.equal(result.interval,1);assert.equal(result.repetitionCount,1);});
test('Easy grows interval faster and increases ease',()=>{const base={easeFactor:2.5,interval:4,repetitionCount:2,state:'review'};const good=scheduleReview(base,'good',now);const easy=scheduleReview(base,'easy',now);assert.ok(easy.interval>good.interval);assert.ok(easy.easeFactor>good.easeFactor);});
test('Invalid rating is rejected',()=>{assert.throws(()=>scheduleReview({},'excellent',now),/Invalid review rating/);});

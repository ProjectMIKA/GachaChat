import test from 'node:test';
import assert from 'node:assert/strict';
import {
    buildGeofenceJudgePrompt,
    buildMeowTailContext,
    computeMeowDiagnostic,
    extractCurrentLocationTag,
    parseMeowScheduleXml,
    resolveScheduleActivity,
} from '../src/core/engines/meowEngine.js';

const SAMPLE_XML = `
<meow>
  <occupation>Graveyard shift attendant at a 24-hour arcade bar.</occupation>
  <schedule day="weekday" period="early_morning">Sleeping in apartment</schedule>
  <schedule day="weekday" period="morning">Morning coffee and errands</schedule>
  <schedule day="weekday" period="afternoon">Resting before shift</schedule>
  <schedule day="weekday" period="evening">Prepping prize counter</schedule>
  <schedule day="weekday" period="night">Graveyard shift at the arcade bar</schedule>
  <schedule day="weekday" period="late_night">Wiping down cabinets at the arcade bar</schedule>
  <place day="weekday" period="night">Arcade Bar</place>
  <outfit category="work">black polo shirt, arcade logo, black shorts</outfit>
  <outfit category="casual">graphic tee, jeans</outfit>
  <outfit category="sleep">oversized hoodie</outfit>
</meow>`;

test('parseMeowScheduleXml parses 6-block schedule and outfit categories', () => {
    const routine = parseMeowScheduleXml(SAMPLE_XML);
    assert.ok(routine);
    assert.equal(routine.places.weekday.night, 'Arcade Bar');
    assert.equal(routine.outfits.work, 'black polo shirt, arcade logo, black shorts');
});

test('SCHEDULE IS KING: night shift at 23:00 classifies as work, never sleep', () => {
    const routine = parseMeowScheduleXml(SAMPLE_XML);
    const nightDate = new Date('2026-12-28T23:30:00');
    assert.equal(resolveScheduleActivity(routine, nightDate), 'work');
});

test('dialogue-scraped "grass" NEVER triggers M.E.O.W. deviation', () => {
    const routine = parseMeowScheduleXml(SAMPLE_XML);
    const char = {
        name: 'Raevi',
        meowRoutine: routine,
        liveLocation: { place: 'grass', source: 'dialogue', timestamp: Date.now() },
    };
    const diag = computeMeowDiagnostic(char, new Date('2026-12-28T23:30:00'));
    assert.equal(diag.deviationDetected, false);
    assert.equal(diag.onSchedule, true);
    assert.equal(diag.livePingText, '[ Tracking offline. Subject is adhering to schedule. ]');
    assert.equal(diag.undergarmentsText, '[ REDACTED - Ask them! ]');
});

test('explicit XML/pinned live location DOES trigger deviation diagnostic', () => {
    const routine = parseMeowScheduleXml(SAMPLE_XML);
    const ext = extractCurrentLocationTag('Meet me outside! <current_location>Rainy Rooftop</current_location>');
    assert.equal(ext.location, 'Rainy Rooftop');
    assert.ok(!ext.cleanText.includes('<current_location>'));
    const char = {
        name: 'Raevi',
        meowRoutine: routine,
        liveLocation: { place: ext.location, source: 'xml', timestamp: Date.now() },
    };
    const diag = computeMeowDiagnostic(char, new Date('2026-12-28T23:30:00'));
    assert.equal(diag.deviationDetected, true);
    assert.equal(diag.livePingText, 'Rainy Rooftop');

    const geoPrompt = buildGeofenceJudgePrompt({
        characterName: 'Mika',
        scheduledPlace: 'Home Desk',
        currentLocation: 'Home Desk',
        recentMessages: [{ role: 'user', content: 'Let us pitch the tent at the campsite!' }],
    });
    assert.ok(geoPrompt.includes('campsite'));
});

test('buildMeowTailContext enforces context-trumps-MEOW priority law', () => {
    const routine = parseMeowScheduleXml(SAMPLE_XML);
    const tail = buildMeowTailContext({ name: 'Raevi', meowRoutine: routine }, new Date('2026-12-28T23:30:00'));
    assert.match(tail, /PRIORITY LAW:/);
    assert.match(tail, /Scheduled Routine Baseline/);
    assert.match(tail, /Tracked Location: Unconfirmed/);
    assert.ok(!tail.includes('Adhering to schedule.'));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFinalAndInterim,
  getSpeechRecognitionConstructor,
  mergeDictatedTranscript,
  SAMPLE_PERSIAN_VOICE_PHRASES,
} from './voiceDictationLogic';

test('mergeDictatedTranscript cleanly appends Persian speech chunks without duplicate spacing', () => {
  assert.equal(mergeDictatedTranscript('', 'سلام  دوستان '), 'سلام دوستان');
  assert.equal(mergeDictatedTranscript('سلام', '   امروز هوا عالیه'), 'سلام امروز هوا عالیه');
  assert.equal(mergeDictatedTranscript('متن قبلی', '   '), 'متن قبلی');
  assert.ok(SAMPLE_PERSIAN_VOICE_PHRASES.length >= 3);
});

test('extractFinalAndInterim separates final and interim recognition chunks', () => {
  const extracted = extractFinalAndInterim({
    resultIndex: 0,
    results: [
      Object.assign([{ transcript: 'سلام' }], { isFinal: true }),
      Object.assign([{ transcript: 'چطوری' }], { isFinal: false }),
    ],
  });
  assert.equal(extracted.finalText, 'سلام');
  assert.equal(extracted.interimText, 'چطوری');
});

test('getSpeechRecognitionConstructor detects standard and webkit prefixes safely', () => {
  class FakeSpeech {}
  assert.equal(getSpeechRecognitionConstructor({}), null);
  assert.equal(getSpeechRecognitionConstructor(undefined), null);
  assert.equal(getSpeechRecognitionConstructor({ SpeechRecognition: FakeSpeech }), FakeSpeech);
  assert.equal(getSpeechRecognitionConstructor({ webkitSpeechRecognition: FakeSpeech }), FakeSpeech);
});

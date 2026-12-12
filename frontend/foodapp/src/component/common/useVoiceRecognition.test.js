import React from 'react';
import { render, act, waitFor } from '@testing-library/react';
import useVoiceRecognition from './useVoiceRecognition';

jest.mock('react-hot-toast', () => {
  const toast = jest.fn();
  toast.error = jest.fn();
  return { __esModule: true, default: toast };
});

// Minimal stand-in for the browser's SpeechRecognition
class FakeRecognition {
  constructor() { FakeRecognition.instance = this; }
  start() { this.onstart && this.onstart(); }
  stop() { this.onend && this.onend(); }
  abort() {}
  say(...phrases) {
    this.onresult({ results: phrases.map(p => [{ transcript: p }]) });
  }
}

function Harness({ callbacks, apiRef }) {
  const voice = useVoiceRecognition(callbacks);
  apiRef.current = voice;
  return null;
}

function setup(extraCallbacks = {}) {
  const callbacks = { onStart: jest.fn(), onInterim: jest.fn(), onFinal: jest.fn(), onEnd: jest.fn(), onError: jest.fn(), ...extraCallbacks };
  const apiRef = { current: null };
  render(<Harness callbacks={callbacks} apiRef={apiRef} />);
  return { callbacks, apiRef };
}

beforeEach(() => {
  window.SpeechRecognition = FakeRecognition;
  // no getUserMedia in jsdom: the hook must still work without it
});

afterEach(() => {
  delete window.SpeechRecognition;
  jest.clearAllMocks();
});

test('delivers exactly what was said, once, when the user stops', async () => {
  const { callbacks, apiRef } = setup();
  await act(async () => { await apiRef.current.start(); });
  expect(callbacks.onStart).toHaveBeenCalledTimes(1);

  act(() => FakeRecognition.instance.say('one margherita'));
  act(() => FakeRecognition.instance.say('one margherita pizza'));
  expect(callbacks.onInterim).toHaveBeenLastCalledWith('one margherita pizza');

  act(() => apiRef.current.stop());
  expect(callbacks.onFinal).toHaveBeenCalledTimes(1);
  expect(callbacks.onFinal).toHaveBeenCalledWith('one margherita pizza');
  expect(callbacks.onEnd).toHaveBeenCalledTimes(1);

  // A late duplicate end event must not submit a second order
  act(() => FakeRecognition.instance.onend());
  expect(callbacks.onFinal).toHaveBeenCalledTimes(1);
});

test('submits nothing when the microphone heard nothing (no made-up order)', async () => {
  const { callbacks, apiRef } = setup();
  await act(async () => { await apiRef.current.start(); });

  act(() => apiRef.current.stop());
  expect(callbacks.onFinal).not.toHaveBeenCalled();
  expect(callbacks.onEnd).toHaveBeenCalledTimes(1);
});

test('submits nothing after a recognition error such as no-speech or network', async () => {
  const { callbacks, apiRef } = setup();
  await act(async () => { await apiRef.current.start(); });

  act(() => FakeRecognition.instance.say('half a sen'));
  act(() => FakeRecognition.instance.onerror({ error: 'network' }));
  act(() => FakeRecognition.instance.onend());
  expect(callbacks.onFinal).not.toHaveBeenCalled();
});

test('a second start while already listening is ignored', async () => {
  const { apiRef } = setup();
  await act(async () => { await apiRef.current.start(); });
  const first = FakeRecognition.instance;
  await act(async () => { await apiRef.current.start(); });
  expect(FakeRecognition.instance).toBe(first);
});

test('releases the permission-check microphone stream immediately', async () => {
  const stopTrack = jest.fn();
  const getUserMedia = jest.fn().mockResolvedValue({ getTracks: () => [{ stop: stopTrack }] });
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });

  const { apiRef } = setup();
  await act(async () => { await apiRef.current.start(); });
  await waitFor(() => expect(stopTrack).toHaveBeenCalled());

  delete navigator.mediaDevices;
});

test('reports unsupported browsers without crashing', async () => {
  delete window.SpeechRecognition;
  delete window.webkitSpeechRecognition;
  const { callbacks, apiRef } = setup();
  let started;
  await act(async () => { started = await apiRef.current.start(); });
  expect(started).toBe(false);
  expect(callbacks.onError).toHaveBeenCalledWith('not-supported');
});

test('joins multi-segment speech results with spaces and notifies onError', async () => {
  const { callbacks, apiRef } = setup();
  await act(async () => { await apiRef.current.start(); });

  act(() => FakeRecognition.instance.say('one', 'margherita', 'pizza'));
  expect(callbacks.onInterim).toHaveBeenLastCalledWith('one margherita pizza');

  act(() => FakeRecognition.instance.onerror({ error: 'network' }));
  expect(callbacks.onError).toHaveBeenCalledWith('network');
});

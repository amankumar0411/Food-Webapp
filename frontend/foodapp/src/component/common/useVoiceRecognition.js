import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

const getRecognitionCtor = () => window.SpeechRecognition || window.webkitSpeechRecognition;

export const isVoiceSupported = () => !!getRecognitionCtor();

const MAX_LISTEN_MS = 20000; // safety net: never leave the mic open forever

/**
 * Single-utterance speech recognition shared by the mobile and desktop quick-order screens.
 *
 * Guarantees (these were the bugs in the old per-screen copies):
 *  - onFinal is called AT MOST ONCE per listening session, and only with words the user really said.
 *    Nothing is ever substituted when the mic heard nothing.
 *  - Stopping manually lets the recognizer deliver its last words before onFinal fires, so the end of
 *    a sentence is not cut off.
 *  - The permission-check microphone stream is released right away; keeping it open makes recognition
 *    fail silently on many phones.
 *  - Callbacks always see the latest component state (no stale closures).
 *
 * Callbacks: onStart(), onInterim(text), onFinal(text), onEnd()
 */
export default function useVoiceRecognition(callbacks) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const startingRef = useRef(false);
  const textRef = useRef('');
  const deliveredRef = useRef(false);
  const failedRef = useRef(false);
  const timeoutRef = useRef(null);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const start = useCallback(async () => {
    const Recognition = getRecognitionCtor();
    if (!Recognition) {
      toast('Voice input is not supported in this browser. Type your craving below instead.', { id: 'voice-unsupported' });
      callbacksRef.current?.onError?.('not-supported');
      return false;
    }
    if (recognitionRef.current || startingRef.current) return false; // already running / starting
    startingRef.current = true;

    try {
      // Ask for the microphone so the permission prompt appears reliably, then release it immediately.
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach(track => track.stop());
        } catch (err) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError' || err.name === 'SecurityError') {
            toast.error('Microphone is blocked. Allow microphone access or type your craving below.', { id: 'voice-denied' });
            callbacksRef.current?.onError?.('not-allowed');
            return false;
          }
          if (err.name === 'NotFoundError') {
            toast.error('No microphone found on this device. Type your craving below.', { id: 'voice-nomic' });
            callbacksRef.current?.onError?.('no-mic');
            return false;
          }
          // other errors: still try recognition below
        }
      }

      const recognition = new Recognition();
      recognition.continuous = false;       // one sentence per tap; ends itself after you stop talking
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = navigator.language && navigator.language.toLowerCase().startsWith('en') ? navigator.language : 'en-IN';

      textRef.current = '';
      deliveredRef.current = false;
      failedRef.current = false;

      recognition.onstart = () => {
        setIsListening(true);
        callbacksRef.current?.onStart?.();
      };

      recognition.onresult = (event) => {
        const parts = [];
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i]?.[0]?.transcript?.trim();
          if (piece) parts.push(piece);
        }
        const text = parts.join(' ').trim();
        if (text) {
          textRef.current = text; // updated synchronously, so onend always sees the latest words
          callbacksRef.current?.onInterim?.(text);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'aborted') return;
        failedRef.current = true;
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          toast.error('Microphone is blocked. Allow microphone access or type your craving below.', { id: 'voice-denied' });
        } else if (event.error === 'no-speech') {
          toast("I didn't hear anything. Tap the mic and speak louder, or type your craving below.", { id: 'voice-nospeech' });
        } else if (event.error === 'audio-capture') {
          toast.error('Could not use the microphone. Type your craving below instead.', { id: 'voice-capture' });
        } else if (event.error === 'network') {
          toast.error('Browser speech service was blocked or offline (common in Brave). Type your craving below instead.', { id: 'voice-network', duration: 5000 });
        } else {
          toast.error('Voice input failed. Type your craving below instead.', { id: 'voice-error' });
        }
        callbacksRef.current?.onError?.(event.error);
      };

      recognition.onend = () => {
        clearTimeout(timeoutRef.current);
        recognitionRef.current = null;
        setIsListening(false);

        const text = textRef.current.trim();
        if (!deliveredRef.current && !failedRef.current) {
          if (text.length > 2) {
            deliveredRef.current = true;
            callbacksRef.current?.onFinal?.(text);
          } else {
            toast("Didn't catch that. Tap the mic and try again, or type your craving.", { id: 'voice-nospeech' });
          }
        }
        callbacksRef.current?.onEnd?.();
      };

      recognitionRef.current = recognition;
      timeoutRef.current = setTimeout(() => {
        try { recognition.stop(); } catch (e) { /* already stopped */ }
      }, MAX_LISTEN_MS);
      recognition.start();
      return true;
    } catch (e) {
      recognitionRef.current = null;
      toast.error('Could not start the microphone. Please type your craving.', { id: 'voice-error' });
      return false;
    } finally {
      startingRef.current = false;
    }
  }, []);

  /** Finish listening; whatever was heard is delivered through onFinal (via onend). */
  const stop = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) { /* already stopped */ }
    }
  }, []);

  // Release the mic if the screen is closed mid-sentence, and never deliver a result after unmount
  useEffect(() => () => {
    clearTimeout(timeoutRef.current);
    deliveredRef.current = true;
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (e) { /* already stopped */ }
    }
  }, []);

  return { isListening, start, stop };
}

// Connects the interview script (interview.js) to real voice and the screen.
// Implements the `io` object: ask() uses the voice loop from step 3 and, when
// that ends in "paused" or "keyboard", waits for the user to tap or type.
import { useCallback, useEffect, useRef, useState } from 'react';
import { t, parseYesNo } from '@arzi/shared';
import { runInterview } from './interview.js';
import { ask as voiceAsk } from '../voice/ask.js';
import { getSpeechProvider, warmUpMic, coolDownMic } from '../voice/speechProvider.js';
import { speak, stopSpeaking } from '../voice/tts.js';

const INITIAL = {
  running: false,
  current: null, // 'describe' | field id | 'story' | 'summary' | 'done' | 'consult'
  kind: 'deposit', // which notice: 'deposit' | 'loan'
  phase: 'idle', // 'speaking' | 'listening' | 'thinking' | 'paused' | 'keyboard' | 'idle'
  text: '', // what Arzi is saying
  interim: '',
  voiceless: false,
  problem: '',
  fields: {},
  pending: null, // { fieldId, value } being confirmed
  emergency: false,
  outcome: null, // result of runInterview
  messageKey: null,
  kbError: null,
};

export function useInterview({ lang, setLang }) {
  const [view, setView] = useState(INITIAL);
  const langRef = useRef(lang);
  const abortRef = useRef(null);
  const waiterRef = useRef(null); // resolves when the user taps "continue" / types / taps mic
  const finishRef = useRef(null); // AbortController: "I'm done talking" for the current listen

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const patch = useCallback((p) => setView((v) => ({ ...v, ...p })), []);

  const waitForUser = () =>
    new Promise((resolve) => {
      waiterRef.current = resolve;
    });

  // Called by the screen: "Tap to continue", mic tap, or a typed answer.
  const respond = useCallback((input) => {
    const resolve = waiterRef.current;
    waiterRef.current = null;
    resolve?.(input);
  }, []);

  // Mic tap while Arzi is talking: stop talking and listen right away.
  const interrupt = useCallback(() => stopSpeaking(), []);
  // Mic tap while listening: the answer is complete, use what was heard.
  const finishListening = useCallback(() => finishRef.current?.abort(), []);
  // Yes / No / Change button tap (only while a question with buttons is open).
  const tapRef = useRef(null);
  const tapAnswer = useCallback((say) => tapRef.current?.(say), []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    stopSpeaking();
    coolDownMic();
    respond({ aborted: true });
  }, [respond]);

  useEffect(() => stop, [stop]);

  // runner: which flow to run (the full interview, or runCorrection for fixes).
  // provider: speech provider for this run (the sample case passes a scripted one).
  // speakWith: replaces the voice for this run (the sample case shows text briefly
  // instead of speaking, so a question takes ~3 s, not ~10 s).
  const start = useCallback(async (runner = runInterview, { provider: fixedProvider, speakWith } = {}) => {
    stop();
    if (!fixedProvider) warmUpMic(); // ask for the mic now (we are inside the tap)
    // Every listen gets its own "done" switch (the mic tap while listening).
    const track = (p) => ({
      name: p.name,
      isSupported: () => p.isSupported(),
      listen: (o) => {
        const fc = new AbortController();
        finishRef.current = fc;
        return p.listen({ ...o, finishSignal: fc.signal });
      },
    });
    const providerFor = () => track(fixedProvider ?? getSpeechProvider());
    const ac = new AbortController();
    abortRef.current = ac;
    const { signal } = ac;
    setView({ ...INITIAL, running: true });

    const speakTracked = async (text, l) => {
      if (signal.aborted) return;
      const { spoken } = await (speakWith ?? speak)(text, l);
      if (!signal.aborted) patch({ voiceless: !spoken });
    };

    const io = {
      scripted: Boolean(fixedProvider), // the sample case: answers come from a script, no pickers
      getLang: () => langRef.current,
      setLang: (code) => {
        langRef.current = code;
        setLang(code);
      },
      update: (p) => !signal.aborted && patch(p),
      say: async (text) => {
        if (signal.aborted) return;
        patch({ text, phase: 'speaking', interim: '' });
        await speakTracked(text, langRef.current);
        // (The sample case's quick "speak" just pauses long enough to read.)
        if (!signal.aborted) patch({ phase: 'idle' });
      },
      // Typing, not speaking: "type it again" instead of "say it again".
      isTyping: () => !providerFor().isSupported(),
      // long: the problem story; listen until a ~3 s pause or the "done" tap, up to 2 minutes.
      // input: 'amount' | 'date' | 'pending' | 'promise' → number keypad or date picker (Beta languages).
      // preface: said once, right before the prompt (the summary of all details); never repeated.
      ask: async ({ prompt, preface = '', parse, keyboard, long = false, buttons = null, input = null }) => {
        // Tap answers (Yes / No / Change): ONE tap stops Arzi's voice or the listening and
        // is the answer at once. We do not wait for the voice engine to report that it
        // stopped (some phones take seconds, or never do).
        const askCtl = new AbortController();
        const onOuterAbort = () => askCtl.abort();
        signal.addEventListener('abort', onOuterAbort, { once: true });
        const tap = new Promise((resolve) => {
          tapRef.current = (say) => {
            tapRef.current = null; // a double tap must not answer the next question
            resolve({ tapped: say });
            stopSpeaking();
            askCtl.abort();
            respond({ aborted: true }); // also ends a paused / keyboard wait
          };
        });
        patch({ buttons, input });
        try {
          const r = await Promise.race([tap, askInner(askCtl.signal)]);
          if (r.tapped === undefined) return r;
          if (signal.aborted) return { status: 'aborted' };
          patch({ phase: 'idle', interim: '' });
          return { status: 'answer', text: r.tapped, value: await parse(r.tapped), via: 'tap' };
        } finally {
          tapRef.current = null;
          signal.removeEventListener('abort', onOuterAbort);
          if (!signal.aborted) patch({ buttons: null, input: null });
        }

        async function askInner(signal) {
        let useKeyboard = keyboard || !providerFor().isSupported();
        // Private mode with no private speech for this language: typing, said plainly.
        let reason = input ? (input === 'amount' ? 'kbAmount' : 'kbDate') : keyboard ? null : providerFor().name === 'keyboard' ? 'privateTypingHelp' : 'unsupportedBrowser';
        let promptSpoken = false;
        const once = () => {
          const p = preface;
          preface = '';
          return p;
        };

        for (;;) {
          if (signal.aborted) return { status: 'aborted' };

          if (!useKeyboard) {
            const r = await voiceAsk({
              prompt,
              preface: once(),
              lang: langRef.current,
              parse,
              provider: providerFor(),
              speak: speakTracked,
              signal,
              listenOptions: long
                ? { long: true, endPauseMs: 3000 }
                : // One-word answers ("yes", "no", "nahi", "ho"…) count at once, on every question.
                  { acceptEarly: (heard) => heard.split(/\s+/).length <= 2 && parseYesNo(heard) !== null },
              oneTry: Boolean(buttons?.some((b) => b.key === 'yes')), // a yes/no question: one voice try, then the buttons
              onState: (s) => !signal.aborted && patch(s),
            });
            if (signal.aborted) return { status: 'aborted' }; // answered by a tap meanwhile
            if (r.status === 'answer') {
              patch({ phase: 'idle', interim: '' });
              return { ...r, via: 'voice' };
            }
            if (r.status === 'aborted') return r;
            if (r.status === 'paused') {
              patch({ phase: 'paused', messageKey: 'pausedPrompt' });
              const input = await waitForUser();
              if (input.aborted) return { status: 'aborted' };
              continue; // ask the question again from the start
            }
            useKeyboard = true;
            reason = r.reason;
            promptSpoken = true;
          }

          // Keyboard: show the question and a text box; the mic stays available.
          if (!promptSpoken) {
            const said = [once(), prompt].filter(Boolean).join(' ');
            patch({ text: said, phase: 'speaking' });
            await speakTracked(said, langRef.current);
            if (signal.aborted) return { status: 'aborted' }; // tapped while Arzi was speaking
            promptSpoken = true;
          }
          patch({ phase: 'keyboard', messageKey: reason, kbError: null, text: prompt });
          for (;;) {
            const input = await waitForUser();
            if (input.aborted) return { status: 'aborted' };
            if (input.voice) {
              useKeyboard = false;
              break;
            }
            const value = await parse(input.typed);
            if (value !== null && value !== undefined) {
              patch({ phase: 'idle', kbError: null });
              return { status: 'answer', text: input.typed, value, via: 'keyboard' };
            }
            patch({ kbError: t(langRef.current, 'notUnderstoodTyped') });
          }
        }
        }
      },
    };

    const outcome = await runner(io);
    coolDownMic();
    if (!signal.aborted) patch({ running: false, outcome, phase: 'idle' });
    return outcome;
  }, [patch, setLang, stop]);

  const reset = useCallback(() => {
    stop();
    setView(INITIAL);
  }, [stop]);

  return { view, start, respond, reset, interrupt, finishListening, tapAnswer };
}

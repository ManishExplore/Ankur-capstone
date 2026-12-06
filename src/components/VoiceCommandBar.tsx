import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, MicOff, Send, Sparkles, X } from "lucide-react";
import {
  createWhisperRecorder,
  isWhisperReady,
  isWhisperRecordingSupported,
  type ParsedVoiceCommand,
  parseVoiceCommandLocal,
  preloadWhisperModel,
} from "../services/voiceClient";

interface VoiceCommandBarProps {
  onExecuteCommand: (cmd: ParsedVoiceCommand) => void;
}

const SAMPLE_COMMANDS = [
  "Show Meera's story in Hindi",
  "Log for Aarav in Play Lab: checked bridge joints twice before testing",
  "Ask Ankur which strengths show up more in Play Lab than class",
  "Open Class 6B matrix",
];

export function VoiceCommandBar({ onExecuteCommand }: VoiceCommandBarProps) {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [manualText, setManualText] = useState("");
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<{
    stop: () => Promise<{ transcript: string }>;
    cancel: () => void;
  } | null>(null);

  const micAvailable = isWhisperRecordingSupported();

  useEffect(() => {
    if (!open || !micAvailable) return;
    const unsub = preloadWhisperModel((msg) => {
      setStatusText(msg);
    });
    return unsub;
  }, [open, micAvailable]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, []);

  const runTextCommand = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setErrorMsg(null);
    const cmd = parseVoiceCommandLocal(clean);
    setLastTranscript(clean);
    setFeedback(cmd.summary);
    setManualText("");
    onExecuteCommand(cmd);
  };

  const handleToggleMic = async () => {
    if (listening && recorderRef.current) {
      const activeRecorder = recorderRef.current;
      recorderRef.current = null;
      setListening(false);
      setProcessing(true);
      try {
        const { transcript } = await activeRecorder.stop();
        if (!transcript) {
          setErrorMsg("No clear speech detected. Please speak closer to the mic and try again.");
        } else {
          runTextCommand(transcript);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Could not transcribe audio.");
      } finally {
        setProcessing(false);
        setStatusText(isWhisperReady() ? "Whisper ready" : null);
      }
      return;
    }

    setErrorMsg(null);
    setFeedback(null);
    try {
      const rec = await createWhisperRecorder({
        onStatus: (msg) => setStatusText(msg),
      });
      recorderRef.current = rec;
      setListening(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not start microphone.");
    }
  };

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open voice commands"
        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          listening
            ? "bg-[#DC2626] text-white"
            : processing
            ? "bg-[#2563EB] text-white"
            : open
            ? "bg-[#EFF6FF] text-[#1E40AF]"
            : "bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]"
        }`}
      >
        {processing ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Mic className="w-3.5 h-3.5" />
        )}
        <span className="hidden sm:inline">
          {listening ? "Listening…" : processing ? "Whisper…" : "Voice"}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[340px] sm:w-[400px] bg-white border border-[#0F172A]/12 rounded-2xl shadow-xl p-5 space-y-4 z-50">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#0F172A]">Voice Commands</div>
              <div className="text-[11px] text-[#64748B] mt-0.5">
                {micAvailable
                  ? statusText || "Free in-browser Whisper · No API key or tokens"
                  : "Type or click a quick command below"}
              </div>
            </div>
            <button
              type="button"
              aria-label="Close voice commands"
              onClick={() => {
                if (recorderRef.current) {
                  recorderRef.current.cancel();
                  recorderRef.current = null;
                  setListening(false);
                }
                setOpen(false);
              }}
              className="p-1 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {micAvailable && (
            <button
              type="button"
              disabled={processing}
              onClick={handleToggleMic}
              className={`w-full py-3 px-4 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70 ${
                listening
                  ? "bg-[#DC2626] text-white hover:bg-[#B91C1C]"
                  : "bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
              }`}
            >
              {processing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{statusText || "Transcribing with Whisper…"}</span>
                </>
              ) : listening ? (
                <>
                  <MicOff className="w-4 h-4" />
                  <span>Listening… tap to transcribe</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  <span>Tap to speak (Whisper)</span>
                </>
              )}
            </button>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runTextCommand(manualText);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder="Type a command (e.g. Show Meera's story in Hindi)"
              className="flex-1 h-9 px-3 text-xs bg-[#F8FAFC] border border-[#0F172A]/12 rounded-lg focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              disabled={!manualText.trim()}
              aria-label="Run command"
              className="px-3 h-9 bg-[#0F172A] text-white rounded-lg disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          {(lastTranscript || feedback) && (
            <div className="p-3 rounded-xl bg-[#EFF6FF] border border-[#2563EB]/20 space-y-1 text-xs">
              {lastTranscript && (
                <div className="text-[#475569]">
                  <span className="font-semibold text-[#0F172A]">Heard:</span> “{lastTranscript}”
                </div>
              )}
              {feedback && (
                <div className="font-medium text-[#1E40AF] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{feedback}</span>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-[#FEF2F2] text-xs text-[#991B1B]">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5 pt-1 border-t border-[#0F172A]/8">
            <div className="text-[11px] font-medium text-[#64748B]">Try saying or clicking:</div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_COMMANDS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => runTextCommand(cmd)}
                  className="text-left text-[11px] text-[#334155] bg-[#F1F5F9] hover:bg-[#E2E8F0] px-2.5 py-1 rounded-lg cursor-pointer"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

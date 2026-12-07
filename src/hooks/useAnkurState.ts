import { useCallback, useEffect, useRef, useState } from "react";
import { createInitialState } from "../data/seedData";
import { clearGuidedClips } from "../services/guidedClipStore";
import type {
  AnkurAppState,
  AuditEntry,
  ChoiceCheckRun,
  GeneratedStory,
  MissionId,
  Observation,
  PlayPick,
  PlaySessionRecord,
  SchoolSettings,
  UserRole,
  VoiceCheckRecord,
} from "../types";
import { EVIDENCE_RULES } from "../utils/ruleEngine";

const STORAGE_KEY = "ankur-workspace-v2";
const CHANNEL_NAME = "ankur-live-sync";

function hydrateState(parsed: Partial<AnkurAppState> | null | undefined): AnkurAppState {
  const base = createInitialState();
  if (!parsed || !Array.isArray(parsed.observations) || !parsed.school) {
    return base;
  }
  return {
    ...base,
    ...parsed,
    playSessions: Array.isArray(parsed.playSessions) ? parsed.playSessions : base.playSessions,
    choiceCheckRuns: Array.isArray(parsed.choiceCheckRuns) ? parsed.choiceCheckRuns : base.choiceCheckRuns,
    voiceChecks: Array.isArray(parsed.voiceChecks) ? parsed.voiceChecks : base.voiceChecks,
    translationReviewed: parsed.translationReviewed ?? base.translationReviewed,
    audit: Array.isArray(parsed.audit) ? parsed.audit : base.audit,
    picks: Array.isArray(parsed.picks) ? parsed.picks : base.picks,
    school: { ...base.school, ...parsed.school },
    session: { ...base.session, ...(parsed.session ?? {}) },
  };
}

function loadInitial(): AnkurAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return hydrateState(JSON.parse(raw) as Partial<AnkurAppState>);
    }
  } catch {
    // Ignore storage parse failure
  }
  return createInitialState();
}

export function useAnkurState() {
  const [state, setState] = useState<AnkurAppState>(loadInitial);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const syncVersionRef = useRef<number>(0);

  const persistAndBroadcast = useCallback((next: AnkurAppState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    try {
      channelRef.current?.postMessage({ type: "STATE_UPDATE", payload: next });
    } catch {
      // Ignore channel failure
    }
    fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: next, baseVersion: syncVersionRef.current }),
    })
      .then((r) => {
        const ct = r.headers.get("content-type") || "";
        return r.ok && ct.includes("application/json") ? r.json() : null;
      })
      .then((d) => {
        if (d && typeof d.version === "number") {
          syncVersionRef.current = d.version;
        }
      })
      .catch(() => {
        // Offline / local mode fallback
      });
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel !== "undefined") {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current = ch;
      ch.onmessage = (ev) => {
        if (ev.data?.type === "STATE_UPDATE" && ev.data.payload) {
          const hydrated = hydrateState(ev.data.payload as Partial<AnkurAppState>);
          setState(hydrated);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(hydrated));
          } catch {
            // Ignore
          }
        }
      };
    }

    // Gentle background poll for cross-browser / tablet sync
    const interval = window.setInterval(() => {
      fetch("/api/sync")
        .then((r) => {
          const ct = r.headers.get("content-type") || "";
          return r.ok && ct.includes("application/json") ? r.json() : null;
        })
        .then((d) => {
          if (d && d.payload && typeof d.version === "number" && d.version > syncVersionRef.current) {
            syncVersionRef.current = d.version;
            const hydrated = hydrateState(d.payload as Partial<AnkurAppState>);
            setState(hydrated);
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(hydrated));
            } catch {
              // Ignore
            }
          }
        })
        .catch(() => {
          // Ignore network errors
        });
    }, 3500);

    return () => {
      window.clearInterval(interval);
      channelRef.current?.close();
    };
  }, []);

  const updateState = useCallback(
    (updater: (prev: AnkurAppState) => AnkurAppState) => {
      setState((prev) => {
        const next = updater(prev);
        persistAndBroadcast(next);
        return next;
      });
    },
    [persistAndBroadcast],
  );

  const addObservation = useCallback(
    (obs: Omit<Observation, "id" | "seq">, actorRole: UserRole = "teacher") => {
      const id = `o${Date.now().toString(36)}`;
      const derivedObserver =
        obs.observerType ??
        (obs.by === "playlab" ? "tablet" : obs.by === "parent" ? "parent" : "teacher");
      const entry: Observation = {
        ...obs,
        id,
        seq: Date.now(),
        rulesVersion: obs.rulesVersion ?? EVIDENCE_RULES.version,
        observerType: derivedObserver,
        isTeam: obs.isTeam ?? false,
        isFamiliar: obs.isFamiliar ?? false,
      };
      const auditItem: AuditEntry = {
        id: `aud-${Date.now().toString(36)}`,
        ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        actorRole,
        action: obs.ctx === "home" ? "Home moment added" : "Observation logged",
        detail: `${obs.ctx} · ${obs.c.join(", ")}`,
      };
      updateState((prev) => ({
        ...prev,
        observations: [entry, ...prev.observations],
        audit: [auditItem, ...prev.audit].slice(0, 60),
      }));
      return entry;
    },
    [updateState],
  );

  const addPlayPick = useCallback(
    (pick: Omit<PlayPick, "id" | "seq">, linkedObs?: Omit<Observation, "id" | "seq">) => {
      const now = Date.now();
      const newPick: PlayPick = {
        ...pick,
        id: `p${now.toString(36)}`,
        seq: now,
        rulesVersion: pick.rulesVersion ?? EVIDENCE_RULES.version,
      };
      const newObs: Observation | null = linkedObs
        ? {
            ...linkedObs,
            id: `o${(now + 1).toString(36)}`,
            seq: now + 1,
            rulesVersion: linkedObs.rulesVersion ?? EVIDENCE_RULES.version,
            observerType: linkedObs.observerType ?? "tablet",
            isTeam: linkedObs.isTeam ?? Boolean(pick.isTeam),
            isFamiliar: linkedObs.isFamiliar ?? pick.fam,
            missionId: linkedObs.missionId ?? pick.mid,
          }
        : null;
      const auditItem: AuditEntry = {
        id: `aud-${now.toString(36)}`,
        ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        actorRole: "student",
        action: `Play Lab pick (${pick.mid})`,
        detail: pick.summary,
      };
      updateState((prev) => ({
        ...prev,
        picks: [newPick, ...prev.picks],
        observations: newObs ? [newObs, ...prev.observations] : prev.observations,
        session: {
          ...prev.session,
          joinedIds: prev.session.joinedIds.includes(pick.sid)
            ? prev.session.joinedIds
            : [...prev.session.joinedIds, pick.sid],
        },
        audit: [auditItem, ...prev.audit].slice(0, 60),
      }));
    },
    [updateState],
  );

  const recordPlaySession = useCallback(
    (sessionRec: Omit<PlaySessionRecord, "id">) => {
      const id = `sess-${Date.now().toString(36)}`;
      const entry: PlaySessionRecord = { ...sessionRec, id };
      updateState((prev) => ({
        ...prev,
        playSessions: [entry, ...prev.playSessions],
      }));
      return entry;
    },
    [updateState],
  );

  const markSessionRetest = useCallback(
    (sessionId: string, retestOfSessionId: string | undefined) => {
      updateState((prev) => ({
        ...prev,
        playSessions: prev.playSessions.map((s) =>
          s.id === sessionId ? { ...s, retestOfSessionId: retestOfSessionId || undefined } : s,
        ),
        audit: [
          {
            id: `aud-${Date.now().toString(36)}`,
            ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            actorRole: "teacher" as UserRole,
            action: "Re-test session linked",
            detail: `${sessionId} -> ${retestOfSessionId || "cleared"}`,
          },
          ...prev.audit,
        ].slice(0, 60),
      }));
    },
    [updateState],
  );

  const recordChoiceCheckRun = useCallback(
    (run: Omit<ChoiceCheckRun, "id" | "ts">) => {
      const now = new Date();
      const entry: ChoiceCheckRun = {
        ...run,
        id: `cc-${now.getTime().toString(36)}`,
        ts: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      updateState((prev) => ({
        ...prev,
        choiceCheckRuns: [entry, ...prev.choiceCheckRuns],
      }));
    },
    [updateState],
  );

  const addVoiceCheck = useCallback(
    (rec: Omit<VoiceCheckRecord, "id" | "ts">) => {
      const now = new Date();
      const entry: VoiceCheckRecord = {
        ...rec,
        id: `vc-${now.getTime().toString(36)}`,
        ts: now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      updateState((prev) => ({
        ...prev,
        voiceChecks: [entry, ...prev.voiceChecks],
        audit: [
          {
            id: `aud-${now.getTime().toString(36)}`,
            ts: entry.ts,
            actorRole: "teacher" as UserRole,
            action: `Voice WER check (${rec.language})`,
            detail: `WER ${Math.round(rec.wer * 100)}% over ${rec.wordCount} words`,
          },
          ...prev.audit,
        ].slice(0, 60),
      }));
    },
    [updateState],
  );

  const toggleTranslationReviewed = useCallback(
    (key: string) => {
      updateState((prev) => ({
        ...prev,
        translationReviewed: {
          ...prev.translationReviewed,
          [key]: !prev.translationReviewed[key],
        },
      }));
    },
    [updateState],
  );

  const logAuditEvent = useCallback(
    (actorRole: UserRole, action: string, detail: string) => {
      const item: AuditEntry = {
        id: `aud-${Date.now().toString(36)}`,
        ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        actorRole,
        action,
        detail,
      };
      updateState((prev) => ({
        ...prev,
        audit: [item, ...prev.audit].slice(0, 60),
      }));
    },
    [updateState],
  );

  const joinPlaySession = useCallback(
    (studentId: string) => {
      updateState((prev) => {
        if (prev.session.joinedIds.includes(studentId)) return prev;
        return {
          ...prev,
          session: {
            ...prev.session,
            joinedIds: [...prev.session.joinedIds, studentId],
          },
        };
      });
    },
    [updateState],
  );

  const updateSession = useCallback(
    (patch: { active?: boolean; missionId?: MissionId; slot?: string; code?: string }) => {
      updateState((prev) => {
        const entry: AuditEntry = {
          id: `aud-${Date.now().toString(36)}`,
          ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          actorRole: "teacher",
          action: "Play Lab session updated",
          detail: `${patch.missionId ?? prev.session.missionId} · ${patch.active === false ? "Paused" : "Live"}`,
        };
        return {
          ...prev,
          session: {
            ...prev.session,
            ...patch,
          },
          audit: [entry, ...prev.audit].slice(0, 60),
        };
      });
    },
    [updateState],
  );

  const updateSchool = useCallback(
    (patch: Partial<SchoolSettings>, actorRole: UserRole = "principal", auditAction?: string) => {
      updateState((prev) => {
        const entry: AuditEntry | null = auditAction
          ? {
              id: `aud-${Date.now().toString(36)}`,
              ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
              actorRole,
              action: auditAction,
              detail:
                patch.aiEnabled !== undefined
                  ? `AI processing ${patch.aiEnabled ? "enabled" : "disabled (rule-based only)"}`
                  : "Settings saved",
            }
          : null;
        return {
          ...prev,
          school: { ...prev.school, ...patch },
          audit: entry ? [entry, ...prev.audit].slice(0, 60) : prev.audit,
        };
      });
    },
    [updateState],
  );

  const cacheStory = useCallback(
    (cacheKey: string, story: GeneratedStory) => {
      updateState((prev) => ({
        ...prev,
        storyCache: {
          ...prev.storyCache,
          [cacheKey]: story,
        },
      }));
    },
    [updateState],
  );

  const resetDemo = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
    fetch("/api/sync", { method: "DELETE" }).catch(() => {});
    void clearGuidedClips().catch(() => {});
  }, []);

  return {
    state,
    addObservation,
    addPlayPick,
    recordPlaySession,
    markSessionRetest,
    recordChoiceCheckRun,
    addVoiceCheck,
    toggleTranslationReviewed,
    logAuditEvent,
    joinPlaySession,
    updateSession,
    updateSchool,
    cacheStory,
    resetDemo,
  };
}

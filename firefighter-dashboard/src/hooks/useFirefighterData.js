import { useEffect, useState, useRef, useCallback } from "react";
import { ref, onValue, update } from "firebase/database";
import { db } from "../firebase/config";

// ── Demo data seed ─────────────────────────────────────────────────────────
const BASE_DEMO = {
  temperature: 42.5,
  humidity: 68,
  gasLevel: 240,
  fallDetected: false,
  sosActive: false,
  gps: { lat: 16.524149, lng: 80.613789 },
  gpsFallback: true,
  status: "safe",
  lastUpdated: Math.floor(Date.now() / 1000),
};

function getSeedFromId(id) {
  return String(id)
    .split("")
    .reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

/** Build a richer animated demo data set with a subtle simulation curve */
function buildDemoSnapshot(tick, seed = 0) {
  const phase = (seed % 17) * 0.07;

  // Temperature oscillates between 39 – 55 °C and occasionally spikes
  const tempBase = 42 + Math.sin(tick * 0.18 + phase) * 4 + Math.sin(tick * 0.07 + phase * 0.6) * 3;
  const temp = parseFloat((tempBase + (Math.random() - 0.5) * 0.8).toFixed(1));

  const humidity = parseFloat((68 + Math.sin(tick * 0.12 + phase) * 6 + (Math.random() - 0.5) * 2).toFixed(1));
  const gasLevel = Math.max(80, Math.round(220 + Math.sin(tick * 0.2 + phase) * 70 + (Math.random() - 0.5) * 35));

  // Status escalates when temp is high
  let status = "safe";
  if (temp >= 55 || gasLevel >= 450) status = "critical";
  else if (temp >= 47 || gasLevel >= 320) status = "warning";

  return {
    temperature: temp,
    humidity,
    gasLevel,
    fallDetected: false,
    sosActive: false,
    gps: BASE_DEMO.gps,
    gpsFallback: true,
    status,
    lastUpdated: Math.floor(Date.now() / 1000),
  };
}

/** Generate a realistic seed history for the chart (last 20 readings) */
function buildDemoHistory(seed = 0) {
  const history = [];
  const now = Date.now();
  const phase = (seed % 13) * 0.09;
  for (let i = 19; i >= 0; i--) {
    const t = new Date(now - i * 5000);
    const temp = parseFloat((38 + Math.sin(i * 0.4 + phase) * 5 + (Math.random() - 0.5) * 1.2).toFixed(1));
    history.push({ time: t.toLocaleTimeString(), temp });
  }
  return history;
}

// ── How long (ms) to wait for Firebase before auto-switching to demo ───────
const FIREBASE_TIMEOUT_MS = 6000;
const OFFLINE_AFTER_SECONDS = 30;

/**
 * useFirefighterData
 *
 * mode: "live" | "demo"
 *   live  → connects to Firebase RTDB; if it times-out, auto-falls back to demo
 *   demo  → runs animated mock data immediately, no Firebase attempt
 */
export function useFirefighterData(firefighterId = "firefighter_01", initialMode = "live") {
  const fighterSeed = getSeedFromId(firefighterId);
  const [mode, setMode] = useState(initialMode);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tempHistory, setTempHistory] = useState([]);
  const [firebaseOk, setFirebaseOk] = useState(null); // null=unknown true=ok false=failed

  const tickRef = useRef(0);
  const demoIntervalRef = useRef(null);
  const firebaseUnsubRef = useRef(null);
  const timeoutRef = useRef(null);
  const offlineMarkedRef = useRef(false);
  const lastKnownRef = useRef({
    temperature: null,
    humidity: null,
    gasLevel: null,
    fallDetected: false,
  });

  // ── Demo runner ───────────────────────────────────────────────────────────
  const startDemo = useCallback(() => {
    // Seed history immediately
    setTempHistory(buildDemoHistory(fighterSeed));
    // Instant first data point
    const snap = buildDemoSnapshot(tickRef.current++, fighterSeed);
    setData(snap);
    setLoading(false);

    // Animate every 3 s
    demoIntervalRef.current = setInterval(() => {
      const snap = buildDemoSnapshot(tickRef.current++, fighterSeed);
      setData(snap);
      setTempHistory((prev) => {
        const next = [...prev, { time: new Date().toLocaleTimeString(), temp: snap.temperature }];
        return next.slice(-20);
      });
    }, 3000);
  }, [fighterSeed]);

  const stopDemo = useCallback(() => {
    if (demoIntervalRef.current) {
      clearInterval(demoIntervalRef.current);
      demoIntervalRef.current = null;
    }
  }, []);

  // ── Live Firebase runner ──────────────────────────────────────────────────
  const startLive = useCallback(() => {
    if (!db) {
      setFirebaseOk(false);
      setError("Firebase not configured (.env missing)");
      setMode("demo");
      return;
    }

    // Start a timeout — if Firebase doesn't respond, switch to demo
    timeoutRef.current = setTimeout(() => {
      console.warn("Firebase timed out — switching to Demo Mode");
      setFirebaseOk(false);
      setError("Firebase connection timed out");
      setMode("demo");
    }, FIREBASE_TIMEOUT_MS);

    const dbRef = ref(db, firefighterId);
    firebaseUnsubRef.current = onValue(
      dbRef,
      (snapshot) => {
        clearTimeout(timeoutRef.current); // cancel timeout on first response
        setFirebaseOk(true);
        if (snapshot.exists()) {
          const raw = snapshot.val();
          const rawGps = raw.gps;
          const hasValidGps = rawGps?.lat != null && rawGps?.lng != null;
          const isSos = Boolean(raw.sos_active) || raw.device_state === "SOS";
          const rawStatus = raw.status ?? "unknown";
          const parsed = {
            temperature: raw.temperature ?? null,
            humidity: raw.humidity ?? null,
            gasLevel: raw.gas_ppm ?? raw.gas_level ?? raw.gasLevel ?? null,
            fallDetected: raw.fall_detected ?? null,
            sosActive: isSos,
            gps: hasValidGps ? rawGps : { lat: 16.524149, lng: 80.613789 },
            gpsFallback: !hasValidGps,
            status: rawStatus !== "offline" && isSos ? "sos" : rawStatus,
            state: raw.state ?? null,
            deviceState: raw.device_state ?? null,
            lastUpdated: raw.last_updated ?? Math.floor(Date.now() / 1000),
          };

          if (parsed.status === "offline") {
            parsed.temperature = parsed.temperature ?? lastKnownRef.current.temperature;
            parsed.humidity = parsed.humidity ?? lastKnownRef.current.humidity;
            parsed.gasLevel = parsed.gasLevel ?? lastKnownRef.current.gasLevel;
            parsed.fallDetected = parsed.fallDetected ?? lastKnownRef.current.fallDetected;
          }

          if (parsed.temperature != null) lastKnownRef.current.temperature = parsed.temperature;
          if (parsed.humidity != null) lastKnownRef.current.humidity = parsed.humidity;
          if (parsed.gasLevel != null) lastKnownRef.current.gasLevel = parsed.gasLevel;
          if (parsed.fallDetected != null) lastKnownRef.current.fallDetected = parsed.fallDetected;

          const nowUnix = Math.floor(Date.now() / 1000);
          const staleSeconds = nowUnix - parsed.lastUpdated;
          if (staleSeconds <= OFFLINE_AFTER_SECONDS) {
            offlineMarkedRef.current = false;
          }
          setData(parsed);
          if (parsed.temperature != null) {
            setTempHistory((prev) => {
              const next = [
                ...prev,
                {
                  time: new Date(parsed.lastUpdated * 1000).toLocaleTimeString(),
                  temp: parsed.temperature,
                },
              ];
              return next.slice(-20);
            });
          }
        } else {
          // Connected but node missing — show demo data as fallback
          const snap = buildDemoSnapshot(tickRef.current++, fighterSeed);
          setData(snap);
        }
        setLoading(false);
      },
      (err) => {
        clearTimeout(timeoutRef.current);
        console.error("Firebase error:", err);
        setFirebaseOk(false);
        setError(err.message);
        setMode("demo"); // auto-fallback
      }
    );
  }, [firefighterId, fighterSeed]);

  useEffect(() => {
    if (mode !== "live" || !firebaseOk || !data || !db) return;

    const interval = setInterval(async () => {
      const nowUnix = Math.floor(Date.now() / 1000);
      const staleSeconds = nowUnix - (data.lastUpdated ?? nowUnix);
      const alreadyOffline =
        data.status === "offline" &&
        data.state === "offline" &&
        data.deviceState === "offline" &&
        data.temperature == null &&
        data.humidity == null &&
        data.gasLevel == null &&
        data.fallDetected == null;

      if (staleSeconds > OFFLINE_AFTER_SECONDS && !offlineMarkedRef.current && !alreadyOffline) {
        try {
          await update(ref(db, firefighterId), {
            status: "offline",
            state: "offline",
            device_state: "offline",
          });
          offlineMarkedRef.current = true;
        } catch (err) {
          console.error("Failed to mark device offline:", err);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [mode, firebaseOk, data, firefighterId]);

  const stopLive = useCallback(() => {
    clearTimeout(timeoutRef.current);
    if (firebaseUnsubRef.current) {
      firebaseUnsubRef.current();
      firebaseUnsubRef.current = null;
    }
  }, []);

  // ── Main effect: react to mode changes ───────────────────────────────────
  useEffect(() => {
    tickRef.current = 0;
    setTempHistory([]);

    // Reset state
    setData(null);
    setLoading(true);
    setError(null);

    if (mode === "demo") {
      stopLive();
      startDemo();
    } else {
      stopDemo();
      startLive();
    }

    return () => {
      stopDemo();
      stopLive();
    };
  }, [firefighterId, mode, startDemo, startLive, stopDemo, stopLive]);

  const toggleMode = useCallback(() => {
    setMode((prev) => (prev === "live" ? "demo" : "live"));
  }, []);

  return { data, loading, error, tempHistory, mode, firebaseOk, toggleMode };
}

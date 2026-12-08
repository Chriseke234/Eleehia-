#!/usr/bin/env node
/**
 * Eleehia Staged Concurrency, Security-Under-Load & Breaking-Point Harness
 * Zero external dependencies — runs against a local `next start` production server.
 *
 * Stages: 10 -> 25 -> 50 -> 100 -> 250 -> 500 -> 1000 virtual users
 * Automatic circuit breaker stops progression if 5xx/timeout error rate > 10%
 * or p95 latency > 5000ms.
 */

const BASE_URL = process.env.ELEEHIA_TEST_URL || "http://127.0.0.1:3000";
const STAGES = [10, 25, 50, 100, 250, 500, 1000];
const DURATION_PER_STAGE_MS = Number(process.env.STAGE_DURATION_MS || 8000);
const REQUEST_TIMEOUT_MS = 8000;

/**
 * Realistic traffic mix covering public discovery, portal entry pages,
 * API endpoints, and Security-Under-Load invariants (Phase 5).
 */
const SCENARIOS = [
  { name: "public_home", path: "/", method: "GET", weight: 18, expected: [200] },
  { name: "public_discover", path: "/discover", method: "GET", weight: 14, expected: [200] },
  { name: "api_discovery", path: "/api/discovery?q=Lagos", method: "GET", weight: 18, expected: [200, 429] },
  { name: "auth_login_page", path: "/login", method: "GET", weight: 10, expected: [200] },
  { name: "auth_doctor_onboarding", path: "/doctor/onboarding", method: "GET", weight: 6, expected: [200] },
  { name: "auth_hospital_onboarding", path: "/hospital/onboarding", method: "GET", weight: 6, expected: [200] },
  { name: "auth_admin_login", path: "/admin/login", method: "GET", weight: 4, expected: [200] },
  // Security-Under-Load Probes (must ALWAYS reject / redirect cleanly — never 200!)
  { name: "sec_unauth_patient_api", path: "/api/patient/records", method: "GET", weight: 8, expected: [401], isSecurityProbe: true },
  { name: "sec_unauth_admin_api", path: "/api/commercial/summary", method: "GET", weight: 6, expected: [401], isSecurityProbe: true },
  {
    name: "sec_csrf_post_reject",
    path: "/api/patient/records",
    method: "POST",
    headers: { Origin: "https://evil-attacker.example", "Content-Type": "application/json" },
    body: JSON.stringify({ category: "allergy", title: "x", summary: "y" }),
    weight: 5,
    expected: [403],
    isSecurityProbe: true,
  },
  {
    name: "sec_forged_webhook",
    path: "/api/payments/webhook",
    method: "POST",
    headers: { "x-paystack-signature": "forged_sig", "Content-Type": "application/json" },
    body: JSON.stringify({ event: "charge.success", data: { id: 1, reference: "FAKE" } }),
    weight: 5,
    expected: [401, 429],
    isSecurityProbe: true,
  },
];

const TOTAL_WEIGHT = SCENARIOS.reduce((s, x) => s + x.weight, 0);

function pickScenario() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const sc of SCENARIOS) {
    r -= sc.weight;
    if (r <= 0) return sc;
  }
  return SCENARIOS[0];
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return Number(sorted[idx].toFixed(1));
}

async function runSingleRequest() {
  const sc = pickScenario();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const start = performance.now();

  try {
    const res = await fetch(`${BASE_URL}${sc.path}`, {
      method: sc.method,
      headers: sc.headers || {},
      body: sc.body,
      redirect: "manual",
      signal: controller.signal,
    });
    // Drain body so sockets are reused cleanly
    await res.arrayBuffer();
    const durationMs = performance.now() - start;
    const status = res.status;

    const ok = sc.expected.includes(status);
    const securityBypass = Boolean(sc.isSecurityProbe && status === 200);
    const cacheHeader = res.headers.get("cache-control") || "";
    const cacheLeak =
      sc.path.startsWith("/api/") &&
      sc.path !== "/api/discovery?q=Lagos" &&
      !cacheHeader.includes("no-store");

    return {
      ok,
      status,
      durationMs,
      timeout: false,
      networkError: false,
      securityBypass,
      cacheLeak,
      scenario: sc.name,
    };
  } catch (err) {
    const durationMs = performance.now() - start;
    const isAbort = err && err.name === "AbortError";
    return {
      ok: false,
      status: 0,
      durationMs,
      timeout: isAbort,
      networkError: !isAbort,
      securityBypass: false,
      cacheLeak: false,
      scenario: sc.name,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function runStage(vuCount) {
  const latencies = [];
  let total = 0;
  let success = 0;
  let failed = 0;
  let status429 = 0;
  let status500 = 0;
  let timeouts = 0;
  let networkErrors = 0;
  let securityBypasses = 0;
  let cacheLeaks = 0;

  const stageStart = performance.now();
  const endAt = stageStart + DURATION_PER_STAGE_MS;
  // Ramp up VUs across first 25% of stage duration
  const rampMs = Math.min(2500, DURATION_PER_STAGE_MS * 0.25);

  const workers = Array.from({ length: vuCount }, (_, i) =>
    (async () => {
      const startDelay = (i / vuCount) * rampMs;
      if (startDelay > 0) {
        await new Promise((r) => setTimeout(r, startDelay));
      }
      while (performance.now() < endAt) {
        const res = await runSingleRequest();
        total++;
        latencies.push(res.durationMs);
        if (res.ok) success++;
        else failed++;
        if (res.status === 429) status429++;
        if (res.status >= 500) status500++;
        if (res.timeout) timeouts++;
        if (res.networkError) networkErrors++;
        if (res.securityBypass) securityBypasses++;
        if (res.cacheLeak) cacheLeaks++;
      }
    })()
  );

  await Promise.all(workers);

  const elapsedSec = (performance.now() - stageStart) / 1000;
  latencies.sort((a, b) => a - b);
  const avg =
    latencies.length > 0
      ? Number((latencies.reduce((s, v) => s + v, 0) / latencies.length).toFixed(1))
      : 0;

  const hardErrors = status500 + timeouts + networkErrors;
  const hardErrorRate = total > 0 ? Number(((hardErrors / total) * 100).toFixed(2)) : 0;

  return {
    vus: vuCount,
    elapsedSec: Number(elapsedSec.toFixed(2)),
    total,
    success,
    failed,
    rps: Number((total / elapsedSec).toFixed(1)),
    avgMs: avg,
    p50Ms: percentile(latencies, 50),
    p90Ms: percentile(latencies, 90),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
    status429,
    status500,
    timeouts,
    networkErrors,
    hardErrorRatePct: hardErrorRate,
    securityBypasses,
    cacheLeaks,
  };
}

async function main() {
  // Quick warm-up ping
  const warm = await runSingleRequest();
  if (warm.networkError) {
    console.error(`Target server unreachable at ${BASE_URL}`);
    process.exit(1);
  }

  const results = [];
  let stoppedReason = null;

  for (const vus of STAGES) {
    const res = await runStage(vus);
    results.push(res);
    console.log(JSON.stringify(res));

    // Automatic safety circuit breaker
    if (res.hardErrorRatePct > 10 || res.p95Ms > 5000) {
      stoppedReason = `Circuit breaker triggered at ${vus} VUs (hardErrorRate=${res.hardErrorRatePct}%, p95=${res.p95Ms}ms)`;
      break;
    }

    // Cool-down between stages
    await new Promise((r) => setTimeout(r, 1000));
  }

  console.log(
    JSON.stringify({
      summary: true,
      baseUrl: BASE_URL,
      stagesCompleted: results.length,
      stoppedReason,
      results,
    })
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

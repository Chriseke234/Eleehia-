/**
 * Eleehia Companion k6 Staged Load & Security-Under-Load Script
 * Usage (against local or staging — NEVER production without authorization):
 *   k6 run -e BASE_URL=http://127.0.0.1:3000 scripts/load-test.k6.js
 */
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://127.0.0.1:3000";

export const options = {
  stages: [
    { duration: "15s", target: 10 },
    { duration: "15s", target: 25 },
    { duration: "20s", target: 50 },
    { duration: "20s", target: 100 },
    { duration: "20s", target: 250 },
    { duration: "15s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.05"],
    http_req_duration: ["p(95)<1500", "p(99)<3000"],
  },
};

export default function () {
  const home = http.get(`${BASE_URL}/`);
  check(home, { "home 200": (r) => r.status === 200 });

  const discovery = http.get(`${BASE_URL}/api/discovery?q=Lagos`);
  check(discovery, {
    "discovery 200 or 429": (r) => r.status === 200 || r.status === 429,
  });

  // Security under load: unauthenticated patient & admin APIs must reject with 401 + no-store
  const unauthPatient = http.get(`${BASE_URL}/api/patient/records`);
  check(unauthPatient, {
    "unauth patient API blocked (401)": (r) => r.status === 401,
    "private no-store header present": (r) =>
      (r.headers["Cache-Control"] || "").includes("no-store"),
  });

  const csrfProbe = http.post(
    `${BASE_URL}/api/patient/records`,
    JSON.stringify({ category: "allergy", title: "x", summary: "y" }),
    {
      headers: {
        Origin: "https://untrusted.example",
        "Content-Type": "application/json",
      },
    }
  );
  check(csrfProbe, { "CSRF origin rejected (403)": (r) => r.status === 403 });

  sleep(0.5);
}

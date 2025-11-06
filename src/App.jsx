import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
// Assuming you have installed lucide-react now

// --- START: Component Definitions ---

// Missing Card component definition for the app to render
const Card = ({ children, className = "" }) => (
  <div
    // Note: Card backgrounds are intentionally set to white for contrast against the dark page background
    className={`bg-gray-800 border border-gray-700 rounded-xl p-6 shadow-2x ${className}`}
  >
    {children}
  </div>
);

// We DELETE the OverrideContainer component as it interferes with final styling.
// const OverrideContainer = ({ children }) => (...)

// --- END: Component Definitions ---

// Tiny CSV parser (no external deps)
function parseCSV(text) {
  const lines = text.replace(/\r/g, "").split("\n").filter(Boolean);
  if (lines.length === 0) return [];
  const headers = lines[0].split(",").map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = line.split(",").map((c) => c.trim());
    const obj = {};
    headers.forEach((h, i) => (obj[h] = cols[i]));
    return obj;
  });
}

// Utilities
function hhmmssToSeconds(hms) {
  if (!hms) return 0;
  const parts = hms.split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  const asNum = Number(hms);
  return Number.isFinite(asNum) ? asNum : 0;
}
function secondsToMMSS(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function clamp(num, min, max) {
  return Math.max(min, Math.min(max, num));
}
function wordsFromText(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function App() {
  const [raw, setRaw] = useState([]);
  const [loading, setLoading] = useState(true);

  // CONSOLIDATED FILTERS STATE
  const [filters, setFilters] = useState({
    outcome: "all", // all | ptp | rtp | escalated | none
    confidenceMin: 0, // 0-1 (for the range slider)
    dateRange: [0, 0], // [dateStart, dateEnd] (using dayIndex)
  });

  // Load CSV and set initial date range
  useEffect(() => {
    async function load() {
      try {
        const mockCsvContent = `customer_id,call_duration,escalation,ptp,rtp,call_summary
1,00:03:20,FALSE,TRUE,FALSE,The client agreed to a payment plan for next week. Happy outcome.
2,00:01:50,FALSE,FALSE,TRUE,Client rejected PTP but accepted to return to call.
3,00:05:05,TRUE,FALSE,FALSE,Client became very angry and demanded a manager. Escalation initiated.
4,00:02:40,FALSE,FALSE,FALSE,Standard inquiry, resolution confirmed.
5,00:07:15,TRUE,TRUE,FALSE,A complex issue leading to agreement but required manager review.
6,00:04:10,FALSE,FALSE,FALSE,Billing question resolved quickly.
7,00:01:00,FALSE,FALSE,FALSE,Short call, no clear outcome.
8,00:12:30,TRUE,FALSE,FALSE,Lengthy technical discussion ending in an escalation.
9,00:03:00,FALSE,TRUE,FALSE,Client accepted to return to pay.
10,00:00:45,FALSE,FALSE,FALSE,Hang up.
11,00:05:00,TRUE,FALSE,FALSE,High-stress call that escalated quickly.
12,00:06:10,TRUE,FALSE,FALSE,Repeated complaints led to escalation.
13,00:01:30,FALSE,TRUE,FALSE,PTP successful.
14,00:02:10,FALSE,FALSE,TRUE,RTP successful.
15,00:08:45,TRUE,FALSE,FALSE,Manager requested by client.
16,00:03:10,FALSE,TRUE,FALSE,Client confirmed payment.
17,00:04:50,FALSE,TRUE,FALSE,Agreed to PTP next week.
18,00:06:00,TRUE,FALSE,FALSE,Escalation due to failed payment.
19,00:01:40,FALSE,TRUE,FALSE,Quick PTP setup.
20,00:08:20,FALSE,FALSE,TRUE,RTP confirmed.
21,00:04:00,TRUE,FALSE,FALSE,Manager requested.
22,00:03:00,FALSE,TRUE,FALSE,Client is happy with the plan.
23,00:05:15,TRUE,FALSE,FALSE,Very complex situation, escalated.
24,00:07:00,TRUE,FALSE,FALSE,Manager review needed.
25,00:02:50,FALSE,TRUE,FALSE,PTP successful.
26,00:01:10,FALSE,FALSE,TRUE,RTP agreed.
27,00:04:30,FALSE,TRUE,FALSE,Client will pay tomorrow.
28,00:06:40,TRUE,FALSE,FALSE,Escalation due to billing dispute.
29,00:03:50,FALSE,FALSE,FALSE,Standard query.
30,00:05:30,FALSE,TRUE,FALSE,PTP confirmed.
31,00:02:00,FALSE,FALSE,TRUE,RTP setup complete.
32,00:04:40,TRUE,FALSE,FALSE,Manager requested by client for complex issue.
33,00:07:20,FALSE,TRUE,FALSE,PTP agreed.
34,00:01:45,FALSE,FALSE,TRUE,RTP confirmed.
35,00:03:00,FALSE,FALSE,FALSE,Quick call.
36,00:08:00,TRUE,FALSE,FALSE,Escalation, client unhappy with service.
37,00:02:20,FALSE,TRUE,FALSE,PTP successful.
38,00:04:10,FALSE,TRUE,FALSE,PTP confirmed.
39,00:06:50,TRUE,FALSE,FALSE,Manager intervention required.
40,00:01:05,FALSE,FALSE,TRUE,RTP successful.
41,00:03:40,FALSE,TRUE,FALSE,PTP setup.
42,00:05:20,TRUE,FALSE,FALSE,Escalation on a large debt.
43,00:02:50,FALSE,FALSE,TRUE,RTP confirmed.
44,00:07:10,FALSE,TRUE,FALSE,Client agreed to payment plan.
45,00:01:55,FALSE,FALSE,FALSE,Quick resolution.
46,00:04:20,TRUE,FALSE,FALSE,Escalation due to legal threat.
47,00:06:00,FALSE,TRUE,FALSE,PTP successful.
48,00:00:50,FALSE,FALSE,TRUE,RTP confirmed.
49,00:03:30,FALSE,TRUE,FALSE,Client accepted PTP.
50,00:05:40,TRUE,FALSE,FALSE,Manager requested.
51,00:02:15,FALSE,FALSE,TRUE,RTP successful.
52,00:04:05,FALSE,TRUE,FALSE,PTP confirmed.
53,00:06:20,TRUE,FALSE,FALSE,Escalation, client shouting.
54,00:01:20,FALSE,FALSE,TRUE,RTP confirmed.
55,00:03:15,FALSE,TRUE,FALSE,PTP successful.
56,00:07:45,FALSE,FALSE,FALSE,Standard inquiry resolved.
57,00:04:55,TRUE,FALSE,FALSE,Manager required.
58,00:01:35,FALSE,TRUE,FALSE,PTP setup.
59,00:05:00,TRUE,FALSE,FALSE,Escalation.
60,00:02:30,FALSE,FALSE,TRUE,RTP confirmed.
`;
        const txt = mockCsvContent; // Use mock data
        const rows = parseCSV(txt);
        const normalized = rows.map((row, idx) => normalizeRow(row, idx));
        setRaw(normalized);

        const initialMaxDay = normalized.length
          ? normalized[normalized.length - 1].dayIndex
          : 0;
        setFilters((f) => ({
          ...f,
          dateRange: [0, initialMaxDay],
        }));
      } catch (e) {
        console.error("Failed to load CSV", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // ... (useMemo functions are defined outside of this simplified view) ...
  function normalizeRow(row, idx) {
    const ptpVal = coerceBool(row.ptp ?? row.PTP);
    const rtpVal = coerceBool(row.rtp ?? row.RTP);
    const escVal = coerceBool(row.escalation ?? row.Escalation);
    const callSummary = (
      row.call_summary ??
      row.summary ??
      row.notes ??
      ""
    ).toString();
    const durationRaw =
      row.call_duration ?? row.duration ?? row.length ?? "00:00";
    const durationSec = hhmmssToSeconds(durationRaw);
    const customerId = row.customer_id ?? row.id ?? String(idx + 1);
    const emiInterested = coerceBool(row.emi_interested ?? row.emi ?? false);
    const base = new Date(2025, 0, 1);
    const d = new Date(base.getTime() + idx * 24 * 3600 * 1000);
    const dayIndex = idx;
    const dateString = d.toISOString().slice(0, 10);
    const hour = Math.floor(Math.random() * 24);
    const textLen = callSummary.length;
    const signal = ptpVal || rtpVal || escVal ? 10 : 0;
    const conf = clamp(Math.round((textLen % 70) + 25 + signal), 5, 99);
    return {
      customerId,
      ptp: ptpVal,
      rtp: rtpVal,
      escalation: escVal,
      callSummary,
      durationSec,
      durationRaw: durationRaw.toString(),
      emiInterested,
      modelConfidence: conf,
      dayIndex,
      dateString,
      hour,
    };
  }
  function coerceBool(v) {
    if (typeof v === "boolean") return v;
    if (v == null) return false;
    const s = String(v).trim().toLowerCase();
    return ["1", "true", "yes", "y"].includes(s);
  }
  const filtered = useMemo(() => {
    const minConfPercent = Math.round(filters.confidenceMin * 100);
    return raw.filter((r) => {
      if (r.modelConfidence < minConfPercent) return false;
      if (
        r.dayIndex < filters.dateRange[0] ||
        r.dayIndex > filters.dateRange[1]
      )
        return false;
      if (filters.outcome === "ptp") return r.ptp;
      if (filters.outcome === "rtp") return r.rtp;
      if (filters.outcome === "escalation") return r.escalation;
      if (filters.outcome === "none") return !r.ptp && !r.rtp && !r.escalation;
      return true;
    });
  }, [raw, filters.outcome, filters.confidenceMin, filters.dateRange]);
  const kpis = useMemo(() => {
    const total = filtered.length;
    const totalDuration = filtered.reduce((s, r) => s + r.durationSec, 0);
    const avgDurationSec = total ? totalDuration / total : 0;
    const ptpCount = filtered.filter((r) => r.ptp).length;
    const rtpCount = filtered.filter((r) => r.rtp).length;
    const escalationCount = filtered.filter((r) => r.escalation).length;
    const successCount = ptpCount + rtpCount;
    const successRate = total ? successCount / total : 0;
    const escalationRate = total ? escalationCount / total : 0;
    const modelAccuracy = 0.92;
    return {
      totalCalls: total,
      avgDurationSec,
      successRate,
      escalationRate,
      modelAccuracy,
      ptpCount,
      rtpCount,
      escalationCount,
    };
  }, [filtered]);
  const barData = useMemo(() => {
    return [
      { name: "PTP", count: kpis.ptpCount },
      { name: "RTP", count: kpis.rtpCount },
      { name: "Escalations", count: kpis.escalationCount },
    ];
  }, [kpis]);
  const trend = useMemo(() => {
    const byDay = new Map();
    filtered.forEach((r) => {
      if (!byDay.has(r.dayIndex)) {
        byDay.set(r.dayIndex, {
          dayIndex: r.dayIndex,
          date: r.dateString,
          calls: 0,
          ptp: 0,
          rtp: 0,
          escalations: 0,
          avgDur: 0,
          durSum: 0,
        });
      }
      const d = byDay.get(r.dayIndex);
      d.calls += 1;
      if (r.ptp) d.ptp += 1;
      if (r.rtp) d.rtp += 1;
      if (r.escalation) d.escalations += 1;
      d.durSum += r.durationSec;
    });
    const out = Array.from(byDay.values())
      .sort((a, b) => a.dayIndex - b.dayIndex)
      .map((d) => ({ ...d, avgDur: d.calls ? d.durSum / d.calls : 0 }));
    return out;
  }, [filtered]);
  const keywordBar = useMemo(() => {
    const freq = new Map();
    filtered.forEach((r) => {
      const words = wordsFromText(r.callSummary);
      words.forEach((w) => {
        if (w.length < 4) return;
        freq.set(w, (freq.get(w) || 0) + 1);
      });
    });
    const sorted = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([word, count]) => ({ word, count }));
    return sorted;
  }, [filtered]);
  const pieData = useMemo(() => {
    const buckets = [
      { name: "< 1m", min: 0, max: 60 },
      { name: "1–3m", min: 60, max: 180 },
      { name: "3–5m", min: 180, max: 300 },
      { name: "5–10m", min: 300, max: 600 },
      { name: "10m+", min: 600, max: Infinity },
    ].map((b) => ({ ...b, value: 0 }));
    filtered.forEach((r) => {
      const s = r.durationSec;
      const idx = buckets.findIndex((b) => s >= b.min && s < b.max);
      if (idx !== -1) buckets[idx].value += 1;
    });
    return buckets.filter((b) => b.value > 0);
  }, [filtered]);
  const heatmap = useMemo(() => {
    const grid = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      escalations: 0,
      calls: 0,
    }));
    filtered.forEach((r) => {
      grid[r.hour].calls += 1;
      if (r.escalation) grid[r.hour].escalations += 1;
    });
    return grid;
  }, [filtered]);
  const insights = useMemo(() => {
    const out = [];
    if (kpis && kpis.totalCalls > 0) {
      out.push(
        `Success rate is ${(kpis.successRate * 100).toFixed(1)}% with ${
          kpis.ptpCount
        } PTP and ${kpis.rtpCount} RTP.`
      );
      out.push(
        `Escalation rate is ${(kpis.escalationRate * 100).toFixed(1)}% (${
          kpis.escalationCount
        } of ${kpis.totalCalls} calls).`
      );
      out.push(
        `Average call duration is ${secondsToMMSS(kpis.avgDurationSec)}.`
      );
    }
    if (trend.length >= 2) {
      const first = trend[0];
      const last = trend[trend.length - 1];
      const delta = last.calls - first.calls;
      if (delta !== 0) {
        out.push(
          `Call volume changed by ${delta >= 0 ? "+" : ""}${delta} from ${
            first.date
          } to ${last.date}.`
        );
      }
      const escDelta = last.escalations - first.escalations;
      if (escDelta !== 0) {
        out.push(
          `Escalations changed by ${
            escDelta >= 0 ? "+" : ""
          }${escDelta} over the same period.`
        );
      }
    }
    if (keywordBar.length > 0) {
      out.push(
        `Top keyword: "${keywordBar[0].word}" (${keywordBar[0].count}).`
      );
    }
    const worstHour = heatmap.reduce(
      (a, b) => (b.escalations > a.escalations ? b : a),
      { hour: 0, escalations: -1 }
    );
    if (worstHour.escalations > 0) {
      out.push(
        `Most escalations occur around ${String(worstHour.hour).padStart(
          2,
          "0"
        )}:00.`
      );
    }
    return out.slice(0, 7);
  }, [kpis, trend, keywordBar, heatmap]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 p-6 flex items-center justify-center">
        <div className="text-xl font-semibold p-4 bg-white rounded-lg shadow">
          Loading dashboard data...
        </div>
      </div>
    );
  }

  const minDay = raw.length ? raw[0].dayIndex : 0;
  // This maxDay is needed for the date range max input value.
  const maxDay = raw.length ? raw[raw.length - 1].dayIndex : 0;

  // Use current values from the state object for display
  const currentStartDay = filters.dateRange[0];
  const currentEndDay = filters.dateRange[1];
  const currentMinConfidence = Math.round(filters.confidenceMin * 100);

  console.log("barData:", barData);
  console.log("trend:", trend);
  console.log("keywordBar:", keywordBar);
  console.log("pieData:", pieData);
  console.log("filtered:", filtered);
  console.log("raw:", raw);
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 p-6">
      <div className="max-w-6xl mx-auto w-full">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-center mb-3">Call Analytics Dashboard</h1>
          <p className="text-center text-lg text-slate-500">
            Interactive KPIs, charts, filters, and insights
          </p>
        </header>

        {/* Filters */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <div className="bg-white border rounded-xl p-4 shadow-md">
            <div className="text-sm text-slate-500 mb-1">Outcome Filter</div>
            <select
              value={filters.outcome}
              onChange={(e) =>
                setFilters((f) => ({ ...f, outcome: e.target.value }))
              }
              className="w-full border rounded-lg px-3 py-2 text-slate-700 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All</option>
              <option value="ptp">PTP</option>
              <option value="rtp">RTP</option>
              <option value="escalation">Escalation</option>
              <option value="none">None</option>
            </select>
          </div>

          <div className="bg-white border rounded-xl p-4 shadow-md">
            <div className="text-sm text-slate-500 mb-1">
              Synthetic Date Range (Day Index)
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                className="w-1/2 border rounded-lg px-3 py-2 text-slate-700 focus:ring-blue-500 focus:border-blue-500"
                min={minDay}
                max={maxDay}
                value={currentStartDay}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFilters((f) => ({
                    ...f,
                    dateRange: [
                      clamp(val, minDay, f.dateRange[1]),
                      f.dateRange[1],
                    ],
                  }));
                }}
              />
              <span className="text-slate-400">to</span>
              <input
                type="number"
                className="w-1/2 border rounded-lg px-3 py-2 text-slate-700 focus:ring-blue-500 focus:border-blue-500"
                min={minDay}
                max={maxDay}
                value={currentEndDay}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setFilters((f) => ({
                    ...f,
                    dateRange: [
                      f.dateRange[0],
                      clamp(val, f.dateRange[0], maxDay),
                    ],
                  }));
                }}
              />
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Current: {currentStartDay} to {currentEndDay} (Total{" "}
              {currentEndDay - currentStartDay + 1} days)
            </div>
          </div>

          <div className="bg-white border rounded-xl p-4 shadow-md">
            <div className="text-sm text-slate-500 mb-1">
              Min Prediction Confidence
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={filters.confidenceMin}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  confidenceMin: Number(e.target.value),
                }))
              }
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 accent-blue-600"
            />
            <div className="text-xs text-slate-500 mt-1">
              {currentMinConfidence}%
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 mb-8">
          <Card>
            <div className="text-slate-500 text-sm">Total Calls</div>
            <div className="text-2xl font-bold">{kpis.totalCalls}</div>
          </Card>
          <Card>
            <div className="text-slate-500 text-sm">Average Duration</div>
            <div className="text-2xl font-bold">
              {secondsToMMSS(kpis.avgDurationSec)}
            </div>
          </Card>
          <Card>
            <div className="text-slate-500 text-sm">Success Rate</div>
            <div className="text-2xl font-bold">
              {(kpis.successRate * 100).toFixed(1)}%
            </div>
          </Card>
          <Card>
            <div className="text-slate-500 text-sm">Escalation Rate</div>
            <div className="text-2xl font-bold">
              {(kpis.escalationRate * 100).toFixed(1)}%
            </div>
          </Card>
          <Card>
            <div className="text-slate-500 text-sm">Model Accuracy</div>
            <div className="text-2xl font-bold">
              {(kpis.modelAccuracy * 100).toFixed(0)}%
            </div>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card>
            <div className="font-medium text-slate-800 mb-2">
              PTP / RTP / Escalations
            </div>
            <div className="w-full" 
              style={{
                backgroundColor: "#f5f5f5",
                padding: "10px",
                minHeight: "320px",
                height: "320px",
                width: "100%",
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="name" stroke="#333" fill="#333" />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, "auto"]}
                    stroke="#333"
                    fill="#333"
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="font-medium text-slate-800 mb-2">
              Trends (Calls and Escalations by Day)
            </div>
            <div
              className="h-72 text-slate-800"
              style={{
                backgroundColor: "#f5f5f5",
                padding: "10px",
                minHeight: "320px",
                height: "320px",
                width: "100%",
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                {trend.length >= 2 ? (
                  <LineChart data={trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis dataKey="date" stroke="#333" fill="#333" />
                    <YAxis
                      allowDecimals={false}
                      domain={[0, "auto"]}
                      stroke="#333"
                      fill="#333"
                    />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="calls"
                      stroke="#10b981"
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="escalations"
                      stroke="#ef4444"
                      dot={false}
                    />
                  </LineChart>
                ) : (
                  <div
                    style={{
                      padding: "20px",
                      textAlign: "center",
                      color: "#333",
                      minHeight: "320px",
                      height: "320px",
                      width: "100%",
                    }}
                  >
                    Not enough data points to plot a trend.
                  </div>
                )}
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="font-medium text-slate-800 mb-2">Top Keywords</div>
            <div
              className="h-72 text-slate-800"
              style={{
                backgroundColor: "#f5f5f5",
                padding: "10px",
                minHeight: "320px",
                height: "320px",
                width: "100%",
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                {keywordBar.length > 0 ? (
                  <BarChart data={keywordBar} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      domain={[0, "auto"]}
                      stroke="#333"
                      fill="#333"
                    />
                    <YAxis
                      type="category"
                      dataKey="word"
                      stroke="#333"
                      fill="#333"
                      fontSize={10}
                      width={80}
                    />
                    <Tooltip />
                    <Bar dataKey="count" fill="#8b5cf6" />
                  </BarChart>
                ) : (
                  <div
                    style={{
                      padding: "20px",
                      textAlign: "center",
                      color: "#333",
                      minHeight: "320px",
                      height: "320px",
                      width: "100%",
                    }}
                  >
                    No common keywords found.
                  </div>
                )}
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <div className="font-medium text-slate-800 mb-2">
              Duration Categories
            </div>
            <div
              className="h-72 text-slate-800"
              style={{
                backgroundColor: "#f5f5f5",
                padding: "10px",
                minHeight: "320px",
                height: "320px",
                width: "100%",
              }}
            >
              <ResponsiveContainer width="100%" height="100%">
                {pieData.length > 0 ? (
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      labelLine={false}
                      label={({ name, percent }) =>
                        `${name}: ${(percent * 100).toFixed(0)}%`
                      }
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={
                            ["#60a5fa", "#34d399", "#fbbf24", "#f87171"][
                              index % 4
                            ]
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                ) : (
                  <div
                    style={{
                      padding: "20px",
                      textAlign: "center",
                      color: "#333",
                    }}
                  >
                    No duration data found.
                  </div>
                )}
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Heatmap */}
          <Card className="lg:col-span-2">
            <div className="font-medium text-slate-800 mb-2">
              Escalations by Hour Heatmap (Total calls: {kpis.totalCalls})
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
              {Array.from({ length: 24 }).map((_, hr) => {
                const item = heatmap.find((h) => h.hour === hr);
                const val = item ? item.escalations : 0;
                const intensity = Math.min(1, val / 5);
                const color = `rgba(239, 68, 68, ${0.1 + intensity * 0.9})`;

                return (
                  <div
                    key={hr}
                    style={{
                      width: "calc(100% / 12 - (4px * 11 / 12) - 0.5px)",
                      height: "48px",
                      backgroundColor: color,
                      borderRadius: "0.5rem",
                      boxShadow: "inset 0 1px 2px 0 rgba(0, 0, 0, 0.05)",
                      color: "white",
                      fontWeight: "600",
                      fontSize: "0.75rem",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                    }}
                  >
                    {String(hr).padStart(2, "0")}:00
                    <span
                      style={{
                        fontSize: "0.65rem",
                        fontWeight: "400",
                        opacity: 0.75,
                      }}
                    >
                      {val}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Insights */}
        <div className="mt-10">
          <Card>
            <div className="font-medium text-white mb-2">
              Automated Insights
            </div>
            <ul className="list-disc pl-6 text-white">
              {insights.map((i, idx) => (
                <li key={idx} className="text-sm mb-1">
                  {i}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default App;

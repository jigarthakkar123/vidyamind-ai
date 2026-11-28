"use client";

import { useState } from "react";
import type { LabType } from "@/data/cbse10";
import { IndiaMapLab } from "./IndiaMapLab";
import {
  Sliders,
  Zap,
  FlaskConical,
  Eye,
  RotateCw,
  Image as ImageIcon,
} from "lucide-react";

interface InteractiveLabProps {
  labType: LabType;
  subjectId: string;
  chapterId: string;
  chapterTitle: string;
  keyTopics: string[];
}

export function InteractiveLab({
  labType,
  subjectId,
  chapterId,
  chapterTitle,
  keyTopics,
}: InteractiveLabProps) {
  // Quadratic Graph state
  const [a, setA] = useState(1);
  const [b, setB] = useState(-2);
  const [c, setC] = useState(-3);

  // Ohm's Law Circuit state
  const [voltage, setVoltage] = useState(12);
  const [resistance, setResistance] = useState(4);

  // pH Scale state
  const [ph, setPh] = useState(4.5);

  // Optics Lens state
  const [focalLength, setFocalLength] = useState(15);
  const [objectDistance, setObjectDistance] = useState(30);

  // Trigonometry Visualizer state
  const [angleDeg, setAngleDeg] = useState(37);

  // AI Generated Diagram state
  const [diagramUrl, setDiagramUrl] = useState<string | null>(null);
  const [diagramTopic, setDiagramTopic] = useState<string>("");
  const [diagramLoading, setDiagramLoading] = useState(false);
  const [diagramError, setDiagramError] = useState("");

  async function generateAiDiagram() {
    setDiagramLoading(true);
    setDiagramError("");
    try {
      const res = await fetch("/api/ai/visual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId,
          chapterId,
          topic: keyTopics[0] || chapterTitle,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setDiagramUrl(json.dataUrl);
      setDiagramTopic(json.topic);
    } catch (e) {
      setDiagramError(
        e instanceof Error ? e.message : "Could not generate visual diagram."
      );
    } finally {
      setDiagramLoading(false);
    }
  }

  const aiDiagramBlock = (
    <div className="mt-4 border-t border-[#E4E4E7] pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#52525B]">
          Need a textbook-style visual schematic for{" "}
          <strong className="text-[#111111]">{keyTopics[0] || chapterTitle}</strong>?
        </div>
        <button
          type="button"
          onClick={generateAiDiagram}
          disabled={diagramLoading}
          className="inline-flex items-center gap-1.5 border border-[#111111] bg-white px-3 py-1.5 text-xs font-semibold text-[#111111] hover:bg-[#111111] hover:text-white disabled:opacity-50"
        >
          <ImageIcon className="h-3.5 w-3.5 text-[#FF4F00]" />
          {diagramLoading ? "Generating Diagram..." : "Generate AI Concept Diagram"}
        </button>
      </div>
      {diagramError && (
        <div className="mt-2 text-xs text-[#FF4F00]">{diagramError}</div>
      )}
      {diagramUrl && (
        <div className="mt-3 border border-[#E4E4E7] bg-white p-3">
          <div className="mb-2 text-[11px] font-semibold uppercase text-[#52525B]">
            AI-Generated NCERT Visual: {diagramTopic}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={diagramUrl}
            alt={diagramTopic}
            className="mx-auto max-h-72 object-contain"
          />
        </div>
      )}
    </div>
  );

  // Social Science -> Interactive CBSE India Map Lab
  if (subjectId === "social-science" || subjectId.includes("-sst")) {
    return (
      <div className="space-y-4">
        <IndiaMapLab />
        <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
            <RotateCw className="h-4 w-4 text-[#FF4F00]" />
            Key NCERT Topics — {chapterTitle}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {keyTopics.map((topic, i) => (
              <div
                key={topic}
                className="flex items-center gap-3 border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm"
              >
                <span className="text-xs font-semibold text-[#FF4F00] tabular-nums">
                  0{i + 1}
                </span>
                <span className="font-medium text-[#111111]">{topic}</span>
              </div>
            ))}
          </div>
          {aiDiagramBlock}
        </div>
      </div>
    );
  }

  if (labType === "quadratic-graph") {
    const discriminant = b * b - 4 * a * c;
    const width = 360;
    const height = 220;
    const cx = width / 2;
    const cy = height / 2;
    const scale = 18;

    const points: string[] = [];
    for (let px = -10; px <= 10; px += 0.25) {
      const py = a * px * px + b * px + c;
      const sx = cx + px * scale;
      const sy = cy - py * scale;
      if (sy >= -40 && sy <= height + 40) {
        points.push(`${sx.toFixed(1)},${sy.toFixed(1)}`);
      }
    }

    return (
      <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
            <Sliders className="h-4 w-4 text-[#FF4F00]" />
            <span>
              Interactive Algebra Plotter:{" "}
              <span className="normal-case">y = ax² + bx + c</span>
            </span>
          </div>
          <span className="text-xs font-medium text-[#52525B] tabular-nums">
            D = b² − 4ac = {discriminant} (
            {discriminant > 0
              ? "2 Real Roots"
              : discriminant === 0
              ? "1 Equal Root"
              : "No Real Roots"}
            )
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full border border-[#E4E4E7] bg-white"
          >
            <line x1={0} y1={cy} x2={width} y2={cy} stroke="#D4D4D8" strokeWidth="1" />
            <line x1={cx} y1={0} x2={cx} y2={height} stroke="#D4D4D8" strokeWidth="1" />
            {points.length > 1 && (
              <polyline
                fill="none"
                stroke="#FF4F00"
                strokeWidth="2.5"
                points={points.join(" ")}
              />
            )}
          </svg>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span>Coefficient a</span>
                <span>{a}</span>
              </div>
              <input
                type="range"
                min={-3}
                max={3}
                step={0.5}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
                className="w-full accent-[#FF4F00]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span>Coefficient b</span>
                <span>{b}</span>
              </div>
              <input
                type="range"
                min={-6}
                max={6}
                step={1}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full accent-[#FF4F00]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span>Constant c (y-intercept)</span>
                <span>{c}</span>
              </div>
              <input
                type="range"
                min={-5}
                max={5}
                step={1}
                value={c}
                onChange={(e) => setC(Number(e.target.value))}
                className="w-full accent-[#FF4F00]"
              />
            </div>
            <div className="border-t border-[#E4E4E7] pt-3 text-xs text-[#52525B] tabular-nums">
              Equation:{" "}
              <strong className="text-[#111111]">
                y = {a}x² + ({b})x + ({c})
              </strong>
            </div>
          </div>
        </div>
        {aiDiagramBlock}
      </div>
    );
  }

  if (labType === "ohms-circuit") {
    const current = voltage / resistance;
    const power = (voltage * voltage) / resistance;
    const glowOpacity = Math.min(1, Math.max(0.15, power / 100));

    return (
      <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
            <Zap className="h-4 w-4 text-[#FF4F00]" />
            <span>Ohm&apos;s Law &amp; Live Circuit Simulator (V = I · R)</span>
          </div>
          <span className="text-xs font-semibold text-[#FF4F00] tabular-nums">
            I = {current.toFixed(2)} A · P = {power.toFixed(1)} W
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Graphical Circuit SVG */}
          <svg
            viewBox="0 0 360 200"
            className="w-full border border-[#E4E4E7] bg-white"
          >
            {/* Circuit Loop */}
            <rect
              x="50"
              y="35"
              width="260"
              height="130"
              fill="none"
              stroke="#111111"
              strokeWidth="2"
            />
            {/* Battery on Left */}
            <rect x="35" y="75" width="30" height="50" fill="#FFFFFF" />
            <line x1="36" y1="88" x2="64" y2="88" stroke="#111111" strokeWidth="3" />
            <line x1="42" y1="100" x2="58" y2="100" stroke="#FF4F00" strokeWidth="3" />
            <text x="15" y="100" fontSize="11" fontWeight="700" fill="#111111">
              {voltage}V
            </text>

            {/* Resistor on Top */}
            <rect x="135" y="23" width="90" height="24" fill="#FFFFFF" stroke="#111111" strokeWidth="1.5" />
            <text x="164" y="39" fontSize="11" fontWeight="700" fill="#111111">
              R = {resistance}Ω
            </text>

            {/* Bulb on Right */}
            <circle
              cx="310"
              cy="100"
              r="22"
              fill="#FF4F00"
              fillOpacity={glowOpacity}
              stroke="#111111"
              strokeWidth="2"
            />
            <text x="298" y="104" fontSize="10" fontWeight="700" fill="#111111">
              {power.toFixed(0)}W
            </text>

            {/* Ammeter on Bottom */}
            <circle cx="180" cy="165" r="18" fill="#FFFFFF" stroke="#111111" strokeWidth="2" />
            <text x="165" y="169" fontSize="10" fontWeight="700" fill="#FF4F00">
              {current.toFixed(1)}A
            </text>
          </svg>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span>Potential Difference (V)</span>
                <span>{voltage} V</span>
              </div>
              <input
                type="range"
                min={2}
                max={24}
                step={1}
                value={voltage}
                onChange={(e) => setVoltage(Number(e.target.value))}
                className="w-full accent-[#FF4F00]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span>Resistance (R)</span>
                <span>{resistance} Ω</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                step={1}
                value={resistance}
                onChange={(e) => setResistance(Number(e.target.value))}
                className="w-full accent-[#FF4F00]"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-[#E4E4E7] pt-3 text-center tabular-nums">
              <div className="border border-[#E4E4E7] bg-white p-2">
                <div className="text-[10px] text-[#52525B]">CURRENT</div>
                <div className="text-sm font-bold text-[#FF4F00]">
                  {current.toFixed(2)} A
                </div>
              </div>
              <div className="border border-[#E4E4E7] bg-white p-2">
                <div className="text-[10px] text-[#52525B]">POWER</div>
                <div className="text-sm font-bold">{power.toFixed(1)} W</div>
              </div>
              <div className="border border-[#E4E4E7] bg-white p-2">
                <div className="text-[10px] text-[#52525B]">HEAT (10s)</div>
                <div className="text-sm font-bold">{(power * 10).toFixed(0)} J</div>
              </div>
            </div>
          </div>
        </div>
        {aiDiagramBlock}
      </div>
    );
  }

  if (labType === "optics-lens") {
    const u = -objectDistance;
    const denom = 1 / focalLength + 1 / u;
    const v = Math.abs(denom) < 0.0001 ? Infinity : 1 / denom;
    const magnification = Number.isFinite(v) ? v / u : -10;
    const powerDioptre = (100 / focalLength).toFixed(2);

    // SVG mapping: center = (180, 100), scale = 2.2 px/cm
    const cx = 180;
    const cy = 100;
    const pxScale = 2.2;
    const fPx = focalLength * pxScale;
    const objX = Math.max(20, cx + u * pxScale);
    const objH = 38;
    const clampedV = Number.isFinite(v) ? Math.max(-70, Math.min(70, v)) : 70;
    const imgX = cx + clampedV * pxScale;
    const imgH = Math.max(-65, Math.min(65, objH * magnification));

    return (
      <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4E7] pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
            <Eye className="h-4 w-4 text-[#FF4F00]" />
            <span>Live Convex Lens Ray Diagram (1/f = 1/v − 1/u)</span>
          </div>
          <span className="text-xs font-semibold text-[#FF4F00] tabular-nums">
            Power P = +{powerDioptre} D
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Interactive Ray Diagram SVG */}
          <svg
            viewBox="0 0 360 200"
            className="w-full border border-[#E4E4E7] bg-white"
          >
            {/* Principal Axis */}
            <line x1="0" y1={cy} x2="360" y2={cy} stroke="#D4D4D8" strokeWidth="1" />
            {/* Convex Lens */}
            <ellipse
              cx={cx}
              cy={cy}
              rx="8"
              ry="70"
              fill="#F7F7F8"
              stroke="#111111"
              strokeWidth="2"
            />
            {/* Focal Points */}
            <circle cx={cx - fPx} cy={cy} r="2.5" fill="#111111" />
            <text x={cx - fPx - 4} y={cy + 14} fontSize="10" fill="#52525B">
              F₁
            </text>
            <circle cx={cx + fPx} cy={cy} r="2.5" fill="#111111" />
            <text x={cx + fPx - 4} y={cy + 14} fontSize="10" fill="#52525B">
              F₂
            </text>

            {/* Object Arrow */}
            <line
              x1={objX}
              y1={cy}
              x2={objX}
              y2={cy - objH}
              stroke="#111111"
              strokeWidth="3"
            />
            <text x={objX - 10} y={cy - objH - 6} fontSize="10" fontWeight="700" fill="#111111">
              Obj
            </text>

            {/* Parallel Ray -> through F2 */}
            <line
              x1={objX}
              y1={cy - objH}
              x2={cx}
              y2={cy - objH}
              stroke="#FF4F00"
              strokeWidth="1.5"
            />
            <line
              x1={cx}
              y1={cy - objH}
              x2={imgX}
              y2={cy - imgH}
              stroke="#FF4F00"
              strokeWidth="1.5"
            />
            {/* Ray through Optical Center O */}
            <line
              x1={objX}
              y1={cy - objH}
              x2={imgX}
              y2={cy - imgH}
              stroke="#52525B"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />

            {/* Image Arrow */}
            <line
              x1={imgX}
              y1={cy}
              x2={imgX}
              y2={cy - imgH}
              stroke="#FF4F00"
              strokeWidth="3"
            />
          </svg>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span>Focal Length (f)</span>
                <span>+{focalLength} cm</span>
              </div>
              <input
                type="range"
                min={10}
                max={30}
                step={1}
                value={focalLength}
                onChange={(e) => setFocalLength(Number(e.target.value))}
                className="w-full accent-[#FF4F00]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-medium tabular-nums">
                <span>Object Distance (u)</span>
                <span>−{objectDistance} cm</span>
              </div>
              <input
                type="range"
                min={8}
                max={60}
                step={1}
                value={objectDistance}
                onChange={(e) => setObjectDistance(Number(e.target.value))}
                className="w-full accent-[#FF4F00]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3 border border-[#E4E4E7] bg-white p-3 tabular-nums">
              <div>
                <div className="text-[10px] uppercase text-[#52525B]">Image (v)</div>
                <div className="text-sm font-bold">
                  {Number.isFinite(v) ? `${v.toFixed(1)} cm` : "At Infinity"}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#52525B]">Magnification</div>
                <div className="text-sm font-bold text-[#FF4F00]">
                  {Number.isFinite(v) ? `${magnification.toFixed(2)}×` : "∞"}
                </div>
              </div>
            </div>
          </div>
        </div>
        {aiDiagramBlock}
      </div>
    );
  }

  if (labType === "ph-explorer") {
    const nature =
      ph < 6.8
        ? "Acidic (H⁺ dominant)"
        : ph > 7.2
        ? "Basic / Alkaline (OH⁻ dominant)"
        : "Neutral";
    const example =
      ph < 3
        ? "Gastric Juice / Dilute HCl"
        : ph < 6.5
        ? "Lemon Juice / Acid Rain / Tooth Decay Zone (<5.5)"
        : ph <= 7.5
        ? "Pure Water / Human Blood (~7.4)"
        : ph < 11
        ? "Baking Soda / Antacid (Milk of Magnesia)"
        : "Sodium Hydroxide (NaOH) / Drain Cleaner";

    return (
      <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#E4E4E7] pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
            <FlaskConical className="h-4 w-4 text-[#FF4F00]" />
            Interactive pH Scale &amp; Daily-Life Chemistry
          </div>
          <span className="text-xs font-semibold text-[#111111] tabular-nums">
            pH = {ph.toFixed(1)}
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={14}
          step={0.5}
          value={ph}
          onChange={(e) => setPh(Number(e.target.value))}
          className="w-full accent-[#FF4F00]"
        />
        <div className="mt-2 flex justify-between text-[11px] font-medium text-[#52525B] tabular-nums">
          <span>0 (Strong Acid)</span>
          <span>7 (Neutral)</span>
          <span>14 (Strong Base)</span>
        </div>
        <div className="mt-4 grid gap-3 border border-[#E4E4E7] bg-white p-4 sm:grid-cols-2">
          <div>
            <div className="text-[11px] uppercase text-[#52525B]">Chemical Nature</div>
            <div className="mt-1 text-sm font-semibold text-[#111111]">{nature}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase text-[#52525B]">
              NCERT Real-World Match
            </div>
            <div className="mt-1 text-sm font-medium text-[#FF4F00]">{example}</div>
          </div>
        </div>
        {aiDiagramBlock}
      </div>
    );
  }

  // Trigonometry interactive visualizer for trig chapters, else Topic Matrix + AI Diagram
  const isTrig = chapterId.includes("trigonometry");
  if (isTrig) {
    const rad = (angleDeg * Math.PI) / 180;
    const sinV = Math.sin(rad).toFixed(3);
    const cosV = Math.cos(rad).toFixed(3);
    const tanV = Math.tan(rad).toFixed(3);
    const base = 160;
    const height = Math.round(base * Math.tan(rad));
    const clampedH = Math.min(130, height);

    return (
      <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
        <div className="mb-4 flex items-center justify-between border-b border-[#E4E4E7] pb-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
            <Sliders className="h-4 w-4 text-[#FF4F00]" />
            Live Right-Triangle Trigonometry Visualizer
          </div>
          <span className="text-xs font-bold text-[#FF4F00] tabular-nums">
            θ = {angleDeg}°
          </span>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <svg viewBox="0 0 240 160" className="w-full border border-[#E4E4E7] bg-white">
            <polygon
              points={`30,140 ${30 + base},140 ${30 + base},${140 - clampedH}`}
              fill="#FFF5F0"
              stroke="#111111"
              strokeWidth="2"
            />
            <text x="55" y="132" fontSize="11" fontWeight="700" fill="#FF4F00">
              {angleDeg}°
            </text>
          </svg>
          <div className="space-y-4">
            <input
              type="range"
              min={15}
              max={75}
              value={angleDeg}
              onChange={(e) => setAngleDeg(Number(e.target.value))}
              className="w-full accent-[#FF4F00]"
            />
            <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="border border-[#E4E4E7] bg-white p-2">
                <div className="text-[10px] text-[#52525B]">sin θ</div>
                <div className="text-sm font-bold text-[#FF4F00]">{sinV}</div>
              </div>
              <div className="border border-[#E4E4E7] bg-white p-2">
                <div className="text-[10px] text-[#52525B]">cos θ</div>
                <div className="text-sm font-bold">{cosV}</div>
              </div>
              <div className="border border-[#E4E4E7] bg-white p-2">
                <div className="text-[10px] text-[#52525B]">tan θ</div>
                <div className="text-sm font-bold">{tanV}</div>
              </div>
            </div>
          </div>
        </div>
        {aiDiagramBlock}
      </div>
    );
  }

  return (
    <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
        <RotateCw className="h-4 w-4 text-[#FF4F00]" />
        Active Topic Matrix — {chapterTitle}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {keyTopics.map((topic, i) => (
          <div
            key={topic}
            className="flex items-center gap-3 border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm"
          >
            <span className="text-xs font-semibold text-[#FF4F00] tabular-nums">
              0{i + 1}
            </span>
            <span className="font-medium text-[#111111]">{topic}</span>
          </div>
        ))}
      </div>
      {aiDiagramBlock}
    </div>
  );
}

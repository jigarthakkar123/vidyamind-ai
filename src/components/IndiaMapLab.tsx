"use client";

import { useState } from "react";
import { MapPin, CheckCircle2, HelpCircle } from "lucide-react";

interface MapPoint {
  id: string;
  name: string;
  category: "History (INC & Satyagraha)" | "Geography (Dams & Ports)";
  x: number;
  y: number;
  ncertFact: string;
}

const CBSE_MAP_POINTS: MapPoint[] = [
  {
    id: "amritsar",
    name: "Amritsar (Jallianwala Bagh)",
    category: "History (INC & Satyagraha)",
    x: 112,
    y: 72,
    ncertFact: "Site of the Jallianwala Bagh massacre (13 April 1919) in Punjab.",
  },
  {
    id: "champaran",
    name: "Champaran (Indigo Satyagraha)",
    category: "History (INC & Satyagraha)",
    x: 215,
    y: 122,
    ncertFact: "Bihar: Gandhiji's 1917 movement supporting indigo plantation peasants.",
  },
  {
    id: "ahmedabad",
    name: "Ahmedabad (Cotton Mill)",
    category: "History (INC & Satyagraha)",
    x: 78,
    y: 162,
    ncertFact: "Gujarat: 1918 Satyagraha amongst cotton mill workers.",
  },
  {
    id: "kheda",
    name: "Kheda (Peasant Satyagraha)",
    category: "History (INC & Satyagraha)",
    x: 84,
    y: 174,
    ncertFact: "Gujarat: 1917 Satyagraha demanding revenue relaxation after crop failure.",
  },
  {
    id: "dandi",
    name: "Dandi (Salt March 1930)",
    category: "History (INC & Satyagraha)",
    x: 82,
    y: 190,
    ncertFact: "Coastal Gujarat: End point of the 240-mile Dandi March (Civil Disobedience).",
  },
  {
    id: "nagpur",
    name: "Nagpur (INC Session Dec 1920)",
    category: "History (INC & Satyagraha)",
    x: 156,
    y: 196,
    ncertFact: "Maharashtra: Non-Cooperation programme adopted in December 1920.",
  },
  {
    id: "calcutta",
    name: "Calcutta (INC Session Sep 1920)",
    category: "History (INC & Satyagraha)",
    x: 242,
    y: 174,
    ncertFact: "West Bengal: Special INC session convincing leaders for Non-Cooperation.",
  },
  {
    id: "madras",
    name: "Madras / Chennai (INC 1927)",
    category: "History (INC & Satyagraha)",
    x: 168,
    y: 294,
    ncertFact: "Tamil Nadu: 1927 INC session opposing the Simon Commission.",
  },
  {
    id: "bhakra",
    name: "Bhakra Nangal Dam",
    category: "Geography (Dams & Ports)",
    x: 128,
    y: 78,
    ncertFact: "Sutlej River (Himachal/Punjab border): Major multipurpose hydel project.",
  },
  {
    id: "tehri",
    name: "Tehri Dam",
    category: "Geography (Dams & Ports)",
    x: 148,
    y: 92,
    ncertFact: "Bhagirathi River (Uttarakhand): Highest dam in India.",
  },
  {
    id: "hirakud",
    name: "Hirakud Dam",
    category: "Geography (Dams & Ports)",
    x: 212,
    y: 196,
    ncertFact: "Mahanadi River (Odisha): Longest earthen dam in the world.",
  },
  {
    id: "sardar-sarovar",
    name: "Sardar Sarovar Dam",
    category: "Geography (Dams & Ports)",
    x: 96,
    y: 184,
    ncertFact: "Narmada River (Gujarat): Key irrigation & power project for 4 states.",
  },
  {
    id: "visakhapatnam",
    name: "Visakhapatnam Port",
    category: "Geography (Dams & Ports)",
    x: 198,
    y: 242,
    ncertFact: "Andhra Pradesh: Deepest landlocked and well-protected east-coast port.",
  },
];

export function IndiaMapLab() {
  const [mode, setMode] = useState<"explore" | "quiz">("explore");
  const [selectedId, setSelectedId] = useState<string>("dandi");
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState("");

  const quizTargets = CBSE_MAP_POINTS.slice(0, 5);
  const currentTarget = quizTargets[quizIdx % quizTargets.length];
  const selectedPoint =
    CBSE_MAP_POINTS.find((p) => p.id === selectedId) ?? CBSE_MAP_POINTS[0];

  function handlePinClick(point: MapPoint) {
    setSelectedId(point.id);
    if (mode === "quiz") {
      if (point.id === currentTarget.id) {
        setQuizScore((s) => s + 1);
        setQuizFeedback(`Correct! ${point.name} — ${point.ncertFact}`);
        setQuizIdx((i) => i + 1);
      } else {
        setQuizFeedback(
          `That is ${point.name}. Try locating: ${currentTarget.name}`
        );
      }
    }
  }

  return (
    <div className="border border-[#E4E4E7] bg-[#F7F7F8] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] pb-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
          <MapPin className="h-4 w-4 text-[#FF4F00]" />
          Interactive CBSE India Map Lab (5-Mark Board Map Work)
        </div>
        <div className="flex border border-[#E4E4E7] text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("explore");
              setQuizFeedback("");
            }}
            className={`px-3 py-1 font-semibold ${
              mode === "explore"
                ? "bg-[#111111] text-white"
                : "bg-white text-[#52525B]"
            }`}
          >
            Explore Pins
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("quiz");
              setQuizIdx(0);
              setQuizScore(0);
              setQuizFeedback("");
            }}
            className={`px-3 py-1 font-semibold ${
              mode === "quiz"
                ? "bg-[#FF4F00] text-white"
                : "bg-white text-[#52525B]"
            }`}
          >
            5-Mark Map Quiz
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Simplified Crisp SVG Map of India */}
        <div className="md:col-span-6">
          <svg
            viewBox="0 0 340 360"
            className="w-full border border-[#E4E4E7] bg-white"
          >
            {/* India Silhouette Polygon */}
            <path
              d="M115,25 L145,22 L162,48 L155,75 L178,96 L218,118 L262,115 L292,102 L305,126 L278,150 L256,162 L245,182 L222,202 L200,242 L176,292 L152,340 L132,332 L116,286 L96,238 L82,196 L52,180 L48,150 L74,132 L85,96 L102,65 Z"
              fill="#F7F7F8"
              stroke="#111111"
              strokeWidth="1.5"
            />
            {CBSE_MAP_POINTS.map((p) => {
              const isSelected = p.id === selectedId;
              return (
                <g
                  key={p.id}
                  onClick={() => handlePinClick(p)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isSelected ? 6.5 : 4.5}
                    fill={
                      isSelected
                        ? "#FF4F00"
                        : p.category.startsWith("History")
                        ? "#111111"
                        : "#52525B"
                    }
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                  {mode === "explore" && isSelected && (
                    <text
                      x={p.x + 8}
                      y={p.y + 3}
                      fontSize="9"
                      fontWeight="700"
                      fill="#111111"
                    >
                      {p.name.split(" (")[0]}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Info / Quiz Panel */}
        <div className="flex flex-col justify-between space-y-4 md:col-span-6">
          {mode === "quiz" ? (
            <div className="border border-[#111111] bg-white p-4">
              <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                <span className="flex items-center gap-1.5 text-[#FF4F00]">
                  <HelpCircle className="h-4 w-4" />
                  Locate on Map
                </span>
                <span>Score: {quizScore}</span>
              </div>
              <div className="mt-2 text-base font-bold text-[#111111]">
                {currentTarget.name}
              </div>
              <p className="mt-1 text-xs text-[#52525B]">
                Click the matching pin on the India map.
              </p>
              {quizFeedback && (
                <div className="mt-3 flex items-start gap-2 border-l-2 border-[#FF4F00] bg-[#FFF5F0] p-2.5 text-xs text-[#111111]">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF4F00]" />
                  <span>{quizFeedback}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-[#111111] bg-white p-4">
              <div className="text-[11px] font-bold uppercase text-[#FF4F00]">
                {selectedPoint.category}
              </div>
              <div className="mt-1 text-base font-bold text-[#111111]">
                {selectedPoint.name}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
                {selectedPoint.ncertFact}
              </p>
            </div>
          )}

          <div className="grid max-h-44 grid-cols-2 gap-1.5 overflow-y-auto">
            {CBSE_MAP_POINTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePinClick(p)}
                className={`border px-2.5 py-1.5 text-left text-[11px] font-medium ${
                  selectedId === p.id
                    ? "border-[#FF4F00] bg-[#FFF5F0] font-semibold text-[#111111]"
                    : "border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#111111]"
                }`}
              >
                {p.name.split(" (")[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

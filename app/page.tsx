"use client";

import { useEffect, useMemo, useState } from "react";
import { Moon, Play, RotateCcw, Settings, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type ZoneKey = "top" | "right" | "bottom" | "left";

type Point = {
  x: number;
  y: number;
};

const defaultLabels: Record<ZoneKey, string> = {
  top: "Энергия, духовное",
  right: "Мышление, концентрация",
  bottom: "Материя, плод",
  left: "Тело, оболочка",
};

const zoneTitles: Record<ZoneKey, string> = {
  top: "Верх",
  right: "Право",
  bottom: "Низ",
  left: "Лево",
};

const zoneColors: Record<ZoneKey, string> = {
  top: "#8b5cf6",
  right: "#06b6d4",
  bottom: "#f59e0b",
  left: "#ec4899",
};

const storageKey = "mystic-dial-settings";
const center = { x: 150, y: 150 };
const radius = 104;
const samplesPerEdge = 34;
const dialNumbers = Array.from({ length: 12 }, (_, index) => index + 1);

function getDialNumber(value: number) {
  return value === 0 ? 12 : value;
}

function getDigitPoint(digit: number): Point {
  const angle = 90 - (getDialNumber(digit) % 12) * 30;
  const radians = (angle * Math.PI) / 180;

  return {
    x: center.x + Math.cos(radians) * radius,
    y: center.y - Math.sin(radians) * radius,
  };
}

function getZone(point: Point): ZoneKey {
  const dx = point.x - center.x;
  const dy = point.y - center.y;

  if (Math.abs(dy) >= Math.abs(dx)) {
    return dy < 0 ? "top" : "bottom";
  }

  return dx > 0 ? "right" : "left";
}

function interpolate(a: Point, b: Point, step: number) {
  return {
    x: a.x + (b.x - a.x) * step,
    y: a.y + (b.y - a.y) * step,
  };
}

function analyzeFigure(points: Point[]) {
  const counts: Record<ZoneKey, number> = { top: 0, right: 0, bottom: 0, left: 0 };

  points.forEach((point) => {
    counts[getZone(point)] += 3;
  });

  points.forEach((point, index) => {
    const nextPoint = points[(index + 1) % points.length];

    for (let sample = 1; sample <= samplesPerEdge; sample += 1) {
      const sampledPoint = interpolate(point, nextPoint, sample / samplesPerEdge);
      counts[getZone(sampledPoint)] += 1;
    }
  });

  const dominantZone = (Object.keys(counts) as ZoneKey[]).reduce((bestZone, zone) =>
    counts[zone] > counts[bestZone] ? zone : bestZone,
  "top");

  const total = Object.values(counts).reduce((sum, value) => sum + value, 0);

  return {
    counts,
    dominantZone,
    percent: Math.round((counts[dominantZone] / total) * 100),
  };
}

function getPath(points: Point[]) {
  if (points.length === 0) {
    return "";
  }

  return `${points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ")} Z`;
}

function normalizeDigits(value: string) {
  return value.replace(/\D/g, "").slice(0, 4);
}

function useSettings() {
  const [labels, setLabels] = useState(defaultLabels);
  const [speed, setSpeed] = useState(1.2);

  useEffect(() => {
    const savedSettings = window.localStorage.getItem(storageKey);

    if (!savedSettings) {
      return;
    }

    try {
      const parsed = JSON.parse(savedSettings) as { labels?: Record<ZoneKey, string>; speed?: number };
      setLabels({ ...defaultLabels, ...parsed.labels });
      setSpeed(typeof parsed.speed === "number" ? parsed.speed : 1.2);
    } catch {
      window.localStorage.removeItem(storageKey);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify({ labels, speed }));
  }, [labels, speed]);

  return { labels, setLabels, speed, setSpeed };
}

export default function HomePage() {
  const { labels, setLabels, speed, setSpeed } = useSettings();
  const [started, setStarted] = useState(false);
  const [digits, setDigits] = useState("347");
  const [drawnSegments, setDrawnSegments] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const activeNumbers = useMemo(() => digits.split("").map((digit) => getDialNumber(Number(digit))), [digits]);
  const points = useMemo(() => activeNumbers.map((digit) => getDigitPoint(digit)), [activeNumbers]);
  const analysis = useMemo(() => (points.length >= 3 ? analyzeFigure(points) : null), [points]);
  const maxSegments = points.length;
  const canDraw = points.length >= 3;
  const visiblePoints = points.slice(0, Math.min(drawnSegments + 1, points.length));
  const partialPath = getPath(drawnSegments >= maxSegments ? points : visiblePoints);

  useEffect(() => {
    if (!isAnimating || !canDraw) {
      return;
    }

    setDrawnSegments(0);
    const intervalMs = Math.max(180, 1500 / speed);
    let nextSegment = 0;
    const timer = window.setInterval(() => {
      nextSegment += 1;
      setDrawnSegments(nextSegment);

      if (nextSegment >= maxSegments) {
        window.clearInterval(timer);
        setIsAnimating(false);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [canDraw, isAnimating, maxSegments, speed]);

  const startAnimation = () => {
    if (!canDraw) {
      return;
    }

    setIsAnimating(true);
  };

  const resetSettings = () => {
    setLabels(defaultLabels);
    setSpeed(1.2);
  };

  if (!started) {
    return (
      <main className="relative flex min-h-screen overflow-hidden bg-[#fff8ed] text-[#332615]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(236,72,153,0.18),transparent_28%),radial-gradient(circle_at_80%_10%,rgba(139,92,246,0.18),transparent_26%),radial-gradient(circle_at_55%_78%,rgba(245,158,11,0.2),transparent_32%)]" />
        <div className="absolute left-1/2 top-16 h-72 w-72 -translate-x-1/2 rounded-full border border-[#d6b982]/50 bg-white/35 shadow-[0_0_80px_rgba(245,158,11,0.22)]" />
        <section className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-white/70 shadow-xl shadow-amber-200/50 ring-1 ring-amber-200">
            <Moon className="h-10 w-10 text-violet-600" />
          </div>
          <p className="mb-4 rounded-full border border-amber-200 bg-white/65 px-4 py-2 text-sm font-medium text-amber-800 shadow-sm">
            Эзотерический циферблат форм
          </p>
          <h1 className="max-w-3xl text-5xl font-semibold tracking-tight text-[#2f2417] sm:text-7xl">
            Постройте знак из цифр и найдите его ведущую зону
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#76634b]">
            Введите 3 или 4 цифры, соедините их на циферблате в треугольник или квадрат и получите трактовку по преобладающей области.
          </p>
          <Button
            className="mt-10 h-14 rounded-full bg-violet-600 px-8 text-base font-semibold text-white shadow-xl shadow-violet-300/50 hover:bg-violet-700"
            onClick={() => setStarted(true)}
          >
            Открыть циферблат
            <Sparkles className="ml-2 h-5 w-5" />
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fff8ed] px-4 py-6 text-[#332615] sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-[2rem] border border-amber-200/70 bg-white/60 p-4 shadow-2xl shadow-amber-200/30 backdrop-blur sm:p-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-violet-700">Циферблат</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">Фигура по цифрам</h2>
            </div>
            <div className="flex gap-2">
              <Input
                aria-label="Введите 3 или 4 цифры"
                className="h-12 w-36 rounded-full border-amber-200 bg-white/85 text-center text-2xl font-semibold tracking-[0.25em] text-violet-700 shadow-sm"
                inputMode="numeric"
                maxLength={4}
                value={digits}
                onChange={(event) => {
                  setDigits(normalizeDigits(event.target.value));
                  setDrawnSegments(0);
                }}
              />
              <Button
                className="h-12 rounded-full bg-cyan-500 px-5 font-semibold text-white hover:bg-cyan-600"
                disabled={!canDraw || isAnimating}
                onClick={startAnimation}
              >
                <Play className="mr-2 h-4 w-4" />
                Запуск
              </Button>
            </div>
          </div>

          <div className="relative mx-auto aspect-square max-w-[680px] rounded-full bg-[#fff2d9] p-3 shadow-inner shadow-amber-300/30 ring-1 ring-amber-200">
            <svg className="h-full w-full overflow-visible" viewBox="0 0 300 300" role="img" aria-label="Циферблат с зонами и фигурой">
              <defs>
                <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <path d="M150 150 L0 0 L300 0 Z" fill="#ede9fe" opacity="0.85" />
              <path d="M150 150 L300 0 L300 300 Z" fill="#cffafe" opacity="0.85" />
              <path d="M150 150 L300 300 L0 300 Z" fill="#fef3c7" opacity="0.9" />
              <path d="M150 150 L0 300 L0 0 Z" fill="#fce7f3" opacity="0.85" />

              {(["top", "right", "bottom", "left"] as ZoneKey[]).map((zone) => (
                <circle
                  key={zone}
                  cx={zone === "right" ? 248 : zone === "left" ? 52 : 150}
                  cy={zone === "bottom" ? 248 : zone === "top" ? 52 : 150}
                  r="4"
                  fill={zoneColors[zone]}
                />
              ))}

              <circle cx="150" cy="150" r="120" fill="none" stroke="#d6b982" strokeWidth="2" />
              <circle cx="150" cy="150" r="104" fill="none" stroke="#8b5cf6" strokeDasharray="3 8" strokeLinecap="round" strokeWidth="2" />
              <line x1="150" x2="150" y1="20" y2="280" stroke="#d6b982" strokeWidth="1.5" />
              <line x1="20" x2="280" y1="150" y2="150" stroke="#d6b982" strokeWidth="1.5" />

              {dialNumbers.map((digit) => {
                const point = getDigitPoint(digit);
                const labelPoint = getDigitPoint(digit);
                const isActive = activeNumbers.includes(digit);

                return (
                  <g key={digit}>
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={isActive ? 13 : 10}
                      fill={isActive ? "#06b6d4" : "#fffaf0"}
                      stroke={isActive ? "#0891b2" : "#d6b982"}
                      strokeWidth="2"
                    />
                    <text
                      x={labelPoint.x}
                      y={labelPoint.y + 4}
                      fill={isActive ? "#ffffff" : "#5f4b32"}
                      fontSize="12"
                      fontWeight="700"
                      textAnchor="middle"
                    >
                      {digit}
                    </text>
                  </g>
                );
              })}

              {canDraw && drawnSegments > 0 ? (
                <path
                  d={partialPath}
                  fill={drawnSegments >= maxSegments ? "rgba(139,92,246,0.22)" : "none"}
                  filter="url(#glow)"
                  stroke="#ec4899"
                  strokeLinejoin="round"
                  strokeWidth="5"
                />
              ) : null}

              {points.map((point, index) => (
                <circle
                  key={`${point.x}-${point.y}-${index}`}
                  cx={point.x}
                  cy={point.y}
                  r="5"
                  fill="#f59e0b"
                  opacity={drawnSegments > 0 ? 1 : 0.45}
                />
              ))}

              <text x="150" y="34" fill="#6d28d9" fontSize="10" fontWeight="700" textAnchor="middle">
                {labels.top}
              </text>
              <text x="266" y="153" fill="#0e7490" fontSize="10" fontWeight="700" textAnchor="middle" transform="rotate(90 266 153)">
                {labels.right}
              </text>
              <text x="150" y="271" fill="#b45309" fontSize="10" fontWeight="700" textAnchor="middle">
                {labels.bottom}
              </text>
              <text x="34" y="153" fill="#be185d" fontSize="10" fontWeight="700" textAnchor="middle" transform="rotate(-90 34 153)">
                {labels.left}
              </text>
            </svg>
          </div>
        </section>

        <aside className="space-y-6">
          <Card className="border-amber-200/80 bg-white/70 shadow-xl shadow-amber-200/20 backdrop-blur">
            <CardContent className="p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-amber-700">Результат</p>
              {analysis ? (
                <div className="mt-4">
                  <div className="mb-4 inline-flex rounded-full px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: zoneColors[analysis.dominantZone] }}>
                    {zoneTitles[analysis.dominantZone]} · {analysis.percent}%
                  </div>
                  <h3 className="text-3xl font-semibold leading-tight">{labels[analysis.dominantZone]}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#76634b]">
                    Зона определяется по тому, где проходит большая часть сторон и вершин построенной фигуры.
                  </p>
                  <div className="mt-5 space-y-3">
                    {(["top", "right", "bottom", "left"] as ZoneKey[]).map((zone) => (
                      <div key={zone}>
                        <div className="mb-1 flex justify-between text-xs font-medium text-[#76634b]">
                          <span>{zoneTitles[zone]}</span>
                          <span>{analysis.counts[zone]}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-amber-100">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(analysis.counts[zone] / Math.max(...Object.values(analysis.counts))) * 100}%`,
                              backgroundColor: zoneColors[zone],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm leading-6 text-[#76634b]">Введите 3 или 4 цифры, чтобы получить треугольник или квадрат.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-amber-200/80 bg-white/70 shadow-xl shadow-amber-200/20 backdrop-blur">
            <CardContent className="p-6">
              <Tabs defaultValue="settings">
                <TabsList className="grid w-full grid-cols-2 rounded-full bg-amber-100/70 p-1">
                  <TabsTrigger value="settings" className="rounded-full">
                    <Settings className="mr-2 h-4 w-4" />
                    Настройки
                  </TabsTrigger>
                  <TabsTrigger value="help" className="rounded-full">Правила</TabsTrigger>
                </TabsList>
                <TabsContent value="settings" className="mt-5 space-y-5">
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <Label className="text-sm font-semibold">Скорость анимации</Label>
                      <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">{speed.toFixed(1)}×</span>
                    </div>
                    <Slider min={0.5} max={3} step={0.1} value={[speed]} onValueChange={([value]) => setSpeed(value)} />
                  </div>

                  <div className="space-y-3">
                    {(["top", "right", "bottom", "left"] as ZoneKey[]).map((zone) => (
                      <div key={zone} className="space-y-1.5">
                        <Label className="text-xs font-semibold text-[#76634b]">{zoneTitles[zone]}</Label>
                        <Input
                          className={cn("rounded-2xl border-amber-200 bg-white/80", zone === analysis?.dominantZone && "ring-2 ring-violet-200")}
                          value={labels[zone]}
                          onChange={(event) => setLabels((currentLabels) => ({ ...currentLabels, [zone]: event.target.value }))}
                        />
                      </div>
                    ))}
                  </div>

                  <Button variant="outline" className="w-full rounded-full border-amber-200 bg-white/70" onClick={resetSettings}>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Вернуть стартовые подписи
                  </Button>
                </TabsContent>
                <TabsContent value="help" className="mt-5 text-sm leading-6 text-[#76634b]">
                  <p>Можно вводить любые 3 или 4 цифры. Цифра 0 трактуется как верхняя точка 12. Повторяющиеся цифры допустимы, но выразительнее работают разные точки циферблата.</p>
                  <p className="mt-3">После запуска приложение последовательно соединяет цифры и замыкает фигуру, затем подсвечивает преобладающую зону.</p>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  );
}

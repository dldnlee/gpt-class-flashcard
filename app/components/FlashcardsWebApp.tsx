import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Shuffle,
  RotateCcw,
} from "lucide-react";

/**
 * Interactive Flashcards Web App (single-file React component)
 * Features:
 * - Flip card (tap/click/space)
 * - Shuffle / Next / Prev
 * - Quick grade (Again / Hard / Good / Easy) -> simple spaced scheduling
 * - Deck editor (paste JSON)
 * - Filter by search + tags
 * - Progress + stats
 * - Persists to localStorage
 * - Keyboard shortcuts
 */

// -------------------- Types --------------------
type Flashcard = {
  id: string;
  q: string;
  a: string;
  tags?: string[];
  // scheduling
  due?: number; // epoch ms
  intervalDays?: number;
  ease?: number; // ~2.5 typical
  lapses?: number;
  reps?: number;
};

type Deck = {
  name: string;
  version: number;
  cards: Flashcard[];
};

// -------------------- Defaults --------------------
const DEFAULT_DECK: Deck = {
  name: "AI Exam Flashcards (Ch2–10)",
  version: 1,
  cards: [
  {
    "id": "assign-basic",
    "q": "R에서 값을 변수에 저장할 때 사용하는 대표적인 대입 연산자는 무엇인가?",
    "a": "<- 연산자가 가장 표준적으로 사용되며, = 과 -> 도 사용할 수 있다.",
    "tags": ["r-basics", "assignment"]
  },
  {
    "id": "data-type-check",
    "q": "객체의 데이터 타입이 숫자형인지 확인하는 함수는 무엇인가?",
    "a": "is.numeric() 함수를 사용한다.",
    "tags": ["data-type"]
  },
  {
    "id": "integer-check",
    "q": "객체가 정수형인지 확인하는 함수는 무엇인가?",
    "a": "is.integer() 함수를 사용한다.",
    "tags": ["data-type"]
  },
  {
    "id": "character-check",
    "q": "객체가 문자형인지 확인하는 함수는 무엇인가?",
    "a": "is.character() 함수를 사용한다.",
    "tags": ["data-type"]
  },
  {
    "id": "na-check",
    "q": "값이 결측치(NA)인지 확인하는 함수는 무엇인가?",
    "a": "is.na() 함수를 사용한다.",
    "tags": ["missing-value"]
  },
  {
    "id": "vector-definition",
    "q": "R에서 벡터(vector)란 무엇인가?",
    "a": "같은 데이터 타입의 여러 값을 하나의 객체로 저장하는 자료 구조이다.",
    "tags": ["vector"]
  },
  {
    "id": "c-function",
    "q": "여러 값을 하나의 벡터로 결합할 때 사용하는 함수는 무엇인가?",
    "a": "c() 함수이다.",
    "tags": ["vector"]
  },
  {
    "id": "seq-function",
    "q": "연속적인 숫자 벡터를 생성할 때 사용하는 함수는 무엇인가?",
    "a": "seq() 함수이다.",
    "tags": ["vector"]
  },
  {
    "id": "rep-function",
    "q": "벡터의 값을 반복하여 생성할 때 사용하는 함수는 무엇인가?",
    "a": "rep() 함수이다.",
    "tags": ["vector"]
  },
  {
    "id": "vector-length",
    "q": "벡터의 길이를 확인하는 함수는 무엇인가?",
    "a": "length() 함수이다.",
    "tags": ["vector"]
  },
  {
    "id": "vector-indexing",
    "q": "벡터에서 특정 위치의 요소를 선택하는 방법은 무엇인가?",
    "a": "대괄호 []를 사용하여 인덱싱한다.",
    "tags": ["vector"]
  },
  {
    "id": "logical-indexing",
    "q": "논리 벡터(TRUE/FALSE)를 이용한 인덱싱의 장점은 무엇인가?",
    "a": "조건에 맞는 요소만 직관적으로 선택할 수 있다.",
    "tags": ["vector"]
  },
  {
    "id": "vector-arithmetic",
    "q": "R에서 벡터 연산의 특징은 무엇인가?",
    "a": "요소별 연산이 자동으로 수행된다.",
    "tags": ["vector"]
  },
  {
    "id": "any-function",
    "q": "벡터 내에서 하나라도 조건을 만족하는지 확인하는 함수는 무엇인가?",
    "a": "any() 함수이다.",
    "tags": ["logical"]
  },
  {
    "id": "all-function",
    "q": "벡터 내의 모든 값이 조건을 만족하는지 확인하는 함수는 무엇인가?",
    "a": "all() 함수이다.",
    "tags": ["logical"]
  },
  {
    "id": "head-function",
    "q": "데이터의 앞부분 일부를 확인할 때 사용하는 함수는 무엇인가?",
    "a": "head() 함수이다.",
    "tags": ["data-inspection"]
  },
  {
    "id": "tail-function",
    "q": "데이터의 마지막 부분 일부를 확인할 때 사용하는 함수는 무엇인가?",
    "a": "tail() 함수이다.",
    "tags": ["data-inspection"]
  },
  {
    "id": "union-function",
    "q": "두 벡터의 합집합을 구하는 함수는 무엇인가?",
    "a": "union() 함수이다.",
    "tags": ["set"]
  },
  {
    "id": "intersect-function",
    "q": "두 벡터의 교집합을 구하는 함수는 무엇인가?",
    "a": "intersect() 함수이다.",
    "tags": ["set"]
  },
  {
    "id": "setdiff-function",
    "q": "한 벡터에만 존재하는 요소를 구하는 함수는 무엇인가?",
    "a": "setdiff() 함수이다.",
    "tags": ["set"]
  },
  {
    "id": "matrix-definition",
    "q": "R에서 행렬(matrix)이란 무엇인가?",
    "a": "같은 데이터 타입으로 이루어진 2차원 배열이다.",
    "tags": ["matrix"]
  },
  {
    "id": "matrix-function",
    "q": "행렬을 생성할 때 사용하는 기본 함수는 무엇인가?",
    "a": "matrix() 함수이다.",
    "tags": ["matrix"]
  },
  {
    "id": "cbind-function",
    "q": "열 단위로 데이터를 결합하는 함수는 무엇인가?",
    "a": "cbind() 함수이다.",
    "tags": ["matrix"]
  },
  {
    "id": "rbind-function",
    "q": "행 단위로 데이터를 결합하는 함수는 무엇인가?",
    "a": "rbind() 함수이다.",
    "tags": ["matrix"]
  },
  {
    "id": "transpose-function",
    "q": "행렬의 행과 열을 바꾸는 함수는 무엇인가?",
    "a": "t() 함수이다.",
    "tags": ["matrix"]
  },
  {
    "id": "determinant",
    "q": "행렬의 행렬식을 계산하는 함수는 무엇인가?",
    "a": "det() 함수이다.",
    "tags": ["matrix"]
  },
  {
    "id": "inverse-matrix",
    "q": "행렬의 역행렬을 구하는 함수는 무엇인가?",
    "a": "solve() 함수이다.",
    "tags": ["matrix"]
  },
  {
    "id": "apply-function",
    "q": "행렬의 행 또는 열 단위로 함수를 적용하는 함수는 무엇인가?",
    "a": "apply() 함수이다.",
    "tags": ["apply"]
  },
  {
    "id": "dim-function",
    "q": "객체의 차원 정보를 확인하는 함수는 무엇인가?",
    "a": "dim() 함수이다.",
    "tags": ["data-inspection"]
  },
  {
    "id": "sample-function",
    "q": "데이터에서 임의 표본을 추출할 때 사용하는 함수는 무엇인가?",
    "a": "sample() 함수이다.",
    "tags": ["sampling"]
  },
  {
    "id": "dataframe-definition",
    "q": "데이터 프레임(data.frame)의 특징은 무엇인가?",
    "a": "서로 다른 데이터 타입을 열 단위로 저장할 수 있는 표 형태의 자료 구조이다.",
    "tags": ["dataframe"]
  },
  {
    "id": "dataframe-create",
    "q": "데이터 프레임을 생성하는 기본 함수는 무엇인가?",
    "a": "data.frame() 함수이다.",
    "tags": ["dataframe"]
  },
  {
    "id": "dollar-access",
    "q": "데이터 프레임의 특정 열에 접근할 때 주로 사용하는 연산자는 무엇인가?",
    "a": "$ 연산자이다.",
    "tags": ["dataframe"]
  },
  {
    "id": "subset-function",
    "q": "조건에 맞는 데이터만 추출할 때 사용하는 함수는 무엇인가?",
    "a": "subset() 함수이다.",
    "tags": ["dataframe"]
  },
  {
    "id": "with-function",
    "q": "데이터 프레임 내부 변수를 직접 사용하는 함수는 무엇인가?",
    "a": "with() 함수이다.",
    "tags": ["dataframe"]
  },
  {
    "id": "attach-detach",
    "q": "데이터 프레임의 열 이름을 변수처럼 사용하게 하는 함수는 무엇인가?",
    "a": "attach()이며, 해제할 때는 detach()를 사용한다.",
    "tags": ["dataframe"]
  },
  {
    "id": "na-omit",
    "q": "결측값이 포함된 행을 제거하는 함수는 무엇인가?",
    "a": "na.omit() 함수이다.",
    "tags": ["missing-value"]
  },
  {
    "id": "merge-function",
    "q": "여러 데이터 프레임을 공통 열 기준으로 병합하는 함수는 무엇인가?",
    "a": "merge() 함수이다.",
    "tags": ["dataframe"]
  },
  {
    "id": "list-definition",
    "q": "리스트(list)의 가장 큰 특징은 무엇인가?",
    "a": "서로 다른 데이터 타입과 길이를 가진 객체를 함께 저장할 수 있다.",
    "tags": ["list"]
  },
  {
    "id": "list-create",
    "q": "리스트를 생성하는 함수는 무엇인가?",
    "a": "list() 함수이다.",
    "tags": ["list"]
  },
  {
    "id": "list-access",
    "q": "리스트 요소에 접근할 때 사용하는 연산자는 무엇인가?",
    "a": "$ 또는 [[ ]]를 사용한다.",
    "tags": ["list"]
  },
  {
    "id": "read-table",
    "q": "텍스트 파일을 데이터 프레임으로 읽어오는 함수는 무엇인가?",
    "a": "read.table() 함수이다.",
    "tags": ["io"]
  },
  {
    "id": "read-csv",
    "q": "CSV 파일을 읽어오는 대표적인 함수는 무엇인가?",
    "a": "read.csv() 함수이다.",
    "tags": ["io"]
  },
  {
    "id": "write-table",
    "q": "데이터 프레임을 파일로 저장하는 함수는 무엇인가?",
    "a": "write.table() 함수이다.",
    "tags": ["io"]
  },
  {
    "id": "order-function",
    "q": "정렬을 위한 인덱스를 반환하는 함수는 무엇인가?",
    "a": "order() 함수이다.",
    "tags": ["sorting"]
  },
  {
    "id": "sort-vs-order",
    "q": "sort()와 order()의 차이점은 무엇인가?",
    "a": "sort()는 정렬된 값을 반환하고, order()는 정렬에 필요한 인덱스를 반환한다.",
    "tags": ["sorting"]
  },
  {
    "id": "unique-function",
    "q": "중복 값을 제거할 때 사용하는 함수는 무엇인가?",
    "a": "unique() 함수이다.",
    "tags": ["vector"]
  },
  {
    "id": "rev-function",
    "q": "벡터의 순서를 반대로 뒤집는 함수는 무엇인가?",
    "a": "rev() 함수이다.",
    "tags": ["vector"]
  },
  {
    "id": "mean-function",
    "q": "평균을 계산하는 함수는 무엇인가?",
    "a": "mean() 함수이다.",
    "tags": ["statistics"]
  },
  {
    "id": "max-function",
    "q": "최댓값을 구하는 함수는 무엇인가?",
    "a": "max() 함수이다.",
    "tags": ["statistics"]
  },
  {
    "id": "min-function",
    "q": "최솟값을 구하는 함수는 무엇인가?",
    "a": "min() 함수이다.",
    "tags": ["statistics"]
  },
  {
    "id": "summary-function",
    "q": "데이터의 기초 통계 요약을 제공하는 함수는 무엇인가?",
    "a": "summary() 함수이다.",
    "tags": ["statistics"]
  },
  {
    "id": "plot-function",
    "q": "베이스 R에서 가장 기본적인 시각화 함수는 무엇인가?",
    "a": "plot() 함수이다.",
    "tags": ["visualization"]
  },
  {
    "id": "hist-function",
    "q": "히스토그램을 그릴 때 사용하는 함수는 무엇인가?",
    "a": "hist() 함수이다.",
    "tags": ["visualization"]
  },
  {
    "id": "boxplot-function",
    "q": "데이터 분포와 이상값을 확인하는 함수는 무엇인가?",
    "a": "boxplot() 함수이다.",
    "tags": ["visualization"]
  },
  {
    "id": "barplot-function",
    "q": "막대그래프를 그리는 함수는 무엇인가?",
    "a": "barplot() 함수이다.",
    "tags": ["visualization"]
  },
  {
    "id": "pie-function",
    "q": "원형 그래프를 그리는 함수는 무엇인가?",
    "a": "pie() 함수이다.",
    "tags": ["visualization"]
  },
  {
    "id": "ggplot-definition",
    "q": "ggplot2 패키지의 핵심 개념은 무엇인가?",
    "a": "데이터와 시각적 요소를 계층적으로 조합하는 문법(grammar of graphics)이다.",
    "tags": ["ggplot2"]
  },
  {
    "id": "geom-point",
    "q": "ggplot2에서 산점도를 그리는 함수는 무엇인가?",
    "a": "geom_point() 함수이다.",
    "tags": ["ggplot2"]
  },
  {
    "id": "geom-line",
    "q": "ggplot2에서 선 그래프를 그리는 함수는 무엇인가?",
    "a": "geom_line() 함수이다.",
    "tags": ["ggplot2"]
  },
  {
    "id": "facet-wrap",
    "q": "ggplot2에서 데이터를 여러 패널로 나누어 시각화하는 함수는 무엇인가?",
    "a": "facet_wrap() 함수이다.",
    "tags": ["ggplot2"]
  },
  {
    "id": "scale-log",
    "q": "ggplot2에서 로그 스케일 축을 적용하는 함수는 무엇인가?",
    "a": "scale_x_log10() 또는 scale_y_log10() 함수이다.",
    "tags": ["ggplot2"]
  }
]
};

// -------------------- Storage --------------------
const LS_KEY = "flashcards.deck.v1";

function nowMs() {
  return Date.now();
}

function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, n));
}


function normalizeCard(c: Flashcard): Flashcard {
  const ease = c.ease ?? 2.5;
  const intervalDays = c.intervalDays ?? 0;
  const due = c.due ?? nowMs();
  const lapses = c.lapses ?? 0;
  const reps = c.reps ?? 0;
  return { ...c, ease, intervalDays, due, lapses, reps };
}

function loadDeck(): Deck {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {
      ...DEFAULT_DECK,
      cards: DEFAULT_DECK.cards.map(normalizeCard),
    };
    const parsed = JSON.parse(raw) as Deck;
    return {
      name: parsed.name || DEFAULT_DECK.name,
      version: parsed.version || 1,
      cards: (parsed.cards || []).map((c) => normalizeCard(c)),
    };
  } catch {
    return {
      ...DEFAULT_DECK,
      cards: DEFAULT_DECK.cards.map(normalizeCard),
    };
  }
}

function saveDeck(deck: Deck) {
  localStorage.setItem(LS_KEY, JSON.stringify(deck));
}

// -------------------- Component --------------------
export default function FlashcardsWebApp() {
  const [deck, setDeck] = useState<Deck>(() => loadDeck());

  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const shuffleMode = false; // Disabled shuffle mode - use shuffle button instead
  const onlyDue = false; // Disabled to prevent hydration errors
  const search = "";
  const activeTags = useMemo<string[]>(() => [], []);
  const [currentId, setCurrentId] = useState<string | undefined>(undefined);

  const cards = useMemo(() => deck.cards.map(normalizeCard), [deck.cards]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dueCutoff = nowMs();

    return cards.filter((c) => {
      if (onlyDue && (c.due ?? 0) > dueCutoff) return false;
      if (activeTags.length) {
        const ct = new Set((c.tags || []).map((t) => t.toLowerCase()));
        for (const t of activeTags) if (!ct.has(t.toLowerCase())) return false;
      }
      if (!q) return true;
      return c.q.toLowerCase().includes(q) || c.a.toLowerCase().includes(q) || (c.tags || []).some((t) => t.toLowerCase().includes(q));
    });
  }, [cards, search, onlyDue, activeTags]);

  const ordered = useMemo(() => {
    const arr = [...filtered];
    if (shuffleMode) {
      // Stable shuffle using current time bucket to avoid reshuffling on every render
      const seed = Math.floor(nowMs() / (1000 * 60));
      let s = seed;
      const rand = () => {
        // simple LCG
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
      };
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    } else {
      // sort by due then reps
      arr.sort((a, b) => (a.due ?? 0) - (b.due ?? 0) || (a.reps ?? 0) - (b.reps ?? 0));
    }
    return arr;
  }, [filtered, shuffleMode]);

  const currentIndex = useMemo(() => {
    if (!ordered.length) return -1;
    if (currentId) {
      const idx = ordered.findIndex((c) => c.id === currentId);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [ordered, currentId]);

  const current = ordered[currentIndex] ?? null;

  const filteredCount = ordered.length;

  // Persist deck
  useEffect(() => {
    saveDeck(deck);
  }, [deck]);

  // Ensure currentId is set when deck/filters change
  useEffect(() => {
    if (!ordered.length) {
      setCurrentId(undefined);
      return;
    }
    if (!currentId || !ordered.some((c) => c.id === currentId)) {
      setCurrentId(ordered[0].id);
    }
  }, [ordered, currentId]);

  // Navigation functions
  const setCurrentByIndex = useCallback((idx: number) => {
    if (!ordered.length) return;
    const clamped = clamp(idx, 0, ordered.length - 1);
    setCurrentId(ordered[clamped].id);
    setShowAnswer(false);
  }, [ordered]);

  const goNext = useCallback(() => {
    if (currentIndex < 0) return;
    setCurrentByIndex(currentIndex + 1);
  }, [currentIndex, setCurrentByIndex]);

  const goPrev = useCallback(() => {
    if (currentIndex < 0) return;
    setCurrentByIndex(currentIndex - 1);
  }, [currentIndex, setCurrentByIndex]);

  const shuffleToRandom = useCallback(() => {
    if (!ordered.length) return;
    const randomIndex = Math.floor(Math.random() * ordered.length);
    setCurrentId(ordered[randomIndex].id);
    setShowAnswer(false);
  }, [ordered]);

  const resetToFirst = useCallback(() => {
    if (!ordered.length) return;
    setCurrentId(ordered[0].id);
    setShowAnswer(false);
  }, [ordered]);

  const cardTap = () => setShowAnswer((v) => !v);

  // Touch/swipe handling for mobile
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      goNext();
    }
    if (isRightSwipe) {
      goPrev();
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === " " || key === "enter") {
        e.preventDefault();
        setShowAnswer((v) => !v);
      }
      if (key === "arrowright" || key === "j") {
        e.preventDefault();
        goNext();
      }
      if (key === "arrowleft" || key === "k") {
        e.preventDefault();
        goPrev();
      }
      if (key === "s") {
        e.preventDefault();
        shuffleToRandom();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrev, shuffleToRandom]);

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      {/* Header with counter */}
      <div className="p-4 flex items-center justify-between border-b">
        <div className="text-sm font-medium">
          {currentIndex >= 0 ? currentIndex + 1 : 0} / {filteredCount}
        </div>
      </div>

      {/* Main card area - takes up all remaining space */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 gap-6">
        {!current ? (
          <div className="text-center text-muted-foreground">
            No cards available
          </div>
        ) : (
          <div
            className="w-full h-full max-w-2xl max-h-150"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
          >
            <button
              onClick={cardTap}
              className="w-full h-full touch-manipulation"
              aria-label="Tap to reveal answer"
            >
              <Card className="w-full h-full flex flex-col justify-center shadow-lg hover:shadow-xl transition-shadow">
                <CardContent className="p-8">
                  <div className="text-center space-y-8">
                    {/* Question */}
                    <div>
                      <div className="text-xs uppercase tracking-wide text-muted-foreground mb-3">
                        Question
                      </div>
                      <div className="text-xl md:text-2xl font-medium leading-relaxed">
                        {current.q}
                      </div>
                    </div>

                    {/* Answer */}
                    {showAnswer && (
                      <div className="border-t pt-8">
                        <div className="text-xs uppercase tracking-wide text-muted-foreground mb-3">
                          Answer
                        </div>
                        <div className="text-lg md:text-xl leading-relaxed whitespace-pre-wrap">
                          {current.a}
                        </div>
                      </div>
                    )}

                    {/* Tap hint */}
                    {!showAnswer && (
                      <div className="text-sm text-muted-foreground">
                        Tap to reveal answer
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </button>

            {/* Control buttons below card */}
            <div className="mt-6 flex items-center justify-center gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={shuffleToRandom}
                className="h-9 w-9 p-0"
                title="Shuffle to random card"
              >
                <Shuffle className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={resetToFirst}
                className="h-9 w-9 p-0"
                title="Reset to first card"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

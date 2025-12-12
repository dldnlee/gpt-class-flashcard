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
    // Foundations
    {
      id: "onehot-bad",
      q: "Why is one-hot encoding bad?",
      a: "High dimensional, sparse, no semantic similarity, inefficient compute/memory.",
      tags: ["foundations", "embedding"],
    },
    {
      id: "embedding-goal",
      q: "What problem do word embeddings solve?",
      a: "They represent words as dense vectors that capture semantic meaning and similarity.",
      tags: ["embedding"],
    },
    {
      id: "distributional-hypothesis",
      q: "Distributional hypothesis?",
      a: "Words that occur in similar contexts tend to have similar meanings.",
      tags: ["embedding"],
    },

    // Word2Vec
    {
      id: "cbow-vs-skipgram",
      q: "CBOW vs Skip-gram?",
      a: "CBOW: context → target (fast, good for frequent words). Skip-gram: target → context (better for rare words).",
      tags: ["word2vec", "embedding"],
    },
    {
      id: "negative-sampling-why",
      q: "Why negative sampling?",
      a: "Avoid full softmax over the vocabulary by training against a few negative examples → faster training.",
      tags: ["word2vec"],
    },

    // Sequential models
    {
      id: "rnn-equation",
      q: "Core RNN equation?",
      a: "h_t = f(Wx_t + Uh_{t-1}) (optionally plus bias).",
      tags: ["rnn"],
    },
    {
      id: "rnn-weakness",
      q: "Main RNN weakness?",
      a: "Vanishing gradients; struggles with long-term dependencies.",
      tags: ["rnn"],
    },
    {
      id: "lstm-fix",
      q: "How does LSTM fix RNN?",
      a: "Gates (forget/input/output) control memory flow, improving long-term dependency learning.",
      tags: ["lstm"],
    },

    // Seq2Seq
    {
      id: "seq2seq-def",
      q: "What is Seq2Seq?",
      a: "Encoder processes input sequence; decoder generates output sequence (often for translation).",
      tags: ["seq2seq"],
    },
    {
      id: "seq2seq-bottleneck",
      q: "Main limitation of vanilla Seq2Seq?",
      a: "Fixed-length context bottleneck (single vector must encode entire source).",
      tags: ["seq2seq"],
    },

    // Attention
    {
      id: "attention-solves",
      q: "What problem does attention solve?",
      a: "Lets the model focus on relevant tokens dynamically; removes fixed-vector bottleneck and improves alignment.",
      tags: ["attention"],
    },

    // Transformer
    {
      id: "transformer-core-idea",
      q: "Core idea of Transformer?",
      a: "Only attention (no recurrence); enables parallel training and strong long-range dependency modeling.",
      tags: ["transformer"],
    },
    {
      id: "self-attn-formula",
      q: "Self-attention formula?",
      a: "Attention(Q,K,V)=softmax((QK^T)/sqrt(d_k))V",
      tags: ["transformer", "formula"],
    },
    {
      id: "scale-sqrt-dk",
      q: "Why divide by sqrt(d_k) in attention?",
      a: "To prevent softmax saturation and stabilize gradients.",
      tags: ["transformer"],
    },
    {
      id: "positional-encoding-why",
      q: "Why positional encoding is needed?",
      a: "Transformer doesn’t process tokens sequentially, so position info must be injected explicitly.",
      tags: ["transformer"],
    },
    {
      id: "rnn-vs-transformer",
      q: "Main advantage of Transformer over RNN?",
      a: "Parallelization + better long-range dependencies (no recurrence bottleneck).",
      tags: ["transformer", "compare"],
    },

    // GPT
    {
      id: "gpt-arch",
      q: "GPT architecture type?",
      a: "Decoder-only Transformer with masked self-attention.",
      tags: ["gpt"],
    },
    {
      id: "gpt-objective",
      q: "GPT objective?",
      a: "Autoregressive next-token prediction: P(w_t | w_{<t}).",
      tags: ["gpt"],
    },
    {
      id: "gpt-masking",
      q: "Why masked self-attention in GPT?",
      a: "To prevent attending to future tokens during generation.",
      tags: ["gpt"],
    },
    {
      id: "gpt-strength",
      q: "GPT strength?",
      a: "Text generation.",
      tags: ["gpt"],
    },
    {
      id: "gpt-weakness",
      q: "GPT weakness?",
      a: "No bidirectional context (left-to-right only).",
      tags: ["gpt"],
    },

    // BERT
    {
      id: "bert-arch",
      q: "BERT architecture type?",
      a: "Encoder-only Transformer.",
      tags: ["bert"],
    },
    {
      id: "bert-why-bidir",
      q: "Why is BERT bidirectional?",
      a: "It uses full left and right context during pre-training (via masking).",
      tags: ["bert"],
    },
    {
      id: "bert-pretrain",
      q: "BERT pretraining tasks?",
      a: "Masked Language Modeling (MLM) + Next Sentence Prediction (NSP).",
      tags: ["bert"],
    },
    {
      id: "mlm-rate",
      q: "MLM masking ratio and strategy?",
      a: "Mask 15% tokens; for those: 80% [MASK], 10% random token, 10% unchanged.",
      tags: ["bert"],
    },
    {
      id: "cls-purpose",
      q: "Purpose of [CLS] token?",
      a: "Sentence-level representation for classification (e.g., NSP or downstream tasks).",
      tags: ["bert"],
    },
    {
      id: "bert-strength",
      q: "BERT strength?",
      a: "Understanding tasks (classification, NLI, QA, token labeling).",
      tags: ["bert"],
    },
    {
      id: "bert-weakness",
      q: "BERT weakness?",
      a: "Not a natural generative model (not designed for left-to-right generation).",
      tags: ["bert"],
    },

    // GPT-3 / LLMs
    {
      id: "gpt3-shift",
      q: "Paradigm shift introduced by GPT-3?",
      a: "From per-task fine-tuning to prompting / in-context learning.",
      tags: ["gpt3", "llm"],
    },
    {
      id: "icl-definition",
      q: "What is in-context learning?",
      a: "Model performs a task by conditioning on instructions/demonstrations in the prompt at inference time; no weight updates.",
      tags: ["gpt3", "llm"],
    },
    {
      id: "weights-frozen",
      q: "During prompting, are GPT-3 weights updated?",
      a: "No. Weights are frozen; the prompt is the adaptation mechanism.",
      tags: ["gpt3", "llm"],
    },
    {
      id: "scaling-laws",
      q: "What do scaling laws suggest?",
      a: "Performance improves smoothly with model size, dataset size, and compute; bigger models tend to be more sample-efficient.",
      tags: ["gpt3", "llm"],
    },
    {
      id: "gpt3-limits",
      q: "Key limitations of GPT-3 / LLMs?",
      a: "Hallucinations, weak reasoning in some areas, expensive training, limited interpretability.",
      tags: ["gpt3", "llm"],
    },

    // Comparisons
    {
      id: "gpt-vs-bert-1line",
      q: "GPT vs BERT (one line)?",
      a: "GPT: decoder-only autoregressive generation; BERT: encoder-only bidirectional understanding.",
      tags: ["compare"],
    },
    {
      id: "finetune-vs-prompt",
      q: "Fine-tuning vs prompting?",
      a: "Fine-tuning updates weights per task; prompting uses instructions/examples in context with frozen weights.",
      tags: ["compare"],
    },

    {
      id: "attention-definition",
      q: "What is the core idea of attention?",
      a: "Attention allows a model to dynamically focus on the most relevant parts of the input when producing an output.",
      tags: ["attention", "transformer"],
    },
    {
      id: "attention-fixed-bottleneck",
      q: "What major limitation does attention remove in Seq2Seq models?",
      a: "The fixed-length context vector bottleneck in vanilla encoder–decoder architectures.",
      tags: ["attention", "seq2seq"],
    },
    {
      id: "transformer-no-recurrence",
      q: "What architectural component does the Transformer completely remove?",
      a: "Recurrence; the Transformer relies entirely on attention mechanisms.",
      tags: ["transformer"],
    },
    {
      id: "transformer-parallelism",
      q: "Why can Transformers be trained faster than RNNs?",
      a: "They process all tokens in parallel instead of sequentially.",
      tags: ["transformer"],
    },
    {
      id: "multi-head-attention-why",
      q: "Why use multi-head attention instead of a single attention head?",
      a: "Different heads capture different types of relationships and dependencies simultaneously.",
      tags: ["transformer", "attention"],
    },
    {
      id: "positional-encoding-role",
      q: "What information does positional encoding provide?",
      a: "The relative or absolute position of tokens in the input sequence.",
      tags: ["transformer"],
    },
    {
      id: "masked-self-attention",
      q: "What is masked self-attention used for?",
      a: "To prevent a model from accessing future tokens during autoregressive decoding.",
      tags: ["gpt", "transformer"],
    },
    {
      id: "gpt-autoregressive",
      q: "What does autoregressive mean in language modeling?",
      a: "Each token is predicted using only previously generated tokens.",
      tags: ["gpt"],
    },
    {
      id: "bert-bidirectional-benefit",
      q: "Why is bidirectional context important for language understanding?",
      a: "A word’s meaning often depends on both its left and right context.",
      tags: ["bert"],
    },
    {
      id: "mlm-why-needed",
      q: "Why does BERT use masked language modeling instead of left-to-right LM?",
      a: "Left-to-right modeling would break bidirectional context learning.",
      tags: ["bert"],
    },
    {
      id: "nsp-purpose",
      q: "What is the purpose of Next Sentence Prediction (NSP) in BERT?",
      a: "To help the model understand sentence-to-sentence relationships.",
      tags: ["bert"],
    },
    {
      id: "bert-finetuning-advantage",
      q: "Why is BERT fine-tuning efficient for downstream tasks?",
      a: "Only a small task-specific layer is added while the full model is reused.",
      tags: ["bert"],
    },
    {
      id: "gpt3-why-no-finetuning",
      q: "Why does GPT-3 reduce the need for task-specific fine-tuning?",
      a: "It can learn tasks directly from natural language prompts via in-context learning.",
      tags: ["gpt3", "llm"],
    },
    {
      id: "in-context-vs-finetune",
      q: "Key difference between in-context learning and fine-tuning?",
      a: "In-context learning adapts via prompts at inference time; fine-tuning updates model weights.",
      tags: ["gpt3", "llm", "compare"],
    },
    {
      id: "few-shot-better",
      q: "Why does few-shot prompting usually outperform zero-shot prompting?",
      a: "Examples help the model infer the task pattern more accurately.",
      tags: ["gpt3", "llm"],
    },
    {
      id: "llm-emergent-abilities",
      q: "What are emergent abilities in large language models?",
      a: "Capabilities that appear only when models reach sufficient scale, not present in smaller models.",
      tags: ["gpt3", "llm"],
    },
    {
      id: "llm-main-risk",
      q: "What is a major practical risk of large language models?",
      a: "Hallucinating confident but incorrect information.",
      tags: ["llm"],
    },
    {
      id: "bert-vs-gpt-exam",
      q: "Which model is better for text generation: BERT or GPT?",
      a: "GPT, because it is autoregressive and decoder-based.",
      tags: ["compare", "bert", "gpt"],
    },
    {
      id: "bert-vs-gpt-understanding",
      q: "Which model is better for language understanding tasks?",
      a: "BERT, due to its bidirectional encoder architecture.",
      tags: ["compare", "bert", "gpt"],
    },
    // RNN / LSTM deeper
    {
      id: "vanishing-gradient-why",
      q: "Why do RNNs suffer from vanishing gradients?",
      a: "Repeated multiplication of gradients through time causes them to shrink exponentially.",
      tags: ["rnn"],
    },
    {
      id: "lstm-forget-gate",
      q: "What is the role of the forget gate in LSTM?",
      a: "It decides which information from the previous cell state should be discarded.",
      tags: ["lstm"],
    },

    // Seq2Seq / Decoding
    {
      id: "teacher-forcing",
      q: "What is teacher forcing in Seq2Seq training?",
      a: "Using the ground-truth previous token as decoder input during training.",
      tags: ["seq2seq"],
    },
    {
      id: "beam-search",
      q: "Why is beam search better than greedy decoding?",
      a: "It keeps multiple candidate sequences, reducing the risk of locally optimal but globally poor outputs.",
      tags: ["seq2seq"],
    },

    // Attention mechanics
    {
      id: "attention-alignment",
      q: "What does attention alignment refer to?",
      a: "The correspondence between input tokens and output tokens learned via attention weights.",
      tags: ["attention"],
    },
    {
      id: "global-vs-local-attention",
      q: "Global vs local attention?",
      a: "Global attends to all encoder states; local attends to a window for efficiency.",
      tags: ["attention"],
    },

    // Transformer internals
    {
      id: "encoder-decoder-attention",
      q: "What is encoder–decoder attention used for?",
      a: "Allows the decoder to attend to encoder outputs during generation.",
      tags: ["transformer"],
    },
    {
      id: "ffn-positionwise",
      q: "What is a position-wise feed-forward network?",
      a: "A fully connected network applied independently to each token position.",
      tags: ["transformer"],
    },
    {
      id: "layernorm-why",
      q: "Why is layer normalization used in Transformers?",
      a: "To stabilize training and improve gradient flow.",
      tags: ["transformer"],
    },

    // GPT specifics
    {
      id: "gpt-pretraining-data",
      q: "What kind of data is GPT typically pre-trained on?",
      a: "Large-scale unlabeled text corpora such as books, web text, and articles.",
      tags: ["gpt"],
    },
    {
      id: "gpt-context-window",
      q: "What limits GPT's context window?",
      a: "The fixed maximum sequence length defined during training.",
      tags: ["gpt"],
    },

    // BERT specifics
    {
      id: "segment-embeddings",
      q: "What are segment embeddings in BERT used for?",
      a: "To distinguish between sentence A and sentence B in sentence-pair tasks.",
      tags: ["bert"],
    },
    {
      id: "bert-not-autoregressive",
      q: "Why is BERT not autoregressive?",
      a: "It predicts masked tokens using full context rather than predicting next tokens sequentially.",
      tags: ["bert"],
    },

    // GPT-3 / LLM reasoning
    {
      id: "prompt-sensitivity",
      q: "Why are LLMs sensitive to prompt wording?",
      a: "The prompt determines the context pattern the model uses for in-context learning.",
      tags: ["llm"],
    },
    {
      id: "zero-shot-definition",
      q: "What is zero-shot learning in LLMs?",
      a: "Performing a task using only instructions, with no examples provided.",
      tags: ["llm"],
    },
    {
      id: "few-shot-definition",
      q: "What is few-shot learning in LLMs?",
      a: "Performing a task using a small number of examples in the prompt.",
      tags: ["llm"],
    },

    // Scaling / limits
    {
      id: "compute-bottleneck",
      q: "What is a major bottleneck in training large language models?",
      a: "Compute cost and memory requirements scale rapidly with model size.",
      tags: ["llm"],
    },
    {
      id: "llm-not-grounded",
      q: "Why are LLMs said to lack grounding?",
      a: "They learn from text alone without direct interaction with the physical world.",
      tags: ["llm"],
    },

    // Big-picture exam cards
    {
      id: "attention-why-important",
      q: "Why is attention considered a breakthrough in NLP?",
      a: "It enables models to handle long sequences and learn alignments efficiently.",
      tags: ["attention"],
    },
    {
      id: "transformer-why-dominant",
      q: "Why do Transformers dominate modern NLP?",
      a: "They scale well, train efficiently, and model long-range dependencies effectively.",
      tags: ["transformer"],
    },
  ],
};

// -------------------- Storage --------------------
const LS_KEY = "flashcards.deck.v1";
const LS_STATE = "flashcards.state.v1";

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

type PersistedState = {
  currentId?: string;
  showAnswer?: boolean;
  shuffle?: boolean;
  onlyDue?: boolean;
  search?: string;
  activeTags?: string[];
};

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(LS_STATE);
    return raw ? (JSON.parse(raw) as PersistedState) : {};
  } catch {
    return {};
  }
}

function saveState(state: PersistedState) {
  localStorage.setItem(LS_STATE, JSON.stringify(state));
}


// -------------------- Component --------------------
export default function FlashcardsWebApp() {
  const [deck, setDeck] = useState<Deck>(() => loadDeck());

  const persisted = useMemo(() => loadState(), []);

  const [showAnswer, setShowAnswer] = useState<boolean>(persisted.showAnswer ?? false);
  const shuffleMode = false; // Disabled shuffle mode - use shuffle button instead
  const onlyDue = false; // Disabled to prevent hydration errors
  const search = "";
  const activeTags = useMemo<string[]>(() => [], []);
  const [currentId, setCurrentId] = useState<string | undefined>(persisted.currentId);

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

  // Persist state
  useEffect(() => {
    saveState({
      currentId,
      showAnswer,
      shuffle: shuffleMode,
      onlyDue,
      search,
      activeTags,
    });
  }, [currentId, showAnswer, shuffleMode, onlyDue, search, activeTags]);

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
      {/* Header with counter and controls */}
      <div className="p-4 flex items-center justify-between border-b">
        <div className="text-sm font-medium">
          {currentIndex >= 0 ? currentIndex + 1 : 0} / {filteredCount}
        </div>
        <div className="flex items-center gap-2">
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

      {/* Main card area - takes up all remaining space */}
      <div className="flex-1 flex items-center justify-center p-4">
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
          </div>
        )}
      </div>
    </div>
  );
}

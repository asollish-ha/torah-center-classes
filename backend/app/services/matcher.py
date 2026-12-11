"""Merges YouTube and SoundCloud entries that represent the same class.

The same shiur is usually published twice — a video on YouTube and an audio
track on SoundCloud — under titles, dates and lengths that rarely match
exactly:

* the video is titled "Kabbalah Café: Why Souls Descend", the audio just
  "Why Souls Descend" (or "The Two Souls (Tanya)" vs "Demystifying Tanya: The
  Two Souls");
* the audio is often uploaded days or weeks after the video;
* accents, "&" vs "and", and stray "(Audio)" tags differ between platforms.

Matching therefore combines several signals instead of one fuzzy title score,
and pairs entries one-to-one so a single video can never absorb several
different audio tracks (or vice versa):

1. **Title** — compared after stripping accents, punctuation, series names
   and "(audio)"-style tags, with and without a leading "Series:" prefix.
2. **Numbers** — "Lesson 1" must never merge with "Lesson 2", so if both
   titles carry numbers and the sets differ, the pair is rejected.
3. **Duration** — when both lengths are known they must be close (the same
   recording); wildly different lengths veto the match.
4. **Date** — nearer is better, but audio uploaded weeks later still matches
   when the title and duration agree.

Anything that doesn't clear the bar stays as its own entry. Near-misses are
returned in the report so they can be reviewed and the thresholds tuned.
"""
from __future__ import annotations

import logging
import re
import unicodedata
from bisect import bisect_left, bisect_right
from dataclasses import dataclass, field
from datetime import datetime

from rapidfuzz import fuzz

from ..models import ClassItem, SourceType

log = logging.getLogger(__name__)

# --- tunables -------------------------------------------------------------
STRONG_TITLE = 92        # near-identical titles
GOOD_TITLE = 80          # same words once prefixes/series are stripped
CANDIDATE_DAYS = 120     # never compare entries further apart than this
STRONG_DAYS = 60         # strong title + matching length: audio can lag this much
GOOD_DAYS = 30
LEGACY_TITLE = 88        # no duration known on either side: old rule, tighter window
LEGACY_DAYS = 7
DURATION_TOLERANCE_SEC = 150   # always "close" within 2.5 minutes
DURATION_TOLERANCE_PCT = 0.06  # ...or within 6% of the longer one
DURATION_VETO_PCT = 0.25       # more different than this (and > 6 min): not the same class
NEAR_MISS_TITLE = 70

_NOISE_RE = re.compile(
    r"\b(audio|video|full|class|shiur|recording|podcast|mp3|official|live|hd)\b"
    r"(?=[^a-z0-9]*$)|\((?:audio|video|audio only|full class|podcast)\)|\[(?:audio|video)\]",
    re.IGNORECASE,
)
_SPEAKER_TAIL_RE = re.compile(r"\s*[|\-–—]\s*(?:rabbi|rav|dr\.?)\s+[a-z .'\-]+$", re.IGNORECASE)
_PUNCT_RE = re.compile(r"[^\w\s]")
_WS_RE = re.compile(r"\s+")
_NUM_RE = re.compile(r"\d+")
# Hebrew (57xx/58xx) and Gregorian years are labels, not lesson numbers.
_YEAR_RE = re.compile(r"^(?:5[78]\d\d|20\d\d)$")
_PREFIX_SPLIT_RE = re.compile(r"\s*(?::|\s[-–—|]\s)\s*")


def _fold(text: str) -> str:
    """Lowercase, strip accents (Café == Cafe), '&' -> 'and'."""
    text = unicodedata.normalize("NFKD", text)
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    return text.lower().replace("&", " and ").replace("’", "'")


def _squash(text: str) -> str:
    text = _PUNCT_RE.sub(" ", text)
    return _WS_RE.sub(" ", text).strip()


def _clean(title: str) -> str:
    title = _SPEAKER_TAIL_RE.sub("", title)
    title = _NOISE_RE.sub(" ", title)
    return _squash(_fold(title))


@dataclass
class _Prepared:
    item: ClassItem
    forms: list[str]            # candidate normalized titles (full, series-stripped, post-prefix)
    numbers: frozenset[str]
    duration: int | None
    ts: float
    series: frozenset[str]


def _duration(item: ClassItem, kind: SourceType) -> int | None:
    values = [s.duration_sec for s in item.sources if s.type == kind and s.duration_sec]
    return max(values) if values else None


def _prepare(item: ClassItem, kind: SourceType) -> _Prepared:
    cleaned = _clean(item.title)
    forms: list[str] = [cleaned]

    series_norm = {_squash(_fold(s)) for s in item.series if s}
    stripped = cleaned
    for s in sorted(series_norm, key=len, reverse=True):
        if s and s in stripped:
            stripped = _squash(stripped.replace(s, " "))
    if stripped and stripped != cleaned:
        forms.append(stripped)

    # "Series Name: Actual Title" -> "Actual Title"
    raw = _SPEAKER_TAIL_RE.sub("", _NOISE_RE.sub(" ", item.title))
    parts = _PREFIX_SPLIT_RE.split(_fold(raw), maxsplit=1)
    if len(parts) == 2 and len(_squash(parts[1])) >= 4:
        forms.append(_squash(parts[1]))

    forms = [f for f in dict.fromkeys(forms) if f]
    return _Prepared(
        item=item,
        forms=forms or [cleaned],
        # Numbers are compared with the series name removed (it may carry
        # "5787" or "II" on one platform only) and years ignored.
        numbers=frozenset(n for n in _NUM_RE.findall(stripped) if not _YEAR_RE.match(n)),
        duration=_duration(item, kind),
        ts=item.published_at.timestamp() if isinstance(item.published_at, datetime) else 0.0,
        series=frozenset(series_norm),
    )


def _title_score(a: _Prepared, b: _Prepared) -> float:
    best = 0.0
    for fa in a.forms:
        for fb in b.forms:
            score = fuzz.token_sort_ratio(fa, fb)
            # Containment: one title is the other plus extra words ("The Two
            # Souls" vs "The Two Souls Tanya"). Only trust it for 2+ real words.
            short, long_ = (fa, fb) if len(fa) <= len(fb) else (fb, fa)
            if len(short.split()) >= 2 and fuzz.partial_ratio(short, long_) == 100:
                score = max(score, 90.0 if len(short) >= 0.6 * len(long_) else 84.0)
            best = max(best, score)
    return best


def _duration_relation(a: int | None, b: int | None) -> str:
    """'unknown' | 'close' | 'different' | 'far'."""
    if not a or not b:
        return "unknown"
    diff = abs(a - b)
    longer = max(a, b)
    if diff <= DURATION_TOLERANCE_SEC or diff <= longer * DURATION_TOLERANCE_PCT:
        return "close"
    if diff > 360 and diff > longer * DURATION_VETO_PCT:
        return "far"
    return "different"


@dataclass
class _Pair:
    rank: int            # lower is stronger
    title: float
    days: float
    video: int
    audio: int


@dataclass
class MergeReport:
    videos: int = 0
    audios: int = 0
    merged: int = 0
    audio_only: int = 0
    video_only: int = 0
    # Unmatched audio tracks whose best video candidate was almost good enough.
    near_misses: list[dict] = field(default_factory=list)

    def as_dict(self) -> dict:
        return {
            "videos": self.videos, "audios": self.audios, "merged": self.merged,
            "audio_only": self.audio_only, "video_only": self.video_only,
            "near_misses": self.near_misses,
        }


def _classify(v: _Prepared, a: _Prepared) -> _Pair | None:
    days = abs(v.ts - a.ts) / 86400
    if days > CANDIDATE_DAYS:
        return None
    if v.numbers and a.numbers and v.numbers != a.numbers:
        return None
    rel = _duration_relation(v.duration, a.duration)
    if rel == "far":
        return None
    title = _title_score(v, a)
    if title < GOOD_TITLE:
        return None

    rank: int | None = None
    if rel == "close":
        if title >= STRONG_TITLE and days <= STRONG_DAYS:
            rank = 0
        elif title >= GOOD_TITLE and days <= GOOD_DAYS:
            rank = 1
    elif rel == "unknown":
        # Can't compare lengths (e.g. YouTube durations unavailable): fall back
        # to a stricter title + date rule.
        if title >= STRONG_TITLE and days <= GOOD_DAYS:
            rank = 2
        elif title >= LEGACY_TITLE and days <= LEGACY_DAYS:
            rank = 3
    elif rel == "different":
        # Same title, nearby date, but lengths differ noticeably (trimmed audio).
        if title >= 97 and days <= LEGACY_DAYS:
            rank = 4
    if rank is None:
        return None
    return _Pair(rank, title, days, 0, 0)


def merge_classes_with_report(
    youtube_classes: list[ClassItem], soundcloud_classes: list[ClassItem]
) -> tuple[list[ClassItem], MergeReport]:
    videos = [_prepare(c, SourceType.video) for c in youtube_classes]
    audios = [_prepare(c, SourceType.audio) for c in soundcloud_classes]
    report = MergeReport(videos=len(videos), audios=len(audios))

    order = sorted(range(len(videos)), key=lambda i: videos[i].ts)
    stamps = [videos[i].ts for i in order]
    window = CANDIDATE_DAYS * 86400

    pairs: list[_Pair] = []
    best_miss: dict[int, tuple[float, int, float]] = {}
    for ai, a in enumerate(audios):
        lo = bisect_left(stamps, a.ts - window)
        hi = bisect_right(stamps, a.ts + window)
        for pos in range(lo, hi):
            vi = order[pos]
            p = _classify(videos[vi], a)
            if p is not None:
                p.video, p.audio = vi, ai
                pairs.append(p)
            else:
                t = _title_score(videos[vi], a)
                if t >= NEAR_MISS_TITLE and t > best_miss.get(ai, (0, 0, 0))[0]:
                    best_miss[ai] = (t, vi, abs(videos[vi].ts - a.ts) / 86400)

    # Strongest evidence first; nearer in time breaks ties. Each side used once.
    pairs.sort(key=lambda p: (p.rank, -p.title, p.days))
    video_used: set[int] = set()
    audio_used: set[int] = set()
    for p in pairs:
        if p.video in video_used or p.audio in audio_used:
            continue
        video_used.add(p.video)
        audio_used.add(p.audio)
        v, a = videos[p.video].item, audios[p.audio].item
        v.sources.extend(a.sources)
        v.types = sorted(set(v.types) | set(a.types), key=lambda t: t.value)
        v.series = sorted(set(v.series) | set(a.series))
        # Keep the audio entry's id so anything saved/bookmarked under it
        # (favorites, resume position, transcripts) can still be found.
        v.alt_ids = sorted(set(v.alt_ids) | {a.id} | set(a.alt_ids))
        # SoundCloud cover art is the intended site-wide look (confirmed with
        # the owner 2026-07-21); YouTube's frame is only the fallback.
        if a.thumbnail:
            v.thumbnail = a.thumbnail

    merged = [v.item for v in videos]
    for ai, a in enumerate(audios):
        if ai not in audio_used:
            merged.append(a.item)
            if ai in best_miss and len(report.near_misses) < 40:
                t, vi, d = best_miss[ai]
                report.near_misses.append({
                    "audio": a.item.title, "video": videos[vi].item.title,
                    "title_score": round(t), "days_apart": round(d, 1),
                    "audio_seconds": a.duration, "video_seconds": videos[vi].duration,
                })

    report.merged = len(audio_used)
    report.audio_only = len(audios) - len(audio_used)
    report.video_only = len(videos) - len(video_used)
    merged.sort(key=lambda c: c.published_at, reverse=True)
    log.info(
        "Matched %d of %d audio tracks to videos (%d audio-only, %d video-only, %d near-misses).",
        report.merged, report.audios, report.audio_only, report.video_only, len(report.near_misses),
    )
    return merged, report


def merge_classes(youtube_classes: list[ClassItem], soundcloud_classes: list[ClassItem]) -> list[ClassItem]:
    return merge_classes_with_report(youtube_classes, soundcloud_classes)[0]

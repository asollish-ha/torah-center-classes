from __future__ import annotations

import json
import logging
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from .cache import feed_cache
from .config import settings
from .models import Feed, SourceType
from .services.soundcloud import resolve_stream_url

logging.basicConfig(level=logging.INFO)

TRANSCRIPTS_DIR = Path(__file__).parent / "data" / "transcripts"


@asynccontextmanager
async def lifespan(app: FastAPI):
    await feed_cache.refresh()
    feed_cache.start_background_refresh()
    yield
    feed_cache.stop_background_refresh()


app = FastAPI(title="Torah Center Classes API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    feed = feed_cache.feed
    return {
        "status": "ok",
        "youtube_configured": settings.youtube_enabled,
        "soundcloud_configured": settings.soundcloud_enabled,
        "classes_cached": len(feed.classes) if feed else 0,
        "last_refreshed": feed.generated_at if feed else None,
    }


@app.get("/api/classes", response_model=Feed)
def get_classes(
    q: str | None = Query(None, description="Search title/description"),
    type: SourceType | None = Query(None, description="Filter by video or audio"),
    series: str | None = Query(None, description="Filter by series/playlist name"),
    mood: str | None = Query(None, description="Filter by mood tag (see /api/moods)"),
    topic: str | None = Query(None, description="Filter by topic tag (see /api/topics)"),
) -> Feed:
    feed = feed_cache.feed
    if feed is None:
        return Feed(classes=[], series=[], generated_at=None, stale=True)

    classes = feed.classes
    if q:
        needle = q.lower()
        classes = [
            c for c in classes
            if needle in c.title.lower() or needle in c.description.lower()
        ]
    if type:
        classes = [c for c in classes if type in c.types]
    if series:
        classes = [c for c in classes if series in c.series]
    if mood:
        classes = [c for c in classes if mood in c.moods]
    if topic:
        classes = [c for c in classes if topic in c.topics]

    return Feed(
        classes=classes,
        series=feed.series,
        generated_at=feed.generated_at,
        stale=feed.stale,
        errors=feed.errors,
        moods=feed.moods,
        topics=feed.topics,
    )


@app.get("/api/series")
def get_series() -> list[str]:
    feed = feed_cache.feed
    return feed.series if feed else []


@app.get("/api/moods")
def get_moods() -> list[str]:
    feed = feed_cache.feed
    return feed.moods if feed else []


@app.get("/api/topics")
def get_topics() -> list[str]:
    feed = feed_cache.feed
    return feed.topics if feed else []


@app.get("/api/stream/soundcloud/{track_id}")
async def stream_soundcloud(track_id: str) -> RedirectResponse:
    """Redirects to a track's signed, directly-playable CDN stream URL.

    A native <audio> element needs an actual audio file URL (to support
    playbackRate speed control, which the SoundCloud embed widget doesn't
    expose) — the client points its <audio src> at this endpoint instead of
    calling SoundCloud directly, since the signed URL requires a fresh,
    server-side resolution each time and shouldn't be resolved client-side.
    """
    try:
        url = await resolve_stream_url(track_id)
    except RuntimeError as exc:
        raise HTTPException(503, str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(404, str(exc)) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(502, f"SoundCloud request failed: {exc}") from exc
    return RedirectResponse(url, status_code=302)


@app.get("/api/merge-report")
def merge_report() -> dict:
    """How the last refresh paired videos with audio, including the closest
    pairs that were *not* merged — for checking and tuning the matcher."""
    report = feed_cache.last_merge_report
    return report.as_dict() if report else {}


@app.get("/api/classes/{class_id}/transcript")
def get_transcript(class_id: str) -> dict:
    """Serves a caption fixture (timestamped transcript segments) for a class,
    if one has been generated. These are prototype fixtures produced offline
    (MacWhisper transcription) rather than generated on demand, so a missing
    file just means this particular class hasn't been transcribed yet."""
    if "/" in class_id or "\\" in class_id or ".." in class_id:
        raise HTTPException(400, "Invalid class id")
    path = TRANSCRIPTS_DIR / f"{class_id}.json"
    if not path.exists():
        # A transcript recorded under an id that has since been merged into
        # another class (or vice versa) is still the same class's transcript.
        feed = feed_cache.feed
        for c in (feed.classes if feed else []):
            ids = [c.id, *c.alt_ids]
            if class_id in ids:
                for other in ids:
                    candidate = TRANSCRIPTS_DIR / f"{other}.json"
                    if "/" not in other and ".." not in other and candidate.exists():
                        path = candidate
                        break
                break
    if not path.exists():
        raise HTTPException(404, "No transcript available for this class")
    return json.loads(path.read_text())


@app.post("/api/refresh", response_model=Feed)
async def force_refresh() -> Feed:
    """Manual refresh, mainly for local testing — the scheduler already
    refreshes automatically every `REFRESH_INTERVAL_SECONDS`."""
    return await feed_cache.refresh()

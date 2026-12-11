"""SoundCloud integration.

SoundCloud closed public API (v1) registration for new apps years ago, so this
talks to api-v2.soundcloud.com — the same unauthenticated, public endpoint
soundcloud.com's own web player uses to read public tracks/playlists. It only
needs a non-secret `client_id` (see backend/.env.example for how to obtain
one) and only ever touches publicly visible data.
"""
from __future__ import annotations

import logging
import re

import httpx

from ..config import settings
from ..models import ClassItem, SourceRef, SourceType
from .series_names import normalize_series_title

log = logging.getLogger(__name__)

API_BASE = "https://api-v2.soundcloud.com"

# SoundCloud periodically rotates the public client_id baked into its web
# player, which turns every request into a 401. When that happens we pull the
# current one out of soundcloud.com's own JS bundles and keep it in memory (the
# SOUNDCLOUD_CLIENT_ID env var is just the starting value).
_discovered_client_id: str | None = None
_SCRIPT_RE = re.compile(r'<script[^>]+src="(https://a-v2\.sndcdn\.com/assets/[^"]+\.js)"')
_CLIENT_ID_RE = re.compile(r'client_id\s*[:=]\s*"([A-Za-z0-9]{32})"')


def _current_client_id() -> str:
    return _discovered_client_id or settings.soundcloud_client_id


async def _discover_client_id(client: httpx.AsyncClient) -> str | None:
    """Scrapes soundcloud.com for the client_id its web player currently uses."""
    global _discovered_client_id
    try:
        home = await client.get("https://soundcloud.com", follow_redirects=True)
        home.raise_for_status()
        for script_url in reversed(_SCRIPT_RE.findall(home.text)):
            js = await client.get(script_url, follow_redirects=True)
            match = _CLIENT_ID_RE.search(js.text)
            if match:
                _discovered_client_id = match.group(1)
                log.warning("Discovered a fresh SoundCloud client_id automatically.")
                return _discovered_client_id
    except httpx.HTTPError as exc:
        log.error("SoundCloud client_id discovery failed: %s", exc)
    return None


async def _get(client: httpx.AsyncClient, endpoint: str, **params) -> dict:
    # httpx.Client.get(url, params=...) *replaces* any query string already
    # present on `url` instead of merging with it. That's harmless for plain
    # endpoints, but `endpoint` here is often a SoundCloud `next_href` cursor
    # that already carries its own `offset`/`limit` query params — passing
    # those through `params=` would silently strip them, causing SoundCloud
    # to fall back to a tiny default page and re-serve the first page over
    # and over (which then trips the pagination loop guard after ~200
    # tracks instead of walking the full multi-thousand-track catalog).
    # `copy_merge_params` merges instead of overwriting, so both the
    # existing cursor and client_id survive.
    for attempt in (1, 2):
        # A next_href cursor may carry the old client_id; always override it.
        url = httpx.URL(endpoint).copy_remove_param("client_id").copy_merge_params(
            {**params, "client_id": _current_client_id()}
        )
        resp = await client.get(url)
        if resp.status_code in (401, 403) and attempt == 1:
            if await _discover_client_id(client):
                continue
        resp.raise_for_status()
        return resp.json()
    raise RuntimeError("unreachable")


async def _paginate(client: httpx.AsyncClient, endpoint: str, **params) -> list[dict]:
    items: list[dict] = []
    next_url: str | None = endpoint
    next_params = params
    seen_urls: set[str] = set()
    while next_url and next_url not in seen_urls:
        seen_urls.add(next_url)
        data = await _get(client, next_url, **next_params)
        collection = data.get("collection", [])
        if not collection:
            break
        items.extend(collection)
        next_url = data.get("next_href")
        next_params = {}  # next_href already carries the query string
    return items


async def _resolve_user_id(client: httpx.AsyncClient, username: str) -> int:
    data = await _get(
        client, f"{API_BASE}/resolve", url=f"https://soundcloud.com/{username}"
    )
    if data.get("kind") != "user":
        raise ValueError(f"{username!r} did not resolve to a SoundCloud user")
    return data["id"]


def _artwork(track_or_playlist: dict) -> str | None:
    art = track_or_playlist.get("artwork_url")
    if art:
        return art.replace("-large", "-t500x500")
    user_art = (track_or_playlist.get("user") or {}).get("avatar_url")
    return user_art


async def resolve_stream_url(track_id: str) -> str:
    """Resolves a track's actual, playable (and time-limited) CDN stream URL.

    The public embed widget (w.soundcloud.com/player) doesn't expose a
    playback-rate API, so speed control needs a real <audio> element instead
    — which needs an audio file URL, not an iframe. This mirrors what
    soundcloud.com's own web player does: fetch the track's `media.
    transcodings`, then trade the "progressive" transcoding's API URL (which
    itself isn't playable) for the actual signed CloudFront URL.
    """
    if not settings.soundcloud_enabled:
        raise RuntimeError("SoundCloud not configured")
    async with httpx.AsyncClient(timeout=15) as client:
        track = await _get(client, f"{API_BASE}/tracks/{track_id}")
        transcodings = (track.get("media") or {}).get("transcodings", [])
        progressive = next(
            (t for t in transcodings if (t.get("format") or {}).get("protocol") == "progressive"),
            None,
        )
        chosen = progressive or (transcodings[0] if transcodings else None)
        if chosen is None or not chosen.get("url"):
            raise ValueError(f"No stream transcoding available for track {track_id}")
        resolved = await _get(client, chosen["url"])
        stream_url = resolved.get("url")
        if not stream_url:
            raise ValueError(f"SoundCloud did not return a stream URL for track {track_id}")
        return stream_url


async def fetch_soundcloud_classes() -> list[ClassItem]:
    if not settings.soundcloud_enabled:
        log.info("SoundCloud not configured (missing client_id or username) — skipping.")
        return []

    async with httpx.AsyncClient(timeout=30) as client:
        user_id = await _resolve_user_id(client, settings.soundcloud_username)

        tracks = await _paginate(
            client, f"{API_BASE}/users/{user_id}/tracks", limit=200
        )
        playlists = await _paginate(
            client, f"{API_BASE}/users/{user_id}/playlists", limit=200
        )

        track_id_to_series: dict[int, set[str]] = {}
        for playlist in playlists:
            title = normalize_series_title(playlist.get("title", ""))
            playlist_tracks = playlist.get("tracks", [])
            # The playlists listing sometimes truncates the track array —
            # re-fetch the full playlist when that happens.
            if playlist.get("track_count", 0) > len(playlist_tracks):
                try:
                    full = await _get(client, f"{API_BASE}/playlists/{playlist['id']}")
                    playlist_tracks = full.get("tracks", playlist_tracks)
                except httpx.HTTPStatusError as exc:
                    log.warning("Failed to fetch full playlist %s: %s", title, exc)
            for track in playlist_tracks:
                track_id = track.get("id")
                if track_id is not None:
                    track_id_to_series.setdefault(track_id, set()).add(title)

    classes: list[ClassItem] = []
    for track in tracks:
        if track.get("kind") != "track" or track.get("public", True) is False:
            continue
        track_id = track["id"]
        duration_sec = int(track.get("full_duration", track.get("duration", 0)) / 1000)
        series = sorted(track_id_to_series.get(track_id, set()))
        classes.append(
            ClassItem(
                id=f"sc-{track_id}",
                title=track.get("title", "Untitled"),
                description=track.get("description") or "",
                published_at=track.get("created_at") or track.get("display_date"),
                thumbnail=_artwork(track),
                series=series,
                types=[SourceType.audio],
                sources=[
                    SourceRef(
                        type=SourceType.audio,
                        id=str(track_id),
                        url=track.get("permalink_url", ""),
                        embed_url=(
                            "https://w.soundcloud.com/player/?url="
                            f"{track.get('permalink_url', '')}"
                        ),
                        duration_sec=duration_sec,
                        thumbnail=_artwork(track),
                    )
                ],
            )
        )
    return classes

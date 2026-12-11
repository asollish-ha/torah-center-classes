from datetime import datetime, timedelta, timezone

from app.models import ClassItem, SourceRef, SourceType
from app.services.matcher import merge_classes, merge_classes_with_report
from app.services.youtube import parse_iso_duration

BASE = datetime(2026, 12, 1, 18, 0, tzinfo=timezone.utc)


def video(i, title, days=0, secs=None, series=()):
    return ClassItem(
        id=f"yt-{i}", title=title, published_at=BASE + timedelta(days=days), series=list(series),
        types=[SourceType.video],
        sources=[SourceRef(type=SourceType.video, id=str(i), url="u", duration_sec=secs)],
    )


def audio(i, title, days=0, secs=None, series=()):
    return ClassItem(
        id=f"sc-{i}", title=title, published_at=BASE + timedelta(days=days), series=list(series),
        types=[SourceType.audio], thumbnail="art.jpg",
        sources=[SourceRef(type=SourceType.audio, id=str(i), url="u", duration_sec=secs)],
    )


def kinds(items):
    return sorted(tuple(sorted(t.value for t in c.types)) for c in items)


BOTH = ("audio", "video")


def test_series_prefix_on_video_only():
    out = merge_classes(
        [video(1, "Kabbalah Café: Why Souls Descend", 0, 2460, ["Kabbalah Café"])],
        [audio(1, "Why Souls Descend", 3, 2400, ["Kabbalah Café"])],
    )
    assert kinds(out) == [BOTH]
    assert out[0].alt_ids == ["sc-1"] and out[0].thumbnail == "art.jpg"


def test_audio_title_carries_series_in_parentheses():
    out = merge_classes(
        [video(1, "Demystifying Tanya: The Two Souls", 0, 3120, ["Demystifying Tanya"])],
        [audio(1, "The Two Souls (Tanya)", 1, 3100, ["Demystifying Tanya"])],
    )
    assert kinds(out) == [BOTH]


def test_accents_ampersand_and_audio_tag():
    out = merge_classes(
        [video(1, "Kabbalah Cafe: Creation & Redemption", 0, 2700)],
        [audio(1, "Kabbalah Café: Creation and Redemption (Audio)", 2, 2690)],
    )
    assert kinds(out) == [BOTH]


def test_audio_uploaded_weeks_later_still_matches_when_length_agrees():
    out = merge_classes(
        [video(1, "Why Light Begins in the Dark", 0, 2880)],
        [audio(1, "Why Light Begins in the Dark", 24, 2870)],
    )
    assert kinds(out) == [BOTH]


def test_lessons_with_different_numbers_never_merge():
    out = merge_classes(
        [video(1, "Hidden Architecture: Lesson 1", 0, 3300)],
        [audio(1, "Hidden Architecture: Lesson 2", 0, 3300)],
    )
    assert kinds(out) == [("audio",), ("video",)]


def test_same_title_but_very_different_length_is_not_the_same_class():
    out = merge_classes(
        [video(1, "Daily Tanya", 0, 2400)],
        [audio(1, "Daily Tanya", 1, 300)],
    )
    assert kinds(out) == [("audio",), ("video",)]


def test_unrelated_titles_do_not_merge():
    out = merge_classes(
        [video(1, "Vayeishev: The Dreamer and the Well", 0, 2160)],
        [audio(1, "Why Light Begins in the Dark", 0, 2160)],
    )
    assert kinds(out) == [("audio",), ("video",)]


def test_far_apart_dates_do_not_merge_without_strong_evidence():
    out = merge_classes(
        [video(1, "Parsha Shiur", 0, 2000)],
        [audio(1, "Parsha Shiur", 200, 2000)],
    )
    assert kinds(out) == [("audio",), ("video",)]


def test_recurring_title_pairs_each_audio_with_its_own_week():
    vids = [video(1, "Weekly Parsha Shiur", 0, 2400), video(2, "Weekly Parsha Shiur", 7, 2400)]
    auds = [audio(1, "Weekly Parsha Shiur", 8, 2400), audio(2, "Weekly Parsha Shiur", 1, 2400)]
    out = {c.id: c for c in merge_classes(vids, auds)}
    assert len(out) == 2
    assert out["yt-1"].alt_ids == ["sc-2"]
    assert out["yt-2"].alt_ids == ["sc-1"]


def test_one_video_never_absorbs_two_audios():
    out = merge_classes(
        [video(1, "Torah Studies: Vayeishev", 0, 2400)],
        [audio(1, "Torah Studies: Vayeishev", 1, 2400), audio(2, "Vayeishev", 2, 2395)],
    )
    assert kinds(out) == [("audio",), BOTH]


def test_without_durations_falls_back_to_tight_title_and_date():
    near = merge_classes([video(1, "Why Souls Descend", 0)], [audio(1, "Why Souls Descend", 2)])
    far = merge_classes([video(1, "Why Souls Descend", 0)], [audio(1, "Why Souls Descend", 20)])
    assert kinds(near) == [BOTH]
    # Identical title, 20 days apart, lengths unknown: still merges (strong title, <=30d)...
    assert kinds(far) == [BOTH]
    # ...but a merely similar title does not without a length to confirm it.
    weak = merge_classes([video(1, "Why Souls Descend Into Bodies", 0)], [audio(1, "Why Souls Descend", 20)])
    assert kinds(weak) == [("audio",), ("video",)]


def test_report_lists_near_misses():
    _, report = merge_classes_with_report(
        [video(1, "Why Souls Descend Into Bodies", 0, 2400)],
        [audio(1, "Why Souls Descend", 40, 2400)],
    )
    assert report.merged == 0 and report.audio_only == 1
    assert report.near_misses and report.near_misses[0]["audio"] == "Why Souls Descend"


def test_merging_twice_from_pristine_copies_does_not_duplicate_sources():
    v, a = video(1, "Why Souls Descend", 0, 2400), audio(1, "Why Souls Descend", 1, 2400)
    for _ in range(2):
        out = merge_classes([v.model_copy(deep=True)], [a.model_copy(deep=True)])
    assert len(out[0].sources) == 2


def test_iso_duration_parsing():
    assert parse_iso_duration("PT41M8S") == 2468
    assert parse_iso_duration("PT1H2M3S") == 3723
    assert parse_iso_duration("PT45S") == 45
    assert parse_iso_duration("P0D") is None  # live/upcoming
    assert parse_iso_duration(None) is None


def test_numbers_in_series_name_do_not_block_a_match():
    out = merge_classes(
        [video(1, "Torah Studies 5787: Vayeishev #20", 0, 2877, ["Torah Studies 5787"])],
        [audio(1, "Vayeishev #20", 1, 2878, ["Torah Studies 5787"])],
    )
    assert kinds(out) == [BOTH]


def test_years_are_not_treated_as_lesson_numbers():
    out = merge_classes(
        [video(1, "Why Souls Descend 5787", 0, 2400)],
        [audio(1, "Why Souls Descend", 1, 2400)],
    )
    assert kinds(out) == [BOTH]

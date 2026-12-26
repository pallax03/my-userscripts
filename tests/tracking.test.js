import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { watchDecision, shouldAutoTrack, isEpisodeFinished, computeProgressUpdate } from "../src/sync-anilist/domain/tracking.js";

describe("domain/tracking shouldAutoTrack", () => {
  it("tracks next episode at >= 85% or ended, and blocks older episodes", () => {
    assert.equal(shouldAutoTrack({ activeEp: 6, trackedProgress: 5, status: "CURRENT", percent: 85 }), true);
    assert.equal(shouldAutoTrack({ activeEp: 6, trackedProgress: 5, status: "CURRENT", percent: 84, isEnded: false }), false);
    assert.equal(shouldAutoTrack({ activeEp: 6, trackedProgress: 5, status: "CURRENT", percent: 50, isEnded: true }), true);
    assert.equal(shouldAutoTrack({ activeEp: 3, trackedProgress: 5, status: "CURRENT", percent: 95 }), false);
  });

  it("preserves earlier REPEATING episodes, and preserves COMPLETED", () => {
    assert.equal(shouldAutoTrack({ activeEp: 4, trackedProgress: 12, status: "REPEATING", percent: 86 }), false);
    assert.equal(shouldAutoTrack({ activeEp: 1, trackedProgress: 12, status: "COMPLETED", percent: 86 }), false);
    assert.equal(shouldAutoTrack({ activeEp: 5, trackedProgress: 12, status: "COMPLETED", percent: 95 }), false);
  });

  it("auto-adds untracked anime at Ep. 1 >= 85%", () => {
    assert.equal(shouldAutoTrack({ activeEp: 1, trackedProgress: -1, status: null, percent: 85 }), true);
    assert.equal(shouldAutoTrack({ activeEp: 1, trackedProgress: -1, status: null, percent: 30 }), false);
  });

  it("keeps an episode unfinished at 83% during credits", () => {
    assert.equal(isEpisodeFinished({ percent: 83, edStart: 1200, currentTime: 1210 }), false);
  });
});

describe("domain/tracking computeProgressUpdate", () => {
  const today = { year: 2026, month: 11, day: 19 };

  it("sets CURRENT on untracked Ep. 1 and protects completed history", () => {
    const newAnime = computeProgressUpdate({ mediaId: 21, newProgress: 1, totalEp: 24, entry: null, today });
    assert.equal(newAnime.params.status, "CURRENT");
    assert.equal(newAnime.params.progress, 1);
    assert.deepEqual(newAnime.params.startedAt, today);

    const rewatchStart = computeProgressUpdate({
      mediaId: 21,
      newProgress: 1,
      totalEp: 12,
      entry: { status: "COMPLETED", progress: 12, startedAt: { year: 2025, month: 1, day: 1 } },
      today
    });
    assert.equal(rewatchStart, null);
  });

  it("increments repeat count when completing a REPEATING anime", () => {
    const done = computeProgressUpdate({
      mediaId: 21,
      newProgress: 12,
      totalEp: 12,
      entry: { status: "REPEATING", progress: 11, repeat: 1, startedAt: { year: 2025 } },
      today
    });
    assert.equal(done.params.status, "COMPLETED");
    assert.equal(done.params.repeat, 2);
    assert.deepEqual(done.params.completedAt, today);
  });
});

it("requires confirmation for a gap and trusts actual time before rounding", () => {
  assert.equal(shouldAutoTrack({ activeEp: 8, trackedProgress: 5, isEnded: true }), false);
  assert.equal(isEpisodeFinished({ currentTime: 849.3, duration: 1000, percent: 85 }), false);
});

it("uses the same next episode for a resume, a watch link and the airing boundary", () => {
  const entry = { progress: 5, status: "REPEATING" };
  const media = { episodes: 12, nextAiringEpisode: { episode: 7 } };
  const resume = { ep: 6, time: 849.3, duration: 1000, percent: 85 };
  assert.deepEqual(watchDecision(entry,media,{...resume,ep:5},resume), {episode:6,latestAired:6,resume});
  assert.equal(watchDecision({...entry,progress:6},media).episode,null);
});

it("limits writes to their declared intent and preserves rewatch history", () => {
  const entry = {progress:5, status:"REPEATING", repeat:2};
  for (const intent of ["advance","confirmed","buddy"]) {
    assert.equal(computeProgressUpdate({mediaId:21,newProgress:3,entry,intent}),null);
  }
  assert.equal(computeProgressUpdate({mediaId:21,newProgress:3,entry,intent:"correct"}).params.progress,3);
  assert.deepEqual(computeProgressUpdate({mediaId:21,newProgress:0,entry:{...entry,status:"COMPLETED"},intent:"rewatch"}).params,
    {mediaId:21,progress:0,status:"REPEATING"});
});


it("never treats a planned season total as the number of aired episodes", () => {
  const media = {status:"RELEASING",episodes:12,latestAired:5};
  assert.equal(watchDecision({progress:5}, media).episode, null);
  assert.equal(watchDecision({progress:4}, media).episode, 5);
  assert.equal(watchDecision({progress:5}, {...media,status:"FINISHED"}).episode, 6);
});

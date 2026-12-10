import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "../extension/classify.js";

const cases = {
  review: [
    "https://github.com/pingdotgg/t3code/pull/123",
    "https://github.com/pingdotgg/t3code/pull/123/files",
    "https://github.acme.corp/team/app/pull/7",
    "https://gitlab.com/gitlab-org/gitlab/-/merge_requests/42",
    "https://git.acme.fr/group/sub/project/-/merge_requests/9/diffs",
    "https://gitea.com/gitea/tea/pulls/5",
    "https://codeberg.org/forgejo/forgejo/pulls/1000",
    "https://bitbucket.org/team/repo/pull-requests/3",
  ],
  video: [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ",
    "https://m.youtube.com/shorts/abcdefg",
    "https://vimeo.com/123456",
    "https://www.twitch.tv/videos/987654",
    "https://www.tiktok.com/@user/video/7123456789",
    "https://www.dailymotion.com/video/x8abc",
  ],
  tldr: [
    "https://example.com/blog/post",
    "https://github.com/pingdotgg/t3code",
    "https://github.com/pingdotgg/t3code/pulls",
    "https://gitlab.com/gitlab-org/gitlab/-/merge_requests",
    "https://www.youtube.com/",
    "https://www.youtube.com/@channel",
    "https://vimeo.com/about",
    "https://notyoutube.com/watch?v=x",
  ],
};

for (const [mode, urls] of Object.entries(cases))
  for (const u of urls) test(`${mode}: ${u}`, () => assert.equal(classify(u), mode));

test("non-http", () => {
  assert.equal(classify("chrome://extensions"), null);
  assert.equal(classify(undefined), null);
});

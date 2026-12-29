import { test } from "node:test";
import assert from "node:assert/strict";
import { isAllowedExternalUrl } from "./externalUrls.ts";
import { DONATION_URL, GITHUB_URL, STATS_APP_URL } from "../renderer/utils/constants.ts";

test("every link the app opens is allowed", () => {
  for (const url of [STATS_APP_URL, DONATION_URL, GITHUB_URL]) assert.ok(isAllowedExternalUrl(url), url);
});

test("anything outside the list is refused", () => {
  for (const url of [
    "https://example.com/",
    "https://www.basketballstatsapp.com.example.org/",
    "https://www.basketballstatsapp.com@example.org/",
    "http://www.basketballstatsapp.com/",
  ])
    assert.ok(!isAllowedExternalUrl(url), url);
});

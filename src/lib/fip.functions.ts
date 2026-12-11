import { createServerFn } from "@tanstack/react-start";

import { forceRefreshFip, loadFipData } from "./fip.server";

/** Official FIP matches and standings for the Prima Squadra, from the saved copy. */
export const getFipData = createServerFn({ method: "GET" }).handler(async () => loadFipData());

/** Re-reads everything from FIP on request (rate-limited on the server). */
export const refreshFipData = createServerFn({ method: "POST" }).handler(async () => forceRefreshFip());

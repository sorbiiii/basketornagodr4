import { getRouteApi } from "@tanstack/react-router";

const root = getRouteApi("__root__");

/** Official FIP data, loaded once by the root route for every page. */
export const useFip = () => root.useLoaderData();

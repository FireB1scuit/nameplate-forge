export type ToolboxList = {
  hub: { path: string; name: string };
  tools: { id: string; path: string; name: string; line: string; ad: string }[];
};
/** The list the menus show right now: the one from the hub once it has arrived, the baked-in one before. */
export declare let TOOLBOX: ToolboxList;
/** Where the hub publishes the list, next to its page. */
export declare const FEED: string;
/** Checks a list as the hub publishes it; null when it isn't one. */
export declare function readList(feed: unknown): (ToolboxList & { logos: Record<string, string> }) | null;
/** Fetches the hub's list (once per page). Resolves to true when the menus changed. */
export declare function refresh(): Promise<boolean>;

import { useEffect, useState } from 'react';
import { badgeList, iconNames, loadBadges, loadIcons } from '../art/library';

/** True once the big symbol library has loaded. */
export function useIcons() {
  const [ok, set] = useState(iconNames().length > 0);
  useEffect(() => {
    if (!ok) void loadIcons().then(() => set(true));
  }, [ok]);
  return ok;
}
/** True once the faction badges have loaded. */
export function useBadges() {
  const [ok, set] = useState(badgeList().length > 0);
  useEffect(() => {
    if (!ok) void loadBadges().then(() => set(true));
  }, [ok]);
  return ok;
}

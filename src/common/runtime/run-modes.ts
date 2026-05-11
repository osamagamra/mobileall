/**
 * Run-mode helpers for PM2 cluster.
 *
 * Default behavior (backwards compatible):
 * - Single instance (NODE_APP_INSTANCE undefined): run everything.
 * - PM2 cluster (NODE_APP_INSTANCE defined): run background work ONLY on leader
 *   instance (NODE_APP_INSTANCE === '0') to avoid duplicates.
 *
 * Overrides (truthy values: 1/true/yes/on):
 * - Force enable:
 *   - RUN_BACKGROUND / ENABLE_BACKGROUND
 *   - RUN_CRONS / ENABLE_CRONS
 *   - RUN_WATCHERS / ENABLE_WATCHERS
 * - Force disable:
 *   - DISABLE_BACKGROUND
 *   - DISABLE_CRONS
 *   - DISABLE_WATCHERS / DISABLE_CHANGE_STREAMS
 */

const truthy = (v?: string): boolean => {
  if (!v) return false;
  return ['1', 'true', 'yes', 'on'].includes(String(v).trim().toLowerCase());
};

/**
 * Returns true if this process should be considered the singleton leader.
 */
export const isLeaderInstance = (): boolean => {
  // Manual override always wins
  if (
    truthy(process.env.RUN_BACKGROUND) ||
    truthy(process.env.ENABLE_BACKGROUND)
  )
    return true;
  if (truthy(process.env.DISABLE_BACKGROUND)) return false;

  // PM2 sets NODE_APP_INSTANCE per instance (0..N-1)
  const inst = process.env.NODE_APP_INSTANCE;
  if (inst === undefined || inst === null || String(inst).trim() === '') {
    // Not running under PM2 cluster => keep old behavior
    return true;
  }
  return String(inst) === '0';
};

export const shouldRunCronJobs = (): boolean => {
  if (
    truthy(process.env.DISABLE_BACKGROUND) ||
    truthy(process.env.DISABLE_CRONS)
  )
    return false;
  if (truthy(process.env.RUN_CRONS) || truthy(process.env.ENABLE_CRONS))
    return true;
  return isLeaderInstance();
};

export const shouldRunChangeStreamWatchers = (): boolean => {
  if (
    truthy(process.env.DISABLE_BACKGROUND) ||
    truthy(process.env.DISABLE_WATCHERS) ||
    truthy(process.env.DISABLE_CHANGE_STREAMS)
  ) {
    return false;
  }
  if (truthy(process.env.RUN_WATCHERS) || truthy(process.env.ENABLE_WATCHERS))
    return true;
  return isLeaderInstance();
};

/**
 * Small helper for logs/debugging.
 */
export const runtimeInstanceLabel = (): string => {
  const inst = process.env.NODE_APP_INSTANCE;
  const env = process.env.NODE_ENV;
  return `NODE_ENV=${env ?? 'undefined'}, NODE_APP_INSTANCE=${
    inst ?? 'undefined'
  }, pid=${process.pid}`;
};

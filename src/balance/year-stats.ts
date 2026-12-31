import { roundBalance } from './round';

/** Year recap statistics of StreamKit+; older app versions do not have it. */
type YearStatsApi = {
  addBalance: (balance: {
    earned?: number;
    spent?: number;
  }) => Promise<unknown>;
};

/**
 * Reports viewer balance given to or spent by viewers, for the StreamKit+ year
 * recap. Only numbers are sent. Manual changes by the streamer are not
 * reported. Never fails.
 * @param balance Amounts in the balance currency.
 * @example reportYearStatsBalance({ spent: 50 });
 */
export const reportYearStatsBalance = (balance: {
  earned?: number;
  spent?: number;
}) => {
  const api = (globalThis as { yearStats?: YearStatsApi }).yearStats;
  if (!api) {
    return;
  }

  void api
    .addBalance({
      earned: roundBalance(balance.earned ?? 0),
      spent: roundBalance(balance.spent ?? 0),
    })
    .catch(error => console.warn('[balance] Year statistics failed:', error));
};

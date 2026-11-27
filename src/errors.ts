/**
 * Stable codes an agent can branch on; `message` is for people. PROTOCOL_ERROR carries the protocol client's own
 * message (often Chinese, as the app shows it), SIMULATION_FAILED the chain's simulation logs.
 */
export type ErrorCode =
  | 'INVALID_ARGUMENT' | 'INVALID_ADDRESS' | 'NOT_A_WALLET' | 'UNKNOWN_TOKEN' | 'TOKEN_NOT_LAUNCHED'
  | 'NOT_ACTIVATED' | 'ALREADY_ACTIVATED' | 'REFERRER_NOT_ACTIVATED'
  | 'INVALID_AMOUNT' | 'INSUFFICIENT_BALANCE' | 'NOTHING_STAKED' | 'NO_LP_POSITION' | 'NOT_CLAIMABLE' | 'NOT_DUE'
  | 'SIMULATION_FAILED' | 'TRANSACTION_TOO_LARGE' | 'LOOKUP_TABLE_PENDING' | 'POOL_CAPACITY'
  | 'NOT_FOUND' | 'PROTOCOL_ERROR';

export class RadarLabError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = 'RadarLabError';
    this.code = code;
  }
}

/** Any thrown value as a RadarLabError; the protocol client's plain errors become PROTOCOL_ERROR. */
export function toRadarLabError(error: unknown): RadarLabError {
  if (error instanceof RadarLabError) return error;
  const message = error instanceof Error ? error.message || error.name : String(error);
  return new RadarLabError('PROTOCOL_ERROR', message);
}

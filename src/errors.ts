import { hasChinese, translateProtocolMessage } from './messages';

/**
 * Stable codes an agent can branch on; `message` is English text for people. PROTOCOL_ERROR is the protocol client's
 * own error, SIMULATION_FAILED the chain's rejection (the message carries the simulation logs).
 */
export type ErrorCode =
  | 'INVALID_ARGUMENT' | 'INVALID_ADDRESS' | 'NOT_A_WALLET' | 'UNKNOWN_TOKEN' | 'TOKEN_NOT_LAUNCHED'
  | 'NOT_ACTIVATED' | 'ALREADY_ACTIVATED' | 'REFERRER_NOT_ACTIVATED'
  | 'INVALID_AMOUNT' | 'INSUFFICIENT_BALANCE' | 'NOTHING_STAKED' | 'NO_LP_POSITION' | 'NOT_CLAIMABLE' | 'NOT_DUE'
  | 'SIMULATION_FAILED' | 'TRANSACTION_TOO_LARGE' | 'POOL_CAPACITY'
  | 'NOT_FOUND' | 'PROTOCOL_ERROR';

export class RadarLabError extends Error {
  readonly code: ErrorCode;
  /** The protocol client's original text, only when it had no English translation (see messages.ts). */
  readonly detail?: string;
  constructor(code: ErrorCode, message: string, detail?: string) {
    super(message);
    this.name = 'RadarLabError';
    this.code = code;
    if (detail !== undefined) this.detail = detail;
  }
}

/**
 * Any thrown value as a RadarLabError in English. The protocol client's messages are translated with their codes;
 * one the table does not know keeps an English message and carries the original only in `detail`.
 */
export function toRadarLabError(error: unknown): RadarLabError {
  if (error instanceof RadarLabError) return error;
  const message = error instanceof Error ? error.message || error.name : String(error);
  const translated = translateProtocolMessage(message);
  if (translated) return new RadarLabError(translated.code, translated.message);
  if (hasChinese(message)) return new RadarLabError('PROTOCOL_ERROR', 'The protocol client reported an error that has no English text yet; see detail.', message);
  return new RadarLabError('PROTOCOL_ERROR', message);
}

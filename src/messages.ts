import type { ErrorCode } from './errors';

// The protocol client (packages/core) speaks the Radar Lab app's language: its errors are Chinese, as the app shows
// them. The SDK answers in English, so every message the client can throw has an English text and a code here.
// test/sdk.test.cjs scans src/core for Chinese error text and fails on any that this table does not translate.

type Rule = { pattern: RegExp; code: ErrorCode; text: (m: RegExpMatchArray) => string };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const exact = (zh: string, code: ErrorCode, en: string): Rule => ({ pattern: new RegExp(`^${escape(zh)}$`), code, text: () => en });
const shaped = (pattern: RegExp, code: ErrorCode, text: (m: RegExpMatchArray) => string): Rule => ({ pattern, code, text });

const RULES: Rule[] = [
  // Amounts and arguments
  exact('请输入有效数量', 'INVALID_AMOUNT', 'Not a valid amount.'),
  exact('请输入有效的兑换数量', 'INVALID_AMOUNT', 'Not a valid swap amount.'),
  exact('数量须大于 0', 'INVALID_AMOUNT', 'The amount must be positive.'),
  exact('可用余额不足', 'INSUFFICIENT_BALANCE', 'Insufficient balance.'),
  exact('无效质押数量', 'INVALID_AMOUNT', 'Not a valid stake amount.'),
  exact('SOL 数量超出交易构造范围', 'INVALID_AMOUNT', 'The SOL amount is out of range.'),
  exact('兑换数量太小或池内流动性不足', 'INVALID_AMOUNT', 'The swap amount is too small, or the pool lacks liquidity for it.'),
  exact('数量不足以卖出', 'INVALID_AMOUNT', 'The amount is too small to sell.'),
  exact('数量不足以获得 LP', 'INVALID_AMOUNT', 'The amount is too small to add liquidity.'),
  exact('撤回份额不能超过 100%', 'INVALID_AMOUNT', 'Cannot withdraw more than 100%.'),
  exact('没有足够的 LP 可供撤回', 'INVALID_AMOUNT', 'Not enough liquidity to withdraw.'),
  exact('USDT 兑换池流动性不足', 'INVALID_AMOUNT', 'The USDT route pool lacks liquidity for this amount.'),
  shaped(/^最多支持 (\d+) 位小数$/, 'INVALID_AMOUNT', m => `At most ${m[1]} decimals.`),
  exact('滑点应为 0.1%–20%', 'INVALID_ARGUMENT', 'Slippage must be 0.1%–20%.'),
  exact('请输入有效的钱包地址', 'INVALID_ADDRESS', 'Not a valid wallet address.'),
  exact('请输入有效的 HTTP 或 HTTPS 地址', 'INVALID_ARGUMENT', 'Not a valid HTTP or HTTPS URL.'),
  exact('暂不支持该币种添加LP', 'INVALID_ARGUMENT', 'Liquidity cannot be added with this asset.'),
  exact('暂不支持卖出为该币种', 'INVALID_ARGUMENT', 'A withdrawal cannot be sold into this asset.'),
  exact('USDC/USDT 仅支持自动换算添加', 'INVALID_ARGUMENT', 'USDC and USDT add liquidity with method auto only.'),
  exact('此代币或池不支持自动换算，请使用双币添加。', 'INVALID_ARGUMENT', 'This token or pool does not support method auto; use method dual.'),

  // Activation and referrals
  exact('该钱包已激活', 'ALREADY_ACTIVATED', 'This wallet is already activated.'),
  exact('此推荐人尚未激活', 'REFERRER_NOT_ACTIVATED', 'The referrer is not activated.'),
  exact('不能绑定自己', 'INVALID_ARGUMENT', 'A wallet cannot refer itself.'),
  exact('推荐记录已变化，请刷新重试', 'PROTOCOL_ERROR', 'Referral records changed while being read; try again.'),
  exact('推荐快照已变化，请刷新', 'PROTOCOL_ERROR', 'Referral data changed while being read; try again.'),
  exact('推荐索引数据无效', 'PROTOCOL_ERROR', 'The referral index data is invalid.'),
  exact('推荐数据不完整，请刷新重试', 'PROTOCOL_ERROR', 'The referral data is incomplete; try again.'),

  // Pools, positions and state
  exact('质押池尚未开放', 'TOKEN_NOT_LAUNCHED', 'The staking pool is not open yet.'),
  exact('兑换池尚未开放', 'TOKEN_NOT_LAUNCHED', 'The trading pool is not open yet.'),
  exact('LP 池不存在', 'TOKEN_NOT_LAUNCHED', 'The LP pool does not exist.'),
  exact('尚无 LP 仓位', 'NO_LP_POSITION', 'No LP position.'),
  exact('质押池代币与当前项目不匹配', 'PROTOCOL_ERROR', 'The staking pool belongs to a different token.'),
  exact('质押池排名数据尚未就绪', 'PROTOCOL_ERROR', 'The staking pool\'s ranking data is not ready yet.'),
  exact('质押池配置异常，请联系项目维护者。', 'PROTOCOL_ERROR', 'The staking pool configuration is invalid.'),
  exact('质押账户与当前钱包不匹配', 'PROTOCOL_ERROR', 'The staking account does not belong to this wallet.'),
  exact('质押节点索引无效', 'PROTOCOL_ERROR', 'The staking node index is invalid.'),
  exact('质押节点数据不完整', 'PROTOCOL_ERROR', 'The staking node data is incomplete.'),
  exact('仓位数据不完整，请刷新', 'PROTOCOL_ERROR', 'The position data is incomplete; try again.'),
  exact('未找到质押排名', 'PROTOCOL_ERROR', 'The stake ranking was not found.'),
  exact('排名快照已变化，请刷新', 'PROTOCOL_ERROR', 'Ranking data changed while being read; try again.'),
  exact('排名数据不完整', 'PROTOCOL_ERROR', 'The ranking data is incomplete.'),
  exact('排名数据无效', 'PROTOCOL_ERROR', 'The ranking data is invalid.'),
  exact('奖励快照已变化，请刷新', 'PROTOCOL_ERROR', 'Reward data changed while being read; try again.'),
  exact('奖励周期数据无效', 'PROTOCOL_ERROR', 'The reward period data is invalid.'),
  exact('奖励发放已暂停，请稍后再试。', 'PROTOCOL_ERROR', 'Reward payouts are paused; try again later.'),
  exact('奖励储备需要先同步进度，请稍后再试或联系项目管理员。', 'PROTOCOL_ERROR', 'The reward reserve needs to catch up first; try again later.'),
  exact('LP 仓位不匹配', 'PROTOCOL_ERROR', 'The LP position does not match.'),
  exact('LP 快照已变化，请刷新', 'PROTOCOL_ERROR', 'LP data changed while being read; try again.'),
  exact('LP 交易对或手续费模式不匹配', 'PROTOCOL_ERROR', 'The LP pair or fee mode does not match.'),
  exact('LP 市场不匹配', 'PROTOCOL_ERROR', 'The LP market does not match.'),
  exact('LP 市场与质押池不匹配', 'PROTOCOL_ERROR', 'The LP market does not match the staking pool.'),
  exact('LP 托管仓位不匹配', 'PROTOCOL_ERROR', 'The custodied LP position does not match.'),
  shaped(/^LP (.+) 不匹配$/, 'PROTOCOL_ERROR', m => `The LP pool does not hold ${m[1]}.`),
  shaped(/^当前 LP 池不是 (.+) \/ SOL 池$/, 'PROTOCOL_ERROR', m => `The LP pool is not a ${m[1]}/SOL pool.`),
  exact('USDC 兑换池不可用', 'PROTOCOL_ERROR', 'The USDC route pool is unavailable.'),
  exact('USDT 兑换池不可用', 'PROTOCOL_ERROR', 'The USDT route pool is unavailable.'),
  exact('兑换指令异常', 'PROTOCOL_ERROR', 'The swap instruction is malformed.'),
  exact('代币账户无效', 'PROTOCOL_ERROR', 'Not a valid token mint.'),
  exact('代币精度与池配置不匹配', 'PROTOCOL_ERROR', 'The token\'s decimals do not match the pool.'),
  exact('链上账户所属程序不匹配', 'PROTOCOL_ERROR', 'An on-chain account belongs to an unexpected program.'),
  exact('未找到当前版本的链上账户，请核对 RPC 网络与池地址。', 'PROTOCOL_ERROR', 'The on-chain accounts were not found; check that the RPC serves Solana mainnet.'),
  exact('无法读取链上报价时间', 'PROTOCOL_ERROR', 'Could not read the chain time for the quote.'),
  exact('报价已过期，请重新报价', 'PROTOCOL_ERROR', 'The quote expired; build it again.'),
  exact('池内价格已变化，请确认新报价后重试', 'PROTOCOL_ERROR', 'The pool price moved; build it again with a new quote.'),
  exact('池账户容量尚未准备，请联系池维护者扩容后重试。', 'POOL_CAPACITY', 'The pool lacks capacity for this account; try again later.'),
  exact('账户解析超过重试次数，请刷新后重试', 'PROTOCOL_ERROR', 'Could not resolve the accounts this operation needs; try again.'),
  exact('合约配置的地址查找表不可用，请联系项目管理员。', 'PROTOCOL_ERROR', 'The platform configuration is unavailable.'),
  exact('地址查找表刚更新，请稍后重试。', 'PROTOCOL_ERROR', 'The platform configuration was just updated; try again shortly.'),

  // Claims and buybacks
  exact('暂不满足领取条件，请刷新后重试', 'NOT_CLAIMABLE', 'The claim conditions are not met.'),
  exact('发射后才能回购', 'NOT_DUE', 'Buybacks start after launch.'),
  exact('下一轮回购尚未到时间', 'NOT_DUE', 'The next buyback round is not due yet.'),
  exact('回购已全部完成', 'NOT_CLAIMABLE', 'Every buyback round is done.'),
  exact('快照池不存在', 'NOT_FOUND', 'The snapshot pool does not exist.'),
  exact('未配置快照池', 'NOT_FOUND', 'No snapshot pool is known for this token.'),

  // Sending (the app's own flow; the SDK does not send, but the client shares the code)
  exact('交易过大，无法交易，请稍后再试。', 'TRANSACTION_TOO_LARGE', 'The transaction is too large.'),
  shaped(/^交易大小 (\d+) 字节，/, 'TRANSACTION_TOO_LARGE', m => `The transaction is ${m[1]} bytes, over the 1232-byte limit.`),
  shaped(/^交易预检失败：([\s\S]*)$/, 'SIMULATION_FAILED', m => `Simulation failed: ${m[1]}`),
  shaped(/^链上交易失败：([\s\S]*)（签名：(.+)）$/, 'SIMULATION_FAILED', m => `The transaction failed on chain: ${m[1]} (signature ${m[2]}).`),
  shaped(/^交易确认超时，签名 (\S+?)。/, 'PROTOCOL_ERROR', m => `Confirmation timed out for transaction ${m[1]}; check it before sending again.`),
  shaped(/^交易已提交，签名 (\S+?)。[^]*?。([\s\S]*)$/, 'PROTOCOL_ERROR', m => `Transaction ${m[1]} was sent but its result is unknown; check it before sending again.${m[2] ? ` ${m[2]}` : ''}`),
  exact('未知交易错误', 'PROTOCOL_ERROR', 'Unknown transaction error.'),
  exact('交易已取消', 'PROTOCOL_ERROR', 'The transaction was cancelled.'),
  exact('已在钱包中取消，交易未发送。', 'PROTOCOL_ERROR', 'Cancelled in the wallet; nothing was sent.'),
  exact('钱包或节点已切换，请重新操作', 'PROTOCOL_ERROR', 'The wallet or RPC changed; start again.'),
  exact('钱包未返回有效交易签名，请在钱包中核查交易状态', 'PROTOCOL_ERROR', 'The wallet returned no valid signature; check the transaction in the wallet.'),
  exact('当前钱包不支持签名交易', 'PROTOCOL_ERROR', 'This wallet cannot sign transactions.'),
  exact('当前钱包不支持发送交易', 'PROTOCOL_ERROR', 'This wallet cannot send transactions.'),
  shaped(/^缺少 (\S+)：/, 'PROTOCOL_ERROR', m => `Missing ${m[1]}: the build has no program address for this deployment.`),
];

/** Chinese (CJK) text anywhere in a message. */
export const hasChinese = (text: string) => /[　-〿一-鿿＀-￯]/.test(text);

/** The English text and code for a protocol client message, or null when the table has none. */
export function translateProtocolMessage(message: string): { code: ErrorCode; message: string } | null {
  const text = message.trim();
  for (const rule of RULES) {
    const m = text.match(rule.pattern);
    if (m) return { code: rule.code, message: rule.text(m) };
  }
  return null;
}

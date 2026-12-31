// [SPEC_AGENT_PAYMENTS_X402 item 2.12] `t2 fund` — print the wallet address +
// an ASCII QR code so an agent / human can fund it, plus the value-promise.
// Renamed from `t2 receive` (S.463). The alias was dropped in S.464.

import qrcode from 'qrcode';
import pc from 'picocolors';
import { Command } from 'commander';
import { withAgent } from '../lib/with-agent.js';
import {
  printJson,
  isJsonMode,
  handleError,
  printBlank,
  printKeyValue,
  printLine,
} from '../output.js';

export interface ReceiveOptions {
  key?: string;
  qrOnly?: boolean;
}

const VALUE_PROMISE = '$5 USDC ≈ ~250 paid API calls (at the $0.02 floor).';
// Funding SSOT (S.1297): send USDC on Sui to the address. The console card
// onramp (/manage/topup) was deleted 2026-09-10 — receive-only.
const FUND_HINT =
  'For USDC, choose native USDC on Sui mainnet. See t2 fund --help for funding options.';

export function registerFund(program: Command) {
  program
    .command('fund')
    .description('Show your wallet address + QR to fund it (USDC on Sui)')
    .option('--key <path>', 'Custom wallet path (default ~/.t2000/wallet.key)')
    .option('--qr-only', 'Print only the QR code (no address text)')
    .addHelpText(
      'after',
      `
Funding with USDC:
  Choose Sui mainnet when withdrawing native USDC from a wallet or exchange.
  If you already hold SUI in this wallet, preview a swap with:
    t2 swap 1 SUI USDC --quote
  For SUI in another wallet, an optional external quote is available on Bitpont:
    https://www.bitpont.com/swap/sui/sui/usdc/
  Keep some SUI for gas. A quote does not fund this address.
  After sending native USDC on Sui, check the deposit with t2 balance.
`,
    )
    .action(async (opts: ReceiveOptions) => {
      try {
        const agent = await withAgent({ keyPath: opts.key });
        const address = agent.address();

        if (isJsonMode()) {
          printJson({
            address,
            qrEncodedFor: address,
            valuePromise: VALUE_PROMISE,
          });
          return;
        }

        if (!opts.qrOnly) {
          printBlank();
          printKeyValue('Address', address);
          printBlank();
          printLine(pc.dim('Accepts USDC, USDsui, or SUI on Sui mainnet.'));
          printLine(pc.dim(VALUE_PROMISE));
          printLine(pc.dim('Scan to send to this wallet:'));
          printBlank();
        }

        const qr = await qrcode.toString(address, {
          type: 'terminal',
          small: true,
          errorCorrectionLevel: 'M',
        });
        process.stdout.write(`${qr}\n`);

        if (!opts.qrOnly) {
          printLine(pc.dim('Or share `' + address + '` directly.'));
          printLine(pc.dim(FUND_HINT));
          printBlank();
        }
      } catch (error) {
        handleError(error);
      }
    });
}

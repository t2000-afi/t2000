import { Command } from 'commander';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { withAgent } from '../lib/with-agent.js';
import { setJsonMode } from '../output.js';
import { registerFund } from './fund.js';

const address = '0x' + '1'.repeat(64);
vi.mock('../lib/with-agent.js', () => ({
  withAgent: vi.fn(async () => ({ address: () => address })),
}));

function program(writeOut?: (text: string) => void) {
  const cli = new Command().name('t2').exitOverride();
  if (writeOut) cli.configureOutput({ writeOut });
  registerFund(cli);
  return cli;
}

afterEach(() => {
  setJsonMode(false);
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('t2 fund', () => {
  it('explains native USDC and previews without loading the wallet', () => {
    const writeOut = vi.fn();
    const cli = program(writeOut);
    expect(() => cli.parse(['fund', '--help'], { from: 'user' })).toThrow(
      expect.objectContaining({ code: 'commander.helpDisplayed' }),
    );
    const help = writeOut.mock.calls.map(([line]) => line).join('');
    expect(help).toContain('native USDC');
    expect(help).toContain('t2 swap 1 SUI USDC --quote');
    expect(help).toContain('t2 balance');
    expect(help).not.toContain(address);
    expect(withAgent).not.toHaveBeenCalled();
  });

  it('keeps external links out of the receive screen and QR-only output', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    await program().parseAsync(['fund'], { from: 'user' });
    const output = log.mock.calls.flat().join(' ');
    expect(output).toContain('native USDC on Sui mainnet');
    expect(output).not.toContain('https://');
    const qr = write.mock.calls[0][0];
    log.mockClear();
    write.mockClear();
    await program().parseAsync(['fund', '--qr-only'], { from: 'user' });
    expect(log).not.toHaveBeenCalled();
    expect(write).toHaveBeenCalledExactlyOnceWith(qr);
  });

  it('preserves the machine-readable output', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    setJsonMode(true);
    await program().parseAsync(['fund'], { from: 'user' });
    expect(log).toHaveBeenCalledTimes(1);
    expect(JSON.parse(log.mock.calls[0][0])).toEqual({
      address,
      qrEncodedFor: address,
      valuePromise: expect.any(String),
    });
  });
});

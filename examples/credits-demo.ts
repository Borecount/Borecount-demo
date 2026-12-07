import assert from 'node:assert/strict';
import { withLocalLedger } from './local-ledger.js';

await withLocalLedger(async (services, scope) => {
  const account = (name: string, side: 'DEBIT' | 'CREDIT', grantEnabled = false) =>
    services.accounts.create({ ...scope, name, side, grantEnabled, overdraftPolicy: 'DISALLOW' });
  const funding = await account('Funding', 'DEBIT');
  const credits = await account('Credits', 'CREDIT', true);
  const usage = await account('Usage', 'CREDIT');
  const rows: { step: string; posted: string; reserved: string; available: string }[] = [];
  const check = async (step: string, posted: bigint, reserved: bigint, available: bigint) => {
    const snapshot = await services.balances.getAt({ tenantId: scope.tenantId, accountId: credits.id, at: new Date() });
    // getAt uses signed ledger amounts; normalize this CREDIT-side account for display.
    assert.equal(-snapshot.postedMinor, posted);
    assert.equal(snapshot.reservedDeltaMinor, reserved);
    assert.equal(snapshot.availableMinor, available);
    rows.push({ step, posted: (posted / 100n).toString(), reserved: (reserved / 100n).toString(), available: (available / 100n).toString() });
  };
  await services.creditGrants.create({
    tenantId: scope.tenantId, ledgerId: scope.ledgerId, accountId: credits.id,
    fundingAccountId: funding.id, reference: 'grant-100', amountMinor: 10000n,
  });
  await check('Grant 100', 10000n, 0n, 10000n);
  const reservation = { ...scope, reference: 'reserve-20', entries: [
    { accountId: credits.id, signedAmountMinor: 2000n, currency: scope.currency },
    { accountId: usage.id, signedAmountMinor: -2000n, currency: scope.currency },
  ] };
  const hold = await services.holds.create(reservation);
  const repeatedHold = await services.holds.create(reservation);
  assert.equal(repeatedHold.created, false);
  assert.equal(repeatedHold.holdId, hold.holdId);
  await check('Reserve 20', 10000n, 2000n, 8000n);
  const capture = { tenantId: scope.tenantId, holdId: hold.holdId, reference: 'capture-12', amountMinor: 1200n };
  const committed = await services.holds.commit(capture);
  assert.equal(committed.state, 'HELD');
  assert.equal(committed.remainingAmountMinor, 800n);
  const repeatedCapture = await services.holds.commit(capture);
  assert.equal(repeatedCapture.created, false);
  assert.equal(repeatedCapture.transactionId, committed.transactionId);
  await check('Capture 12', 8800n, 800n, 8000n);
  await services.holds.void({ tenantId: scope.tenantId, holdId: hold.holdId });
  const repeatedVoid = await services.holds.void({ tenantId: scope.tenantId, holdId: hold.holdId });
  assert.equal(repeatedVoid.voided, false);
  await check('Release 8', 8800n, 0n, 8800n);
  assert.equal((await services.creditGrants.getBalance(scope.tenantId, credits.id)).remainingMinor, 8800n);
  console.table(rows);
  console.log('Credit lifecycle verified: 88 credits available. Retries did not duplicate operations.');
});

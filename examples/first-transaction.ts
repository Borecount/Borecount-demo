import assert from 'node:assert/strict';
import { withLocalLedger } from './local-ledger.js';

await withLocalLedger(async (services, scope) => {
  const clearing = await services.accounts.create({ ...scope, name: 'Clearing', side: 'DEBIT', overdraftPolicy: 'DISALLOW' });
  const wallet = await services.accounts.create({ ...scope, name: 'Wallet', side: 'CREDIT', overdraftPolicy: 'DISALLOW' });
  // USD has scale 2: 1000 minor units = $10. Positive is debit, negative is credit.
  const posting = { ...scope, reference: 'first-posting', entries: [
    { accountId: clearing.id, signedAmountMinor: 1000n, currency: scope.currency },
    { accountId: wallet.id, signedAmountMinor: -1000n, currency: scope.currency },
  ] };
  const first = await services.transactions.create(posting);
  const retry = await services.transactions.create(posting);
  assert.equal(first.created, true);
  assert.equal(retry.created, false);
  assert.equal(retry.transactionId, first.transactionId);
  const entries = await services.transactions.listEntries({
    tenantId: scope.tenantId, limit: 10, where: { transactionId: { eq: first.transactionId } },
  });
  assert.equal(entries.data.length, 2);
  assert.equal(entries.nextCursor, null);
  assert.equal(entries.data.reduce((sum, entry) => sum + entry.money.amountMinor, 0n), 0n);
  const trial = await services.balances.getTrialBalance(scope);
  assert.equal(trial.totalDebitsMinor, 1000n);
  assert.equal(trial.totalCreditsMinor, 1000n);
  console.log(`Transaction posted: $10.00 (${first.transactionId})`);
  console.log('Retry: no duplicate. Entries: 2. Debits equal credits.');
});

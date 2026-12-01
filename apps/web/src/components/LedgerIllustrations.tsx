// Presentation-only examples. No sandbox reads or writes are needed to render them.
export function LedgerExample() {
  return (
    <figure className="ledger-example" aria-labelledby="ledger-example-title">
      <figcaption>
        <span className="example-label">ILLUSTRATIVE AI REQUEST · CREDITS</span>
        <h2 id="ledger-example-title">Reserve 20. Settle 12.</h2>
        <p>One request, from prepaid credits to actual usage.</p>
      </figcaption>
      <table className="credit-request-example">
        <caption className="sr-only">Illustrative credit wallet balances after each step, in demo credits</caption>
        <thead>
          <tr><th scope="col">Step</th><th scope="col">Posted</th><th scope="col">Available</th><th scope="col">Reserved</th></tr>
        </thead>
        <tbody>
          <tr><th scope="row">Grant 100</th><td>100</td><td>100</td><td>0</td></tr>
          <tr><th scope="row">Reserve 20</th><td>100</td><td>80</td><td>20</td></tr>
          <tr><th scope="row">Capture 12</th><td>88</td><td>80</td><td>8</td></tr>
          <tr><th scope="row">Release 8</th><td>88</td><td>88</td><td>0</td></tr>
        </tbody>
      </table>
      <div className="example-balances">
        <span className="example-label">AFTER THE REQUEST</span>
        <div><span>Available to spend</span><strong>88 credits</strong></div>
        <div><span>Actual usage captured</span><strong>12 credits</strong></div>
        <div><span>Still reserved</span><strong>0 credits</strong></div>
      </div>
      <p className="example-note">
        Capture posts the usage cost. Release frees the unused reservation without another
        usage charge. These illustrative values match the first guided scenario.
      </p>
    </figure>
  );
}

// The card title and description provide the accessible explanation of each illustration.
export function ScenarioPreview({ scenario }: { scenario: string }) {
  return (
    <span className="scenario-preview" aria-hidden="true">
      {scenario === 'AI/API credit wallet' && <>
        <span className="preview-total">Grant <b>100 credits</b></span>
        <span className="preview-split"><span>Reserve<b>20</b></span><span>Capture<b>12</b></span></span>
        <span className="preview-foot">Release 8 · 88 credits left</span>
      </>}
      {scenario === 'Failed AI request' && <>
        <span className="preview-total">Reserve <b>20 credits</b></span>
        <span className="preview-credit"><span>Execution failed</span><b>Release 20</b></span>
        <span className="preview-foot">No usage posting</span>
      </>}
      {scenario === 'Wallet' && <>
        <span className="preview-wallets"><span>Alice<b>75.00</b></span><i>→</i><span>Bob<b>25.00</b></span></span>
        <span className="preview-foot">25.00 transferred</span>
      </>}
      {scenario === 'Marketplace' && <>
        <span className="preview-total">Order <b>25.00</b></span>
        <span className="preview-bar"><span /><span /></span>
        <span className="preview-split"><span>Seller <b>23.00</b></span><span>Fee <b>2.00</b></span></span>
      </>}
      {scenario === 'Authorization & capture' && <>
        <span className="preview-total">Reserve <b>25.00</b></span>
        <span className="preview-branch">↓</span>
        <span className="preview-split"><span>Capture<b>10.00</b></span><span>Release<b>15.00</b></span></span>
      </>}
      {scenario === 'Prepaid credits' && <>
        <span className="preview-total">Grant <b>50.00</b></span>
        <span className="preview-credit"><span>−12.00 used</span><b>38.00 left</b></span>
        <span className="preview-foot">Tracked to the grant</span>
      </>}
      {scenario === 'Finance' && <>
        <span className="preview-match"><span>Ledger</span><i>↔</i><span>Provider</span></span>
        <span className="preview-reconcile"><span>✓ Matched</span><span>≠ Investigate</span></span>
        <span className="preview-foot">Reconciliation report</span>
      </>}
    </span>
  );
}

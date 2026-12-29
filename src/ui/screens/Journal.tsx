import { useEffect, useRef, useState } from 'react';
import { useJournal, selectAudit, selectRealizedR } from '../../store/journal';
import { format } from '../../engine/money';

export function Journal() {
  const { trades, draft, error, commitDraft, cancelDraft, closeTrade, removeTrade, clearError } =
    useJournal();
  const audit = useJournal(selectAudit);

  const [invalidation, setInvalidation] = useState('');
  const [setup, setSetup] = useState('');
  const invRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (draft) invRef.current?.focus();
  }, [draft]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(clearError, 6000);
    return () => clearTimeout(t);
  }, [error, clearError]);

  return (
    <section className="journal" aria-labelledby="journal-h">
      <h1 id="journal-h">Journal</h1>

      {error ? (
        <p className="skip" role="alert">
          {error}
        </p>
      ) : null}

      {draft ? (
        <form
          className="draft"
          onSubmit={async (e) => {
            e.preventDefault();
            await commitDraft(invalidation, setup).catch(() => {});
            setInvalidation('');
            setSetup('');
          }}
        >
          <h2 className="draft__title">
            {draft.direction} {draft.units} {draft.symbol} @ {format(draft.entry)}
          </h2>

          <label htmlFor="draft-inv" className="field__label">
            Invalidation — required before entry
          </label>
          <textarea
            id="draft-inv"
            ref={invRef}
            className="field__input"
            value={invalidation}
            onChange={(e) => setInvalidation(e.target.value)}
            aria-describedby="draft-inv-hint"
            rows={2}
            required
          />
          <p id="draft-inv-hint" className="field__desc">
            What has to happen for this idea to be wrong? Minimum 8 characters.
          </p>

          <label htmlFor="draft-setup" className="field__label">
            Setup
          </label>
          <input
            id="draft-setup"
            className="field__input"
            value={setup}
            onChange={(e) => setSetup(e.target.value)}
          />

          <div className="draft__actions">
            <button type="submit" className="primary">
              Confirm entry
            </button>
            <button type="button" className="link" onClick={cancelDraft}>
              Discard
            </button>
          </div>
        </form>
      ) : null}

      <dl className="audit">
        <dt>Closed</dt>
        <dd>{audit.n}</dd>
        <dt>Win rate</dt>
        <dd>{(audit.winRate * 100).toFixed(1)}%</dd>
        <dt>Net</dt>
        <dd>{audit.netR.toFixed(2)}R</dd>
        <dt>Profit factor</dt>
        <dd>
          {audit.profitFactor === null
            ? '—'
            : Number.isFinite(audit.profitFactor)
              ? audit.profitFactor.toFixed(2)
              : '∞'}
        </dd>
        <dt>EV without best</dt>
        <dd>{audit.evWithoutBest === null ? '—' : `${audit.evWithoutBest.toFixed(2)}R`}</dd>
        <dt>Max drawdown</dt>
        <dd>{audit.maxDrawdownR.toFixed(2)}R</dd>
      </dl>

      {trades.length === 0 ? (
        <p className="result__hint">No trades yet.</p>
      ) : (
        <table className="table">
          <caption className="visually-hidden">Logged trades</caption>
          <thead>
            <tr>
              <th scope="col">Symbol</th>
              <th scope="col">Dir</th>
              <th scope="col">Units</th>
              <th scope="col">Risk</th>
              <th scope="col">R</th>
              <th scope="col">Invalidation</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((t) => {
              const r = selectRealizedR(t);
              return (
                <tr key={t.id} data-closed={t.closedAt !== null || undefined}>
                  <td>{t.symbol}</td>
                  <td>{t.direction === 'long' ? 'L' : 'S'}</td>
                  <td className="num">{t.plannedUnits}</td>
                  <td className="num">{format(t.dollarRisk)}</td>
                  <td className="num">{r === null ? '—' : `${r.toFixed(2)}R`}</td>
                  <td className="muted">{t.invalidation}</td>
                  <td>
                    {t.closedAt === null ? (
                      <button
                        type="button"
                        className="link"
                        onClick={() => closeTrade(t.id, t.dollarRisk, 'stop')}
                      >
                        Close at risk
                      </button>
                    ) : null}
                    <button type="button" className="link" onClick={() => removeTrade(t.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

// Lightweight in-process mutex. Serialises concurrent operations for the same
// key so application-level checks (borrow limits, duplicate loans) stay valid
// between the check and the write. Multiple API instances still rely on the
// partial unique index in the Loan collection for duplicate protection.
const chains = new Map();

export async function acquireLock(key) {
  const previous = chains.get(key) || Promise.resolve();
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const chain = previous.then(() => gate);
  chains.set(key, chain);
  await previous;
  return () => {
    release();
    if (chains.get(key) === chain) chains.delete(key);
  };
}

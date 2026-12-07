# Background work

For a job, queue consumer, timer, scheduled task or sync.

- **What happens when it runs twice?** After a retry, a redelivered message, or a restart half-way:
  each step is safe to repeat, or guarded so it isn't repeated.
- **Can it overlap with itself?** A run that takes longer than its interval, or two instances of the
  app: one runs and the other skips, or both are safe together.
- **What does it hold, and for how long?** Rows, tables or files locked while it works; whether
  people saving the same records wait or fail meanwhile. Prefer short transactions per item over one
  for the batch.
- **What does it write, and how often?** A job that touches many rows on a schedule is the main
  source of history bloat and save conflicts; see the data-model list for where that value lives.
- **What stops it running away?** A batch size, a rate limit, a backoff on failure, and a cap on
  retries with somewhere for the failures to go.
- **How does someone know it failed, or stopped?** A log with the item and the reason, a metric or
  alert for "hasn't run", and a way to see how far behind it is.
- **Can it be stopped and resumed?** A deploy or a cancel mid-run leaves it able to pick up where it
  was, not start over or skip.
- **Whose data is it acting on?** The tenant and the identity it runs as, carried into every query
  and every log line.

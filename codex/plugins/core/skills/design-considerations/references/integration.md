# Integrations

For a call to or from an outside system or partner.

- **What happens when it's slow, and when it's down?** A timeout on every call, what the person or
  job sees meanwhile, and whether the work is queued, retried or refused.
- **How is it retried?** Backoff, a cap, and safety against the other side having already done the
  thing the first time.
- **What are its limits, and what are ours?** Their rate limits and quotas; our own limit on what a
  partner can ask of us.
- **How does the contract change?** Versioning on both sides, what an unknown field or value does,
  and who is told before a change.
- **Where do the credentials live, and how do they rotate?** A secret store, the least permission
  that works, and a rotation that doesn't need a deploy.
- **What crosses the boundary?** Which data leaves, whether it should, and what is logged about it.
- **How is it tested without the real thing?** A sandbox, a fake, or recorded responses, and how
  drift from the real system gets noticed.
- **How do the two sides get back in step after a gap?** A reconcile or replay for what was missed
  while one side was down.

# Caching and derived state

For a cache, session state, or data computed from other data and kept.

- **Where is the truth?** One place owns the value; everything else is a copy that can be thrown
  away and rebuilt.
- **What makes the copy wrong, and what fixes it?** Every write path to the source either updates or
  drops the copy; name them, including the ones outside this change (imports, admin tools, jobs).
- **How stale can it be before someone notices?** The longest a user can see the old value, and
  whether that is acceptable for this data (a price, a permission and a display name are different).
- **Does it hold for more than one instance?** In-memory state behind a load balancer differs per
  instance; say what happens on a second instance and after a restart.
- **Is it keyed by tenant and by who is asking?** A cache key that leaves out the tenant, the user
  or the permission serves one person's data to another.
- **How big can it get, and what evicts it?** A bound on entries and size, and an expiry.
- **What happens when it's empty or down?** A cold start or a cache outage falls back to the source
  without a stampede.

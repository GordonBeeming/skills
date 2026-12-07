# Auth and tenancy

For a permission, a role, or anything that keeps one client's data apart from another's.

- **Is the default "no"?** A new permission is granted to nobody until someone grants it; a new
  resource is invisible until a rule shows it.
- **Is every path scoped?** Each read and each write filters by tenant or owner, including the ones
  that are easy to forget: exports, search, background jobs, admin screens, raw queries, and
  anything that turns a global filter off.
- **Is the check made on the server, on the record?** Hiding a button isn't a check; neither is
  trusting an id the caller sent.
- **What can a caller learn from a refusal?** "Not found" and "not allowed" differ only when the
  caller may know the thing exists.
- **Do logs and traces carry the tenant?** So an incident can be scoped to one client, and so a
  cross-tenant read shows up.
- **Is there a test that tries to cross the line?** One tenant asking for another's record, by id,
  through each new route.
- **Who can grant this, and is granting it recorded?** The permission that controls the permission,
  and an audit entry for the change.

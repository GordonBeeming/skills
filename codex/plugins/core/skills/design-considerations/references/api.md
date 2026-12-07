# API and contracts

For a new or changed endpoint, message, event or other shape someone else depends on.

- **Who already calls this, and does it break them?** A removed or renamed field, a tightened
  validation, a changed status code or default all break a caller that was working.
- **Who is allowed to call it, and for whose data?** Authentication, the permission checked, and the
  tenant or owner the result is scoped to, stated per operation.
- **What happens when it's called twice?** A retry after a timeout must not create a second record
  or charge twice; say what makes the call idempotent.
- **Is the result bounded?** Paging, a maximum page size, a limit on filters and batch sizes, and
  what a caller gets when they ask for too much.
- **What does failure look like to the caller?** One error shape, codes they can act on, and nothing
  internal (stack traces, table names) in the message.
- **How is it versioned or retired?** Where the old shape lives while callers move, and how anyone
  will know when it's safe to remove.
- **What is logged for it?** Enough to trace one call (who, which tenant, which record), without
  logging the secret or personal data it carries.

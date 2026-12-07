# Data model

For a new or changed column, table, index, constraint or migration.

- **How often is this written, compared with the rest of the row?** A value updated on a timer or on
  every request doesn't belong on a row that is otherwise edited by people now and then: each write
  touches the whole row's version, modified stamp and locks.
- **Does the table keep history, an audit trail, or feed change capture?** (temporal or system-versioned
  tables, audit triggers, CDC, an event log.) Every write then also writes history. Ask whether this
  value's changes are history anyone wants; if not, it goes in a table that keeps none.
- **Does a new table inherit history or auditing by default?** Check what the base configuration or
  convention gives a new table, and opt out on purpose when the data is high-churn or disposable.
- **Is it part of a concurrency check?** A row version, a concurrency token, or an update that
  compares old values: who else saves this row, and will their saves now conflict with this write?
- **How big does it get?** Rows per day, per tenant and per year; the width of the value; what
  prunes it and when.
- **What happens to rows that already exist?** Nullable or defaulted, backfilled how, and whether
  the migration locks a busy table or can run while the app is up.
- **What does each index cost?** Every index is paid for on every write; name the query that needs
  it. A missing index on a new foreign key or filter is the same question from the other side.
- **Who reads this downstream?** Reports, the warehouse, exports, other services, cached copies:
  what has to be told about the new shape.
- **Can it be derived instead of stored?** And if it is stored, what keeps it in step with its source.
- **Is the name the one the glossary uses?** Table and column names outlive the code that wrote them.

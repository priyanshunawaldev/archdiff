# Zero-Downtime Migrations — Production Trade-offs

Side-by-side comparison of production engineering approaches, stack transitions, and trade-offs.

## Comparison Table

| Company | Scale | Chosen Approach | Stack Transition | Year |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub** | Terabyte-scale MySQL tables, 0s downtime | Triggerless online schema migration using MySQL binlog streaming and shadow tables. | pt-online-schema-change -> gh-ost, MySQL | 2016 |
| **Stripe** | 99.999% API availability during migrations | 4-phase dual-write, backfill, shadow-read verification, and atomic cutover. | MySQL -> MySQL, Dual-Write | 2019 |
| **Shopify** | 10M+ queries/sec during BFCM | Vitess VReplication to stream and verify shard splits live. | MySQL -> Vitess, MySQL | 2022 |

## GitHub: gh-ost: GitHub’s online schema migration tool for MySQL

GitHub built gh-ost to alter massive MySQL tables without database triggers—streaming binlog events to a shadow table, throttling on replica lag, and performing an atomic cutover.

### Stack Transitions
- {'fromTech': 'Trigger-based OSC', 'toTech': 'gh-ost (Binlog Streaming)', 'year': 2016, 'reason': 'Triggers added write overhead and could not be paused dynamically'}

### Key Trade-offs
- Requires row-based replication (RBR) binlogs enabled
- Can pause/throttle instantaneously based on replica lag

### Things to Know
- {'term': 'MySQL Binlog (Binary Log)', 'explanation': 'An append-only stream of row-level data changes emitted by MySQL for replication and point-in-time recovery.'}
- {'term': 'Shadow Table Cutover', 'explanation': 'Backfilling a new table with the altered schema and atomically swapping table names at the end.'}

**Source:** [GitHub Engineering](https://github.com/github/gh-ost)

## Stripe: Online migrations at scale

Stripe standardizes data migrations into four reversible phases: dual-write, idempotent backfill, shadow-read diffing to verify 100% parity, and feature-flagged read cutover.

### Stack Transitions
- {'fromTech': 'Maintenance-Window Migrations', 'toTech': '4-Phase Dual-Write', 'year': 2019, 'reason': 'Global payment APIs cannot tolerate scheduled downtime'}

### Key Trade-offs
- 4x engineering discipline/boilerplate per migration
- Instant rollback at any phase before old-store deprecation

### Things to Know
- {'term': 'Dual-Write', 'explanation': 'Writing every incoming mutation to both the old and new data stores simultaneously during a migration.'}
- {'term': 'Shadow Read', 'explanation': 'Asynchronously reading from the new store and comparing results against the old store without affecting the user response.'}

**Source:** [Stripe Engineering](https://stripe.com/blog/online-migrations)

## Shopify: Zero-downtime MySQL migrations with Vitess VReplication

Shopify uses Vitess VReplication to split and rebalance MySQL shards online, continuously streaming binlogs and running VDiff to verify row-level consistency before cutover.

### Stack Transitions
- {'fromTech': 'Manual MySQL Dump/Restore', 'toTech': 'Vitess VReplication', 'year': 2022, 'reason': 'Eliminate read-only maintenance windows during BFCM scaling'}

### Key Trade-offs
- Requires adopting Vitess VTGate/VTTablet topology
- Automated VDiff catches silent data drift before cutover

### Things to Know
- {'term': 'Vitess VReplication', 'explanation': 'A Vitess subsystem that streams filtered MySQL binlog events to replicate and reshard data online.'}
- {'term': 'VDiff', 'explanation': 'A Vitess verification tool that compares source and target shards row-by-row to confirm zero data drift.'}

**Source:** [Shopify Engineering](https://shopify.engineering/)

---

Explore this comparison interactively on [**ArchDiff**](https://archdiff.dev/problem/zero-downtime-migrations).

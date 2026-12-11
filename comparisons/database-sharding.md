# Database Sharding — Production Trade-offs

Side-by-side comparison of production engineering approaches, stack transitions, and trade-offs.

## Comparison Table

| Company | Scale | Chosen Approach | Stack Transition | Year |
| :--- | :--- | :--- | :--- | :--- |
| **Notion** | 20B+ blocks, 480 logical shards | Application-level sharding of Postgres into 480 logical shards across 32 physical DBs. | PostgreSQL -> PostgreSQL, Application Router | 2021 |
| **Figma** | 100x+ traffic growth, sub-10ms p99 | Vertical table partitioning first, then horizontal sharding via DBProxy. | PostgreSQL, PgBouncer -> PostgreSQL, Go | 2024 |
| **Discord** | Trillions of messages, 177 -> 72 nodes | Migrated from Cassandra to ScyllaDB with Rust data services to eliminate GC pauses. | MongoDB, Cassandra -> ScyllaDB, Rust | 2023 |

## Notion: Herding elephants: Lessons learned from sharding Postgres at Notion

Notion outgrew a single monolithic Postgres instance as workspace block counts surged. They partitioned data by workspace_id into 480 logical shards distributed across 32 physical Postgres instances, using an application-level routing layer and a double-write migration pipeline.

### Stack Transitions
- {'fromTech': 'Monolithic PostgreSQL', 'toTech': 'Sharded PostgreSQL', 'year': 2021, 'reason': 'Vacuuming and CPU saturation on a single primary DB'}

### Key Trade-offs
- No cross-workspace SQL joins; denormalized shared-page lookups
- Application layer must route every query by workspace_id
- Operational simplicity of standard Postgres over Vitess/Citus

### Things to Know
- {'term': 'Logical vs. Physical Shards', 'explanation': 'Logical shards are virtual partitions mapped to fewer physical servers so data can be rebalanced later without re-hashing keys.'}
- {'term': 'PostgreSQL Autovacuum', 'explanation': 'A background process that reclaims dead row tuples and prevents transaction ID wraparound on high-write tables.'}

**Source:** [Notion Engineering](https://www.notion.so/blog/sharding-postgres-at-notion)

## Figma: How Figma’s databases team lived to tell the scale

Figma delayed horizontal sharding by vertically partitioning high-write tables onto dedicated Postgres clusters, then introduced DBProxy to horizontally shard their largest tables by file_key and org_id with zero downtime.

### Stack Transitions
- {'fromTech': 'Single PostgreSQL Primary', 'toTech': 'Vertically Partitioned PostgreSQL', 'year': 2020, 'reason': 'Isolate high-throughput tables without full sharding complexity'}
- {'fromTech': 'Vertically Partitioned PostgreSQL', 'toTech': 'Horizontally Sharded PostgreSQL + DBProxy', 'year': 2024, 'reason': 'Single-table write throughput hit hardware ceiling'}

### Key Trade-offs
- Custom Go proxy (DBProxy) required to parse and route SQL
- Cross-shard transactions disallowed at the proxy layer

### Things to Know
- {'term': 'Vertical Partitioning', 'explanation': 'Splitting distinct tables onto separate database servers before splitting rows within a single table.'}
- {'term': 'Database Proxy', 'explanation': 'An intermediary network service that inspects SQL queries and routes them to the right backend shard.'}

**Source:** [Figma Engineering](https://www.figma.com/blog/how-figmas-databases-team-lived-to-tell-the-scale/)

## Discord: How Discord Stores Trillions of Messages

Discord outgrew MongoDB in 2017 and moved to Cassandra, but suffered from JVM garbage collection pauses and hot partitions. In 2023 they migrated to ScyllaDB (C++) and wrote Rust-based data services with request coalescing.

### Stack Transitions
- {'fromTech': 'MongoDB', 'toTech': 'Apache Cassandra', 'year': 2017, 'reason': 'Unbounded working set size and shard rebalancing overhead'}
- {'fromTech': 'Apache Cassandra', 'toTech': 'ScyllaDB + Rust', 'year': 2023, 'reason': 'Eliminate JVM GC tail latency and reduce cluster node count'}

### Key Trade-offs
- C++ ScyllaDB eliminates JVM GC spikes but requires careful shard-per-core tuning
- Request coalescing in Rust prevents thundering herds on hot channels

### Things to Know
- {'term': 'JVM Garbage Collection Pauses', 'explanation': 'Stop-the-world memory cleanup cycles in Java-based databases that cause unpredictable tail-latency spikes.'}
- {'term': 'Request Coalescing', 'explanation': 'Merging identical concurrent read requests into a single database query and sharing the result.'}

**Source:** [Discord Engineering](https://discord.com/blog/how-discord-stores-trillions-of-messages)

---

Explore this comparison interactively on [**ArchDiff**](https://archdiff.dev/problem/database-sharding).

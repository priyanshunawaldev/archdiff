# Real-Time Messaging — Production Trade-offs

Side-by-side comparison of production engineering approaches, stack transitions, and trade-offs.

## Comparison Table

| Company | Scale | Chosen Approach | Stack Transition | Year |
| :--- | :--- | :--- | :--- | :--- |
| **Discord** | 5M+ concurrent WebSockets, 11M+ users | Elixir/BEAM actor model with ETS tables and Rust NIFs for hot-path fan-out. | Python, Tornado -> Elixir, Rust, ETS | 2020 |
| **Slack** | 10M+ concurrent connections | Stateless Edge WebSocket gateways backed by consistent-hashed Channel Servers. | PHP, Java -> Go | 2022 |
| **Figma** | 60fps cursor + property sync | Custom CRDT-inspired operational server in C++/Rust over WebSockets. | CRDT -> Rust, WebSockets | 2019 |

## Discord: How Discord Scaled Elixir to 5,000,000 Concurrent Users

Discord runs stateful Guild (server) processes on the BEAM VM, using ETS for fast in-memory lookups and Rust NIFs for sorted-set member list updates.

### Stack Transitions
- {'fromTech': 'Python/Tornado', 'toTech': 'Elixir (BEAM) + Rust NIFs', 'year': 2020, 'reason': 'Lightweight actor isolation and predictable soft real-time scheduling'}

### Key Trade-offs
- BEAM scheduler excels at millions of actors, but CPU-heavy work needs Rust NIFs
- In-memory Guild state requires careful failover on node restarts

### Things to Know
- {'term': 'Actor Model (BEAM)', 'explanation': 'A concurrency model where isolated lightweight processes communicate only via asynchronous message passing.'}
- {'term': 'Rust NIF (Native Implemented Function)', 'explanation': 'Compiled native Rust code loaded directly into the Erlang/Elixir runtime for CPU-intensive hot paths.'}

**Source:** [Discord Engineering](https://discord.com/blog/using-rust-to-scale-elixir-for-11-million-concurrent-users)

## Slack: Real-time Messaging at Slack

Slack separates connection termination (Edge Gateways) from channel fan-out (Channel Servers) using consistent hashing so gateway restarts do not drop channel state.

### Stack Transitions
- {'fromTech': 'Monolithic Java Message Server', 'toTech': 'Go Gateways + Channel Servers', 'year': 2022, 'reason': 'Decouple TLS/WebSocket termination from fan-out state'}

### Key Trade-offs
- Extra internal hop between Gateway and Channel Server
- Seamless rolling deploys of edge gateways without mass reconnect storms

### Things to Know
- {'term': 'Consistent Hashing', 'explanation': 'A hashing scheme that minimizes key remapping when servers are added or removed from a cluster.'}
- {'term': 'Message Fan-Out', 'explanation': 'Broadcasting a single incoming event or chat message to thousands of subscribed client connections.'}

**Source:** [Slack Engineering](https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/)

## Figma: How Figma’s multiplayer technology works

Figma uses a central authoritative server per open document to resolve concurrent property edits deterministically without full CRDT tombstone overhead.

### Stack Transitions
- {'fromTech': 'Peer-to-Peer CRDTs', 'toTech': 'Authoritative Document Server', 'year': 2019, 'reason': 'Simpler conflict resolution and smaller memory footprint'}

### Key Trade-offs
- Requires an active server for live collaboration (offline edits queued locally)
- Dramatically simpler than decentralized OT/CRDTs

### Things to Know
- {'term': 'CRDT (Conflict-Free Replicated Data Type)', 'explanation': 'A data structure designed so concurrent updates on different replicas can merge automatically without conflicts.'}
- {'term': 'Last-Writer-Wins (LWW)', 'explanation': 'A conflict resolution rule where the update with the highest server-assigned sequence or timestamp prevails.'}

**Source:** [Figma Engineering](https://www.figma.com/blog/how-figmas-multiplayer-technology-works/)

---

Explore this comparison interactively on [**ArchDiff**](https://archdiff.dev/problem/real-time-messaging).

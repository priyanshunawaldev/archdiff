# Distributed Rate Limiting — Production Trade-offs

Side-by-side comparison of production engineering approaches, stack transitions, and trade-offs.

## Comparison Table

| Company | Scale | Chosen Approach | Stack Transition | Year |
| :--- | :--- | :--- | :--- | :--- |
| **Stripe** | 10,000+ req/s per merchant | Redis-backed token bucket + sliding window rate limiters with fail-open circuit breakers. | In-Memory -> Redis | 2017 |
| **Cloudflare** | 40M+ req/s globally, <1ms overhead | Sliding-window counters stored in local edge PoP memory with asynchronous gossip. | Memcached -> Rust, Pingora | 2022 |
| **Figma** | Millions of active editors | Adaptive concurrency limiting + Redis token buckets keyed by organization. | Nginx -> Redis | 2023 |

## Stripe: Scaling your API with rate limiters

Stripe implemented four distinct rate limiters in Ruby/Redis—request rate, concurrent requests, fleet usage, and worker shedders—to protect downstream payment processors while failing open if Redis degrades.

### Stack Transitions
- {'fromTech': 'In-memory Process Counters', 'toTech': 'Redis Cluster', 'year': 2017, 'reason': 'Coordinate quotas accurately across hundreds of API workers'}

### Key Trade-offs
- Fail-open policy prioritizes payment availability over strict quota enforcement
- Redis Lua scripts keep check-and-decrement atomic in 1 RTT

### Things to Know
- {'term': 'Token Bucket Algorithm', 'explanation': 'A rate-limiting algorithm that refills tokens at a steady rate while allowing short bursts up to bucket capacity.'}
- {'term': 'Fail-Open Policy', 'explanation': 'Allowing traffic through if the rate-limiting store becomes unavailable so an auxiliary service cannot cause a full outage.'}

**Source:** [Stripe Engineering](https://stripe.com/blog/rate-limiters)

## Cloudflare: How we built a global rate limiter at the edge

Cloudflare avoids cross-continent round trips on every HTTP request by keeping rate-limit counters in local PoP memory and asynchronously syncing approximate state.

### Stack Transitions
- {'fromTech': 'Centralized Memcached', 'toTech': 'Edge PoP In-Memory Counters', 'year': 2022, 'reason': 'Zero added latency for global edge traffic'}

### Key Trade-offs
- Eventual consistency across PoPs (slight over-admission during bursts)
- Zero cross-region network hop on the hot path

### Things to Know
- {'term': 'Point of Presence (PoP)', 'explanation': 'A regional edge data center positioned close to end users to terminate connections with minimal network latency.'}
- {'term': 'Sliding Window Counter', 'explanation': 'A rate-limiting technique that interpolates counts across the current and previous time buckets to smooth boundary spikes.'}

**Source:** [Cloudflare Engineering](https://blog.cloudflare.com/counting-things-a-lot-of-different-things/)

## Figma: An alternative approach to rate limiting

Figma combined Redis-backed token buckets for predictable API quotas with adaptive concurrency limits to shed load gracefully during database brownouts.

### Stack Transitions
- {'fromTech': 'Static Nginx Rate Limits', 'toTech': 'Redis Token Bucket + Adaptive Concurrency', 'year': 2023, 'reason': 'Static IP limits penalized shared corporate NATs'}

### Key Trade-offs
- Org-keyed limits prevent noisy neighbors without blocking shared office IPs
- Requires tuning AIMD concurrency parameters per endpoint

### Things to Know
- {'term': 'Adaptive Concurrency Limiting', 'explanation': 'Dynamically adjusting the maximum allowed in-flight requests based on observed downstream latency.'}
- {'term': 'Noisy Neighbor', 'explanation': 'A single tenant whose sudden traffic spike degrades performance for other tenants sharing the same infrastructure.'}

**Source:** [Figma Engineering](https://www.figma.com/blog/an-alternative-approach-to-rate-limiting/)

---

Explore this comparison interactively on [**ArchDiff**](https://archdiff.dev/problem/distributed-rate-limiting).

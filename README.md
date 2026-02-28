# AI-Powered Worker Productivity Dashboard

## Overview

This project is a small production-style web application that simulates a factory productivity monitoring system.

It ingests AI-generated events, stores them in a database, computes productivity metrics, and displays results on a dashboard.

The goal is to demonstrate event-driven data processing, productivity analytics, and scalable architecture in a clear and functional way.

---

## Architecture (Edge → Backend → Dashboard)

Edge (AI/CCTV) → Backend API → Database → Metrics Engine → Dashboard UI

1. **Edge**  
   AI systems or cameras generate events (worker activity, idle, production).
2. **Backend API**  
   Events are received and stored via REST endpoints.
3. **Database**  
   SQLite persists all events and master data.
4. **Metrics Engine**  
   Productivity metrics are computed dynamically from stored data.
5. **Dashboard**  
   React UI displays results in tables and summary views.

This layered design keeps components modular and scalable.

---

## Database Schema

### Workers
- worker_id
- name

Represents employees in the system.

---

### Workstations
- station_id
- name

Represents production locations where work occurs.

---

### Events
- timestamp
- worker_id
- workstation_id
- event_type
- confidence
- count

Events drive analytics:

- `working` → active time
- `idle` → idle time
- `product_count` → production units

All metrics are derived from this event history.

---

## Metric Definitions

### Worker-Level
- **Active Time**: duration of working events
- **Idle Time**: duration without activity
- **Utilization**: active time / total observed time
- **Total Units**: sum of product_count events
- **Units per Hour**: production rate

### Workstation-Level
- **Occupancy Time**: time station was active
- **Utilization**: occupancy / total time
- **Total Units**: output from station
- **Throughput**: units per hour

### Factory-Level
- **Total Production**
- **Average Utilization**
- **Average Production Rate**

Metrics are computed dynamically from stored data (no real-time assumptions).

---

## Handling Connectivity and Data Integrity

### Intermittent Connectivity

Networks may drop or delay events.

Handling strategy:

- events are stored with timestamps
- metrics rely on database (source of truth)
- retries are idempotent (safe to resend)
- no dependency on arrival order

Data integrity is preserved even with temporary network issues.

---

### Duplicate Events

Duplicates can occur due to retries.

Handling strategy:

- database constraints prevent exact duplicates
- ingestion is idempotent
- metrics are computed from unique stored events

This avoids double counting.

---

### Out-of-Order Timestamps

Events may arrive late.

Handling strategy:

- metrics sorted by timestamp
- dynamic time-gap calculations
- database-driven analytics

Order of arrival does not affect results.

---

## Model Management (Conceptual)

If AI models were part of production, management would include:

### Model Versioning

- store version metadata
- track performance metrics
- support rollback
- maintain compatibility

Versioning enables controlled evolution of models.

---

### Model Drift Detection

Drift occurs when model performance degrades.

Detection strategy:

- monitor prediction distributions
- track error rates
- compare with baseline data
- trigger alerts

Drift detection ensures model reliability.

---

### Retraining Strategy

When drift is detected:

1. collect recent labeled data
2. train updated model
3. validate performance
4. deploy new version
5. track version metadata

This keeps models adaptive and accurate.

---

## Scalability

### 5 Cameras → 100+ Cameras

The architecture scales because:

- API is stateless
- database handles bulk inserts
- metrics computed on demand
- no real-time streaming requirement

Scaling improvements:

- message queues
- horizontal API scaling
- database indexing
- batch ingestion

---

### Multi-Site Deployment

For multi-site factories:

- site identifier in events
- centralized or partitioned databases
- aggregated metrics
- API gateways

Architecture remains consistent across sites.

---

## Assumptions

- events may arrive late
- database is source of truth
- UI can be minimal
- metrics computed dynamically

These simplify development while meeting requirements.

---

## Tradeoffs

- simplicity over real-time streaming
- SQLite for development (scalable later)
- dynamic metrics instead of caching

Tradeoffs balance functionality and maintainability.

---

## Containerization

Docker support is included.

To run:

```bash
docker-compose up --build

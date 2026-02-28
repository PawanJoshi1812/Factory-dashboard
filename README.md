# AI-Powered Worker Productivity Dashboard

## Overview
This project is a full-stack web application that simulates a factory productivity monitoring system.
It ingests AI-generated events, stores them in SQLite, computes productivity metrics, and displays them on a dashboard.

## Architecture
Edge → Backend → Database → Frontend Dashboard

- Backend: Node.js + Express
- Database: SQLite
- Frontend: React + Vite
- Containerization: Docker

## Database Schema

### Workers
- worker_id
- name

### Workstations
- station_id
- name

### Events
- timestamp
- worker_id
- workstation_id
- event_type
- confidence
- count

## Metrics

### Worker-Level
- Active time
- Idle time
- Utilization
- Total units
- Units per hour

### Workstation-Level
- Occupancy time
- Utilization
- Total units
- Throughput

### Factory-Level
- Total production
- Average utilization
- Average production rate

## Assumptions
- Time difference between events defines active/idle duration
- product_count event increments production
- dummy data is seeded at startup

## How to Run (Without Docker)
Backend:
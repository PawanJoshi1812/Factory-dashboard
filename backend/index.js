const express = require("express");
const cors = require("cors");
const db = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Factory Dashboard Backend Running" });
});

const PORT = 5000;

app.post("/seed", (req, res) => {
  db.serialize(() => {
    // Clear existing data
    db.run("DELETE FROM events");
    db.run("DELETE FROM workers");
    db.run("DELETE FROM workstations");

    // Insert 6 workers
    const workers = [
      { id: "W1", name: "Worker 1" },
      { id: "W2", name: "Worker 2" },
      { id: "W3", name: "Worker 3" },
      { id: "W4", name: "Worker 4" },
      { id: "W5", name: "Worker 5" },
      { id: "W6", name: "Worker 6" },
    ];

    workers.forEach((w) => {
      db.run("INSERT INTO workers (id, name) VALUES (?, ?)", [
        w.id,
        w.name,
      ]);
    });

    // Insert 6 workstations
    const stations = [
      { id: "S1", name: "Assembly" },
      { id: "S2", name: "Packaging" },
      { id: "S3", name: "Inspection" },
      { id: "S4", name: "Welding" },
      { id: "S5", name: "Painting" },
      { id: "S6", name: "Final Check" },
    ];

    stations.forEach((s) => {
      db.run("INSERT INTO workstations (id, name) VALUES (?, ?)", [
        s.id,
        s.name,
      ]);
    });

    // Generate dummy shift events (9 AM to 5 PM)
    const shiftStart = new Date("2026-01-15T09:00:00Z");

    workers.forEach((worker, index) => {
      let currentTime = new Date(shiftStart);

      for (let i = 0; i < 4; i++) {
        // Working event
        db.run(
          `INSERT INTO events (id, timestamp, worker_id, workstation_id, event_type, confidence, count)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            `${worker.id}-work-${i}`,
            currentTime.toISOString(),
            worker.id,
            `S${index + 1}`,
            "working",
            0.95,
            null,
          ]
        );

        // Product count event
        db.run(
          `INSERT INTO events (id, timestamp, worker_id, workstation_id, event_type, confidence, count)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            `${worker.id}-prod-${i}`,
            new Date(currentTime.getTime() + 30 * 60000).toISOString(),
            worker.id,
            `S${index + 1}`,
            "product_count",
            0.98,
            Math.floor(Math.random() * 10) + 5,
          ]
        );

        // Idle event
        db.run(
          `INSERT INTO events (id, timestamp, worker_id, workstation_id, event_type, confidence, count)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            `${worker.id}-idle-${i}`,
            new Date(currentTime.getTime() + 60 * 60000).toISOString(),
            worker.id,
            `S${index + 1}`,
            "idle",
            0.90,
            null,
          ]
        );

        currentTime = new Date(currentTime.getTime() + 90 * 60000);
      }
    });
  });

  res.json({ message: "Database seeded successfully" });
});

app.get("/metrics/workers", (req, res) => {
  const shiftEnd = new Date("2026-01-15T17:00:00Z");

  db.all("SELECT * FROM workers", [], (err, workers) => {
    if (err) return res.status(500).json(err);

    const results = [];

    let completed = 0;

    workers.forEach((worker) => {
      db.all(
        "SELECT * FROM events WHERE worker_id = ? ORDER BY timestamp ASC",
        [worker.id],
        (err, events) => {
          if (err) return res.status(500).json(err);

          let activeTime = 0;
          let idleTime = 0;
          let totalUnits = 0;

          for (let i = 0; i < events.length; i++) {
            const current = events[i];
            const next = events[i + 1];

            const currentTime = new Date(current.timestamp);
            const nextTime = next
              ? new Date(next.timestamp)
              : shiftEnd;

            const duration =
              (nextTime - currentTime) / 1000 / 60; // minutes

            if (current.event_type === "working") {
              activeTime += duration;
            }

            if (current.event_type === "idle") {
              idleTime += duration;
            }

            if (current.event_type === "product_count") {
              totalUnits += current.count || 0;
            }
          }

          const totalTime = activeTime + idleTime;
          const utilization =
            totalTime > 0 ? (activeTime / totalTime) * 100 : 0;

          const unitsPerHour =
            activeTime > 0 ? totalUnits / (activeTime / 60) : 0;

          results.push({
            worker_id: worker.id,
            name: worker.name,
            active_time_minutes: activeTime.toFixed(2),
            idle_time_minutes: idleTime.toFixed(2),
            utilization_percentage: utilization.toFixed(2),
            total_units: totalUnits,
            units_per_hour: unitsPerHour.toFixed(2),
          });

          completed++;
          if (completed === workers.length) {
            res.json(results);
          }
        }
      );
    });
  });
});

app.get("/metrics/workstations", (req, res) => {
  const shiftEnd = new Date("2026-01-15T17:00:00Z");

  db.all("SELECT * FROM workstations", [], (err, stations) => {
    if (err) return res.status(500).json(err);

    const results = [];
    let completed = 0;

    stations.forEach((station) => {
      db.all(
        "SELECT * FROM events WHERE workstation_id = ? ORDER BY timestamp ASC",
        [station.id],
        (err, events) => {
          if (err) return res.status(500).json(err);

          let occupancyTime = 0;
          let totalUnits = 0;

          for (let i = 0; i < events.length; i++) {
            const current = events[i];
            const next = events[i + 1];

            const currentTime = new Date(current.timestamp);
            const nextTime = next
              ? new Date(next.timestamp)
              : shiftEnd;

            const duration =
              (nextTime - currentTime) / 1000 / 60; // minutes

            if (current.event_type === "working") {
              occupancyTime += duration;
            }

            if (current.event_type === "product_count") {
              totalUnits += current.count || 0;
            }
          }

          const totalShiftMinutes = 8 * 60; // 9 AM to 5 PM
          const utilization =
            (occupancyTime / totalShiftMinutes) * 100;

          const throughput =
            occupancyTime > 0
              ? totalUnits / (occupancyTime / 60)
              : 0;

          results.push({
            workstation_id: station.id,
            name: station.name,
            occupancy_time_minutes: occupancyTime.toFixed(2),
            utilization_percentage: utilization.toFixed(2),
            total_units: totalUnits,
            throughput_units_per_hour: throughput.toFixed(2),
          });

          completed++;
          if (completed === stations.length) {
            res.json(results);
          }
        }
      );
    });
  });
});

app.get("/metrics/factory", (req, res) => {
  const shiftEnd = new Date("2026-01-15T17:00:00Z");

  db.all("SELECT * FROM workers", [], (err, workers) => {
    if (err) return res.status(500).json(err);

    let totalActiveTime = 0;
    let totalIdleTime = 0;
    let totalUnits = 0;

    let completed = 0;

    workers.forEach((worker) => {
      db.all(
        "SELECT * FROM events WHERE worker_id = ? ORDER BY timestamp ASC",
        [worker.id],
        (err, events) => {
          if (err) return res.status(500).json(err);

          let activeTime = 0;
          let idleTime = 0;
          let workerUnits = 0;

          for (let i = 0; i < events.length; i++) {
            const current = events[i];
            const next = events[i + 1];

            const currentTime = new Date(current.timestamp);
            const nextTime = next
              ? new Date(next.timestamp)
              : shiftEnd;

            const duration =
              (nextTime - currentTime) / 1000 / 60;

            if (current.event_type === "working") {
              activeTime += duration;
            }

            if (current.event_type === "idle") {
              idleTime += duration;
            }

            if (current.event_type === "product_count") {
              workerUnits += current.count || 0;
            }
          }

          totalActiveTime += activeTime;
          totalIdleTime += idleTime;
          totalUnits += workerUnits;

          completed++;
          if (completed === workers.length) {
            const totalTime = totalActiveTime + totalIdleTime;

            const avgUtilization =
              totalTime > 0
                ? (totalActiveTime / totalTime) * 100
                : 0;

            const avgProductionRate =
              totalActiveTime > 0
                ? totalUnits / (totalActiveTime / 60)
                : 0;

            res.json({
              total_productive_time_minutes: totalActiveTime.toFixed(2),
              total_idle_time_minutes: totalIdleTime.toFixed(2),
              total_units_produced: totalUnits,
              average_utilization_percentage:
                avgUtilization.toFixed(2),
              average_production_rate_units_per_hour:
                avgProductionRate.toFixed(2),
            });
          }
        }
      );
    });
  });
});

app.get("/metrics", (req, res) => {
  db.all("SELECT * FROM events ORDER BY timestamp ASC", (err, events) => {
    if (err) return res.status(500).json({ error: err.message });

    const workerStats = {};
    const stationStats = {};

    let firstTime = null;
    let lastTime = null;

    events.forEach((e) => {
      const time = new Date(e.timestamp).getTime();
      if (!firstTime) firstTime = time;
      lastTime = time;

      if (!workerStats[e.worker_id]) {
        workerStats[e.worker_id] = {
          activeTime: 0,
          idleTime: 0,
          totalUnits: 0,
          lastTime: time,
        };
      }

      const ws = workerStats[e.worker_id];
      const gap = time - ws.lastTime;

      if (gap > 0) {
        if (e.event_type === "working") {
          ws.activeTime += gap;
        } else {
          ws.idleTime += gap;
        }
      }

      ws.lastTime = time;

      if (e.event_type === "product_count") {
        ws.totalUnits += e.count || 0;
      }

      if (!stationStats[e.workstation_id]) {
        stationStats[e.workstation_id] = {
          time: 0,
          totalUnits: 0,
        };
      }

      stationStats[e.workstation_id].time += gap > 0 ? gap : 0;

      if (e.event_type === "product_count") {
        stationStats[e.workstation_id].totalUnits += e.count || 0;
      }
    });

    const totalTime = lastTime && firstTime ? lastTime - firstTime : 0;

    const workers = Object.entries(workerStats).map(([id, s]) => ({
      name: id,
      activeTime: Math.round(s.activeTime / 3600000), // hours
      idleTime: Math.round(s.idleTime / 3600000),
      utilization:
        totalTime > 0
          ? ((s.activeTime / totalTime) * 100).toFixed(2)
          : "0.00",
      totalUnits: s.totalUnits,
      unitsPerHour:
        s.activeTime > 0
          ? (s.totalUnits / (s.activeTime / 3600000)).toFixed(2)
          : "0.00",
    }));

    const stations = Object.entries(stationStats).map(([id, s]) => ({
      name: id,
      occupancyTime: Math.round(s.time / 3600000),
      utilization:
        totalTime > 0
          ? ((s.time / totalTime) * 100).toFixed(2)
          : "0.00",
      totalUnits: s.totalUnits,
      throughput:
        s.time > 0 ? (s.totalUnits / (s.time / 3600000)).toFixed(2) : "0.00",
    }));

    const totalProduction = events
      .filter((e) => e.event_type === "product_count")
      .reduce((sum, e) => sum + (e.count || 0), 0);

    res.json({
      factory: {
        totalProduction,
        avgUtilization:
          workers.length
            ? (
                workers.reduce((s, w) => s + parseFloat(w.utilization), 0) /
                workers.length
              ).toFixed(2)
            : "0.00",
        avgProductionRate:
          totalTime > 0
            ? (totalProduction / (totalTime / 3600000)).toFixed(2)
            : "0.00",
      },
      workers,
      stations,
    });
  });
});

app.post("/production", (req, res) => {
  const { workerId, stationId, units } = req.body;

  if (!workerId || !stationId || !units) {
    return res.status(400).json({ error: "Missing fields" });
  }

  const eventId = `${workerId}-manual-${Date.now()}`;
  const timestamp = new Date().toISOString();

  const query = `
    INSERT INTO events 
    (id, timestamp, worker_id, workstation_id, event_type, confidence, count)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    query,
    [eventId, timestamp, workerId, stationId, "product_count", 1.0, units],
    function (err) {
      if (err) {
        return res.status(500).json(err);
      }

      res.json({ message: "Production event added successfully" });
    }
  );
});

app.post("/events", (req, res) => {
  const { timestamp, worker_id, workstation_id, event_type, confidence, count } = req.body;

  db.run(
    `INSERT INTO events (timestamp, worker_id, workstation_id, event_type, confidence, count)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [timestamp, worker_id, workstation_id, event_type, confidence, count || 0],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "event stored" });
    }
  );
});

app.post("/events", (req, res) => {
  const { timestamp, worker_id, workstation_id, event_type, confidence, count } = req.body;

  db.run(
    `INSERT INTO events (timestamp, worker_id, workstation_id, event_type, confidence, count)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [timestamp, worker_id, workstation_id, event_type, confidence, count || 0],
    (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "event stored" });
    }
  );
});

app.post("/refresh", (req, res) => {
  db.serialize(() => {
    db.run("DELETE FROM workers");
    db.run("DELETE FROM workstations");
    db.run("DELETE FROM events");

    const workers = [
      ["W1", "Worker 1"],
      ["W2", "Worker 2"],
      ["W3", "Worker 3"],
      ["W4", "Worker 4"],
      ["W5", "Worker 5"],
      ["W6", "Worker 6"],
    ];

    const stations = [
      ["S1", "Assembly"],
      ["S2", "Packaging"],
      ["S3", "Inspection"],
      ["S4", "Welding"],
      ["S5", "Painting"],
      ["S6", "Final Check"],
    ];

    workers.forEach((w) =>
      db.run("INSERT INTO workers (id, name) VALUES (?, ?)", w)
    );

    stations.forEach((s) =>
      db.run("INSERT INTO workstations (id, name) VALUES (?, ?)", s)
    );

    res.json({ message: "dummy data refreshed" });
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
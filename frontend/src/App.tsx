import { useEffect, useState } from "react";
import axios from "axios";

function App() {
  const [data, setData] = useState(null);

  useEffect(() => {
    axios
      .get("http://localhost:5000/metrics")
      .then((res) => setData(res.data))
      .catch((err) => console.error(err));
  }, []);

  if (!data) {
    return <div>Loading dashboard...</div>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <h1>Factory Productivity Dashboard</h1>

      <h2>Factory Summary</h2>
      <div>
        <p>Total Production: {data.factory.totalProduction}</p>
        <p>Avg Utilization: {data.factory.avgUtilization}%</p>
        <p>Avg Production Rate: {data.factory.avgProductionRate}</p>
      </div>

      <h2>Workers</h2>
      <table border={1}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Active Time (hrs)</th>
            <th>Idle Time (hrs)</th>
            <th>Utilization %</th>
            <th>Total Units</th>
            <th>Units/Hour</th>
          </tr>
        </thead>
        <tbody>
          {data.workers.map((w, index) => (
            <tr key={index}>
              <td>{w.name}</td>
              <td>{w.activeTime}</td>
              <td>{w.idleTime}</td>
              <td>{w.utilization}%</td>
              <td>{w.totalUnits}</td>
              <td>{w.unitsPerHour}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Workstations</h2>
      <table border={1}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Occupancy (hrs)</th>
            <th>Utilization %</th>
            <th>Total Units</th>
            <th>Throughput</th>
          </tr>
        </thead>
        <tbody>
          {data.stations.map((s, index) => (
            <tr key={index}>
              <td>{s.name}</td>
              <td>{s.occupancyTime}</td>
              <td>{s.utilization}%</td>
              <td>{s.totalUnits}</td>
              <td>{s.throughput}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
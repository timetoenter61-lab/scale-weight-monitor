export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Handle data submission from RS232 app (GET or POST)
    if (pathname === '/data') {
      if (request.method === 'POST') {
        const formData = await request.formData();
        const weight = formData.get('net') || formData.get('weight') || formData.get('value') || '';
        const unit = formData.get('unit') || 'kg';

        if (weight) {
          const data = {
            weight,
            unit,
            timestamp: new Date().toISOString(),
            received_at: Date.now()
          };

          // Store in KV (keep last 100 readings)
          await env.SCALE_DATA.put('latest', JSON.stringify(data));
          
          // Store in history
          const history = JSON.parse(await env.SCALE_DATA.get('history') || '[]');
          history.push(data);
          if (history.length > 100) history.shift();
          await env.SCALE_DATA.put('history', JSON.stringify(history));

          console.log('✅ Scale data received:', data);
          return new Response(JSON.stringify({ success: true, received: data }), {
            headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
          });
        }
      }

      // Handle GET requests with query parameters
      if (request.method === 'GET') {
        const weight = url.searchParams.get('net') || url.searchParams.get('weight') || url.searchParams.get('value') || '';
        const unit = url.searchParams.get('unit') || 'kg';

        if (weight) {
          const data = {
            weight,
            unit,
            timestamp: new Date().toISOString(),
            received_at: Date.now()
          };

          await env.SCALE_DATA.put('latest', JSON.stringify(data));
          
          const history = JSON.parse(await env.SCALE_DATA.get('history') || '[]');
          history.push(data);
          if (history.length > 100) history.shift();
          await env.SCALE_DATA.put('history', JSON.stringify(history));

          console.log('✅ Scale data received:', data);
          return new Response(JSON.stringify({ success: true, received: data }), {
            headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
          });
        }
      }

      return new Response(JSON.stringify({ error: 'No weight parameter provided' }), { status: 400 });
    }

    // API endpoint to get latest reading
    if (pathname === '/api/latest') {
      const data = await env.SCALE_DATA.get('latest');
      return new Response(data || JSON.stringify({ error: 'No data yet' }), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    // API endpoint to get history
    if (pathname === '/api/history') {
      const history = await env.SCALE_DATA.get('history');
      return new Response(history || JSON.stringify([]), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
      });
    }

    // Serve the HTML page for all other requests
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="theme-color" content="#111827" />
  <title>Scale Weight Monitor</title>
  <style>
    :root {
      color-scheme: dark;
      font-family: system-ui, -apple-system, sans-serif;
      background: #111827;
      color: #f3f4f6;
    }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 24px 16px 40px; }
    main { max-width: 480px; margin: 0 auto; }
    h1 { margin: 0 0 8px; font-size: 1.5rem; }
    h2 { margin: 0 0 12px; font-size: 1.1rem; }
    p { line-height: 1.5; }
    .intro, .note { color: #b6c2d2; }
    .intro { margin: 0 0 24px; }
    .note { font-size: 0.9rem; }
    .card {
      background: #1f2937; border: 1px solid #374151;
      border-radius: 14px; padding: 20px; margin-bottom: 16px;
    }
    .reading {
      display: flex; justify-content: center; align-items: baseline;
      flex-wrap: wrap; gap: 8px; padding: 22px 0; text-align: center;
      overflow-wrap: anywhere;
    }
    .weight { font-size: clamp(2.5rem, 11vw, 4rem); font-weight: 700; font-variant-numeric: tabular-nums; }
    .unit { font-size: 1.3rem; color: #b6c2d2; }
    button {
      width: 100%; padding: 14px; border: 0; border-radius: 8px;
      font: inherit; font-weight: 700; cursor: pointer;
      color: #fff; background: #2563eb;
    }
    button:disabled { opacity: 0.45; cursor: not-allowed; }
    button.secondary { background: #374151; }
    button:focus-visible, summary:focus-visible { outline: 3px solid #93c5fd; outline-offset: 3px; }
    .status { min-height: 1.5em; margin: 12px 0 0; }
    .history { max-height: 240px; overflow-y: auto; padding-left: 24px; }
    .history li { padding: 4px 0; overflow-wrap: anywhere; }
    details summary { cursor: pointer; font-weight: 600; }
    .raw, .csv {
      white-space: pre-wrap; overflow-wrap: anywhere; max-height: 180px; overflow-y: auto;
      padding: 12px; border-radius: 8px; background: #111827; color: #d1fae5;
      font: 0.85rem/1.5 monospace;
    }
    .csv { user-select: text; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>Scale Weight Monitor</h1>
      <p class="intro">Configure your RS232 scale app to send data to: <strong>https://kineticmeasure.net/data?net=WEIGHT&unit=kg</strong></p>
    </header>

    <section class="card" aria-labelledby="reading-heading">
      <h2 id="reading-heading">Current reading</h2>
      <div class="reading" aria-live="polite">
        <span id="weight-display" class="weight">--</span>
        <span id="unit-display" class="unit">?</span>
      </div>
      <p id="transfer-status" class="note" role="status">Waiting for a reading from the scale...</p>
      <button id="save-btn" disabled>Save reading</button>
      <p id="save-status" class="note status" role="status"></p>
    </section>

    <section class="card" aria-labelledby="history-heading">
      <h2 id="history-heading">Saved readings</h2>
      <p class="note">Readings are stored and displayed in real-time.</p>
      <p id="history-status" class="note" role="status"></p>
      <ol id="history-list" class="history"></ol>
      <button id="export-btn" class="secondary" disabled>Export readings as CSV</button>
      <div id="csv-backup" hidden>
        <p class="note">Select and copy the CSV below to save it elsewhere.</p>
        <pre id="csv-content" class="csv"></pre>
      </div>
    </section>

    <details class="card">
      <summary>Raw scale data</summary>
      <p class="note">The most recent readings received from the scale appear here.</p>
      <div id="raw-console" class="raw">No data received yet.</div>
    </details>
  </main>

  <script>
    const READINGS_KEY = "scale_readings_v1";
    const weightDisplay = document.getElementById("weight-display");
    const unitDisplay = document.getElementById("unit-display");
    const transferStatus = document.getElementById("transfer-status");
    const saveBtn = document.getElementById("save-btn");
    const saveStatus = document.getElementById("save-status");
    const historyList = document.getElementById("history-list");
    const historyStatus = document.getElementById("history-status");
    const exportBtn = document.getElementById("export-btn");
    const rawConsole = document.getElementById("raw-console");
    const csvBackup = document.getElementById("csv-backup");
    const csvContent = document.getElementById("csv-content");
    const rawReadings = [];

    // Poll for data from server every second
    setInterval(async () => {
      try {
        const response = await fetch('/api/latest');
        const data = await response.json();
        if (data.weight && data.unit) {
          processScaleData(data.weight, data.unit);
        }
      } catch (err) {
        console.error('Error fetching scale data:', err);
      }
    }, 1000);

    function processScaleData(weight, unit) {
      saveStatus.textContent = "";
      const rawLine = \`\${weight} \${unit}\`;
      
      rawReadings.push(rawLine);
      if (rawReadings.length > 30) rawReadings.shift();
      rawConsole.textContent = rawReadings.join("\\n");
      rawConsole.scrollTop = rawConsole.scrollHeight;

      weightDisplay.textContent = weight;
      unitDisplay.textContent = unit;
      saveBtn.disabled = false;
      transferStatus.textContent = "Reading received from the scale.";
    }

    function loadReadings() {
      const saved = localStorage.getItem(READINGS_KEY);
      if (saved === null) return [];
      const readings = JSON.parse(saved);
      if (!Array.isArray(readings) || !readings.every(reading =>
        reading && typeof reading.timestamp === "string" &&
        !Number.isNaN(Date.parse(reading.timestamp)) &&
        typeof reading.weight === "string" && /^[+-]?\\d+(?:\\.\\d+)?$/.test(reading.weight) &&
        typeof reading.unit === "string" && /^(?:kg|g|lb|t|\\?)$/i.test(reading.unit)
      )) {
        throw new Error("Saved readings have an invalid format. Existing data was not changed.");
      }
      return readings;
    }

    function showHistory() {
      try {
        const readings = loadReadings();
        historyList.replaceChildren();
        for (const reading of readings.slice().reverse()) {
          const item = document.createElement("li");
          item.textContent = \`\${new Date(reading.timestamp).toLocaleString()}: \${reading.weight} \${reading.unit}\`;
          historyList.appendChild(item);
        }
        historyStatus.textContent = readings.length ? \`\${readings.length} saved reading(s).\` : "No readings saved yet.";
        exportBtn.disabled = readings.length === 0;
      } catch (err) {
        historyList.replaceChildren();
        historyStatus.textContent = "Cannot read saved readings: " + err.message;
        exportBtn.disabled = true;
      }
    }

    saveBtn.addEventListener("click", () => {
      try {
        const readings = loadReadings();
        readings.push({
          timestamp: new Date().toISOString(),
          weight: weightDisplay.textContent,
          unit: unitDisplay.textContent
        });
        localStorage.setItem(READINGS_KEY, JSON.stringify(readings));
        csvBackup.hidden = true;
        saveStatus.textContent = "Reading saved on this device.";
        showHistory();
      } catch (err) {
        saveStatus.textContent = "Reading was not saved: " + err.message;
      }
    });

    exportBtn.addEventListener("click", () => {
      try {
        const readings = loadReadings();
        const rows = ["timestamp_utc,weight,unit", ...readings.map(reading =>
          [reading.timestamp, reading.weight, reading.unit].join(",")
        )];
        const csv = rows.join("\\r\\n") + "\\r\\n";
        csvContent.textContent = csv;
        csvBackup.hidden = false;
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "scale-readings.csv";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        historyStatus.textContent = "CSV ready below. If a download started, check your downloads and back up the file.";
      } catch (err) {
        historyStatus.textContent = "Export failed: " + err.message;
      }
    });

    showHistory();
  </script>
</body>
</html>`;

    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  }
};

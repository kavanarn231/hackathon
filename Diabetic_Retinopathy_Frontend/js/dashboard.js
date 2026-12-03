/* Calculate local dashboard totals and render recent screening activity. */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const app = window.DRApp;
    const patients = app.getData(app.keys.patients, []);
    const screenings = app.getData(app.keys.screenings, []);
    const counts = { "No DR": 0, "Mild DR": 0, "Severe DR": 0 };
    screenings.forEach(function (screening) {
      if (Object.prototype.hasOwnProperty.call(counts, screening.classification)) counts[screening.classification] += 1;
    });

    document.getElementById("total-patients").textContent = patients.length;
    document.getElementById("total-screenings").textContent = screenings.length;
    document.getElementById("count-no-dr").textContent = counts["No DR"];
    document.getElementById("count-mild-dr").textContent = counts["Mild DR"];
    document.getElementById("count-severe-dr").textContent = counts["Severe DR"];

    const chartArea = document.getElementById("chart-area");
    const classifiedCount = counts["No DR"] + counts["Mild DR"] + counts["Severe DR"];
    if (classifiedCount === 0) {
      chartArea.innerHTML = '<div class="empty-state chart-empty"><div class="empty-state-icon"><i class="fa-solid fa-chart-pie" aria-hidden="true"></i></div><h3>No classified screenings yet</h3><p>Screening results will appear here when an analysis is connected.</p></div>';
    } else if (window.Chart) {
      const canvas = document.getElementById("classification-chart");
      new window.Chart(canvas, {
        type: "doughnut",
        data: {
          labels: ["No DR", "Mild DR", "Severe DR"],
          datasets: [{ data: [counts["No DR"], counts["Mild DR"], counts["Severe DR"]], backgroundColor: ["#23845b", "#e7aa32", "#c74850"], borderWidth: 0, hoverOffset: 5 }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "68%",
          plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, padding: 18, font: { family: "system-ui", size: 11 } } } }
        }
      });
    }

    const patientById = new Map(patients.map(function (patient) { return [patient.id, patient]; }));
    const recent = screenings.slice().sort(function (a, b) { return new Date(b.date) - new Date(a.date); }).slice(0, 5);
    const recentTarget = document.getElementById("recent-activities");
    if (recent.length === 0) {
      recentTarget.innerHTML = '<div class="empty-state"><div class="empty-state-icon"><i class="fa-solid fa-inbox" aria-hidden="true"></i></div><h3>No screening activity yet</h3><p>Upload an image to start a new screening.</p><a class="btn btn-soft btn-sm mt-3" href="upload.html">Start a screening</a></div>';
      return;
    }
    recentTarget.innerHTML = recent.map(function (screening) {
      const patient = patientById.get(screening.patientId);
      const name = patient ? patient.name : "Patient record unavailable";
      return '<a class="activity-item text-decoration-none" href="results.html?id=' + encodeURIComponent(screening.id) + '">' +
        '<span class="activity-icon"><i class="fa-solid fa-eye" aria-hidden="true"></i></span><span><span class="activity-name">' +
        app.escapeHTML(name) + '</span><span class="activity-meta">' + app.escapeHTML(screening.patientId) + ' · <span class="status-badge ' +
        app.getStatusClass(screening.classification) + '">' + app.escapeHTML(screening.classification || "Pending") + '</span></span></span>' +
        '<span class="activity-date">' + app.formatDate(screening.date) + "</span></a>";
    }).join("");
  });
}());

/* Search and filter local screening records, with links to their detail reports. */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const app = window.DRApp;
    const search = document.getElementById("history-search");
    const filter = document.getElementById("history-filter");
    const rows = document.getElementById("history-rows");
    const empty = document.getElementById("history-empty");
    const table = document.getElementById("history-table");
    const count = document.getElementById("history-count");

    function renderHistory() {
      const screenings = app.getData(app.keys.screenings, []).slice().sort(function (a, b) {
        return new Date(b.date) - new Date(a.date);
      });
      const patients = app.getData(app.keys.patients, []);
      const patientById = new Map(patients.map(function (patient) { return [patient.id, patient]; }));
      const query = search.value.trim().toLowerCase();
      const category = filter.value;
      const filtered = screenings.filter(function (screening) {
        const patient = patientById.get(screening.patientId);
        const name = patient ? patient.name : "";
        const matchesQuery = screening.patientId.toLowerCase().includes(query) || name.toLowerCase().includes(query);
        const matchesCategory = category === "All" || (screening.classification || "Pending") === category;
        return matchesQuery && matchesCategory;
      });

      count.textContent = filtered.length + (filtered.length === 1 ? " result" : " results");
      rows.innerHTML = filtered.map(function (screening) {
        const patient = patientById.get(screening.patientId);
        return "<tr><td><span class=\"table-primary-text\">" + app.escapeHTML(screening.patientId) + "</span></td>" +
          "<td>" + app.escapeHTML(patient ? patient.name : "Patient record unavailable") + "</td><td>" + app.formatDate(screening.date) + "</td>" +
          '<td><span class="status-badge ' + app.getStatusClass(screening.classification) + '">' + app.escapeHTML(screening.classification || "Pending") + "</span></td>" +
          '<td><a class="btn btn-sm btn-soft" href="results.html?id=' + encodeURIComponent(screening.id) + '">View details <i class="fa-solid fa-arrow-up-right-from-square ms-1" aria-hidden="true"></i></a></td></tr>';
      }).join("");
      empty.classList.toggle("d-none", filtered.length !== 0);
      table.classList.toggle("d-none", filtered.length === 0);
    }

    search.addEventListener("input", renderHistory);
    filter.addEventListener("change", renderHistory);
    renderHistory();
  });
}());

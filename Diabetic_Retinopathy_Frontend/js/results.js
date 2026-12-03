/* Display one saved screening without inventing analysis or confidence values. */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const app = window.DRApp;
    const screenings = app.getData(app.keys.screenings, []);
    const requestedId = new URLSearchParams(window.location.search).get("id");
    const screening = requestedId
      ? screenings.find(function (item) { return item.id === requestedId; })
      : screenings[screenings.length - 1];
    const missing = document.getElementById("result-missing");
    const report = document.getElementById("screening-report");
    const categories = ["No DR", "Mild DR", "Severe DR"];

    function renderResult() {
      if (!screening) {
        missing.classList.remove("d-none");
        report.classList.add("d-none");
        return;
      }
      missing.classList.add("d-none");
      report.classList.remove("d-none");
      const patient = app.getData(app.keys.patients, []).find(function (record) { return record.id === screening.patientId; });
      document.getElementById("result-screening-id").textContent = screening.id;
      document.getElementById("result-date").textContent = app.formatDate(screening.date);
      document.getElementById("result-patient-id").textContent = screening.patientId;
      document.getElementById("result-patient-name").textContent = patient ? patient.name : "Patient record unavailable";
      document.getElementById("result-patient-age").textContent = patient ? patient.age + " years" : "—";
      document.getElementById("result-patient-gender").textContent = patient ? patient.gender : "—";
      document.getElementById("result-classification").textContent = screening.classification || "Pending";
      document.getElementById("result-classification").className = "status-badge " + app.getStatusClass(screening.classification);
      const image = document.getElementById("result-image");
      if (screening.imageDataUrl) {
        image.src = screening.imageDataUrl;
        image.alt = "Uploaded retina image for screening " + screening.id;
        image.classList.remove("d-none");
        document.getElementById("result-image-empty").classList.add("d-none");
      } else {
        image.removeAttribute("src");
        image.classList.add("d-none");
        document.getElementById("result-image-empty").classList.remove("d-none");
      }
      categories.forEach(function (category) {
        const card = document.querySelector('[data-classification="' + category + '"]');
        const selected = screening.classification === category;
        card.classList.toggle("is-selected", selected);
        card.querySelector("p").textContent = selected ? "Selected classification" :
          (screening.classification === "Pending" ? "Awaiting analysis" : "Not selected");
      });
    }

    // Future analysis integration point: call setClassification("No DR") with a verified result.
    window.setClassification = function (category) {
      if (!categories.includes(category)) {
        throw new Error("Classification must be No DR, Mild DR, or Severe DR.");
      }
      if (!screening) throw new Error("There is no screening record to classify.");
      const allScreenings = app.getData(app.keys.screenings, []);
      const index = allScreenings.findIndex(function (item) { return item.id === screening.id; });
      if (index < 0) throw new Error("The screening record is no longer available.");
      allScreenings[index].classification = category;
      if (!app.setData(app.keys.screenings, allScreenings)) {
        throw new Error("The classification could not be saved to browser storage.");
      }
      screening.classification = category;
      renderResult();
    };

    document.getElementById("print-report").addEventListener("click", function () { window.print(); });
    renderResult();
  });
}());

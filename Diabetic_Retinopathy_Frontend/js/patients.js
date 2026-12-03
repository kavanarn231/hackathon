/* Validate patient registration and manage the local demo patient list. */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const app = window.DRApp;
    const form = document.getElementById("patient-form");
    const search = document.getElementById("patient-search");
    const rows = document.getElementById("patient-rows");
    const empty = document.getElementById("patient-empty");
    const count = document.getElementById("patient-count");
    const confirmButton = document.getElementById("confirm-delete");
    let deleteId = null;
    let deleteModal = null;
    if (window.bootstrap) deleteModal = new window.bootstrap.Modal(document.getElementById("delete-patient-modal"));

    const dateInput = document.getElementById("registration-date");
    dateInput.value = app.getTodayISO();

    function clearErrors() {
      ["name", "age", "gender", "contact"].forEach(function (field) {
        document.getElementById(field + "-error").textContent = "";
      });
    }

    function renderPatients() {
      const patients = app.getData(app.keys.patients, []);
      const query = search.value.trim().toLowerCase();
      const filtered = patients.filter(function (patient) {
        return patient.name.toLowerCase().includes(query) || patient.id.toLowerCase().includes(query);
      });
      count.textContent = filtered.length + (filtered.length === 1 ? " patient" : " patients");
      rows.innerHTML = filtered.map(function (patient) {
        return "<tr><td><span class=\"table-primary-text\">" + app.escapeHTML(patient.id) + "</span></td>" +
          '<td><span class="table-primary-text">' + app.escapeHTML(patient.name) + '</span><span class="table-secondary-text">' + app.escapeHTML(patient.gender) + "</span></td>" +
          "<td>" + app.escapeHTML(patient.age) + "</td><td>" + app.escapeHTML(patient.contact) + "</td><td>" + app.formatDate(patient.registrationDate) + "</td>" +
          '<td><button class="btn btn-sm btn-outline-danger delete-patient" type="button" data-patient-id="' + app.escapeHTML(patient.id) +
          '" aria-label="Delete patient ' + app.escapeHTML(patient.name) + '"><i class="fa-solid fa-trash-can" aria-hidden="true"></i></button></td></tr>';
      }).join("");
      empty.classList.toggle("d-none", filtered.length > 0);
      document.getElementById("patient-table").classList.toggle("d-none", filtered.length === 0);
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearErrors();
      const name = document.getElementById("patient-name").value.trim();
      const age = Number(document.getElementById("patient-age").value);
      const gender = document.getElementById("patient-gender").value;
      const contact = document.getElementById("patient-contact").value.trim();
      let valid = true;
      if (!name) { document.getElementById("name-error").textContent = "Enter the patient's name."; valid = false; }
      if (!Number.isInteger(age) || age < 1 || age > 120) { document.getElementById("age-error").textContent = "Age must be a whole number from 1 to 120."; valid = false; }
      if (!gender) { document.getElementById("gender-error").textContent = "Select a gender."; valid = false; }
      if (!/^\d{10}$/.test(contact)) { document.getElementById("contact-error").textContent = "Enter a valid 10-digit phone number."; valid = false; }
      if (!valid) return;

      const patients = app.getData(app.keys.patients, []);
      const patient = {
        id: app.generateId("DR-", patients, "id"),
        name: name,
        age: age,
        gender: gender,
        contact: contact,
        registrationDate: dateInput.value
      };
      if (!app.setData(app.keys.patients, patients.concat(patient))) {
        app.showToast("Patient could not be saved. Browser storage may be full or unavailable.", "error");
        return;
      }
      form.reset();
      dateInput.value = app.getTodayISO();
      renderPatients();
      app.showToast("Patient registered successfully.", "success");
    });

    search.addEventListener("input", renderPatients);
    rows.addEventListener("click", function (event) {
      const button = event.target.closest(".delete-patient");
      if (!button) return;
      deleteId = button.dataset.patientId;
      if (deleteModal) deleteModal.show();
    });
    confirmButton.addEventListener("click", function () {
      if (!deleteId) return;
      const patients = app.getData(app.keys.patients, []);
      if (!app.setData(app.keys.patients, patients.filter(function (patient) { return patient.id !== deleteId; }))) {
        app.showToast("Patient could not be deleted. Browser storage may be unavailable.", "error");
        return;
      }
      deleteId = null;
      if (deleteModal) deleteModal.hide();
      renderPatients();
      app.showToast("Patient deleted.", "success");
    });

    renderPatients();
  });
}());

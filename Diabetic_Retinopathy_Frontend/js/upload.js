/* Check a selected fundus image and save a pending local screening record. */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    const app = window.DRApp;
    const form = document.getElementById("upload-form");
    const select = document.getElementById("patient-select");
    const fileInput = document.getElementById("retina-image");
    const dropZone = document.getElementById("drop-zone");
    const preview = document.getElementById("upload-preview");
    const previewImage = document.getElementById("preview-image");
    const errorBox = document.getElementById("file-error");
    const submitButton = document.getElementById("submit-screening");
    const removeButton = document.getElementById("remove-image");
    const maxBytes = 5 * 1024 * 1024;
    let selectedFile = null;
    let previewDataUrl = "";

    function loadPatients() {
      const patients = app.getData(app.keys.patients, []);
      if (patients.length === 0) {
        document.getElementById("no-patients-message").classList.remove("d-none");
        select.disabled = true;
        return;
      }
      select.innerHTML = '<option value="">Choose a patient</option>' + patients.map(function (patient) {
        return '<option value="' + app.escapeHTML(patient.id) + '">' + app.escapeHTML(patient.id + " — " + patient.name) + "</option>";
      }).join("");
    }

    function updateSubmitState() {
      submitButton.disabled = !(select.value && selectedFile);
    }

    function clearSelectedImage() {
      selectedFile = null;
      previewDataUrl = "";
      fileInput.value = "";
      preview.classList.add("d-none");
      errorBox.textContent = "";
      updateSubmitState();
    }

    function showFile(file) {
      errorBox.textContent = "";
      if (!file) return;
      const extension = file.name.split(".").pop().toLowerCase();
      if (!["jpg", "jpeg", "png"].includes(extension) || !["image/jpeg", "image/png"].includes(file.type)) {
        clearSelectedImage();
        errorBox.textContent = "Choose a JPG, JPEG, or PNG image.";
        return;
      }
      if (file.size > maxBytes) {
        clearSelectedImage();
        errorBox.textContent = "This image exceeds the 5 MB maximum. Choose a smaller file.";
        return;
      }
      selectedFile = file;
      submitButton.disabled = true;
      preview.classList.add("d-none");
      document.getElementById("preview-file-name").textContent = file.name;
      document.getElementById("preview-file-size").textContent = (file.size / (1024 * 1024)).toFixed(2) + " MB";
      const reader = new FileReader();
      reader.addEventListener("load", function () {
        previewDataUrl = String(reader.result);
        previewImage.src = previewDataUrl;
        preview.classList.remove("d-none");
        updateSubmitState();
      });
      reader.addEventListener("error", function () {
        clearSelectedImage();
        errorBox.textContent = "The selected image could not be read. Please choose another file.";
      });
      reader.readAsDataURL(file);
    }

    fileInput.addEventListener("change", function () { showFile(fileInput.files[0]); });
    select.addEventListener("change", updateSubmitState);
    removeButton.addEventListener("click", clearSelectedImage);
    dropZone.addEventListener("click", function () { fileInput.click(); });
    dropZone.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); fileInput.click(); }
    });
    ["dragenter", "dragover"].forEach(function (eventName) {
      dropZone.addEventListener(eventName, function (event) { event.preventDefault(); dropZone.classList.add("is-dragging"); });
    });
    ["dragleave", "drop"].forEach(function (eventName) {
      dropZone.addEventListener(eventName, function (event) { event.preventDefault(); dropZone.classList.remove("is-dragging"); });
    });
    dropZone.addEventListener("drop", function (event) {
      const file = event.dataTransfer.files[0];
      if (file) showFile(file);
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!select.value || !selectedFile) return;
      const patients = app.getData(app.keys.patients, []);
      if (!patients.some(function (patient) { return patient.id === select.value; })) {
        errorBox.textContent = "That patient is no longer available. Refresh and select a patient again.";
        return;
      }
      const screenings = app.getData(app.keys.screenings, []);
      const screening = {
        id: app.generateId("SCR-", screenings, "id"),
        patientId: select.value,
        date: new Date().toISOString(),
        imageName: selectedFile.name,
        imageDataUrl: selectedFile.size <= 1024 * 1024 ? previewDataUrl : "",
        classification: "Pending"
      };
      if (!app.setData(app.keys.screenings, screenings.concat(screening))) {
        if (screening.imageDataUrl) {
          screening.imageDataUrl = "";
          if (!app.setData(app.keys.screenings, screenings.concat(screening))) {
            app.showToast("Screening could not be saved. Browser storage may be full or unavailable.", "error");
            return;
          }
          app.showToast("Screening saved without its image preview because browser storage is limited.", "warning");
        } else {
          app.showToast("Screening could not be saved. Browser storage may be full or unavailable.", "error");
          return;
        }
      } else if (selectedFile.size > 1024 * 1024) {
        app.showToast("Screening saved. The image is too large to keep in local storage, so its preview will not persist.", "warning");
      }
      window.location.href = "results.html?id=" + encodeURIComponent(screening.id);
    });

    loadPatients();
    updateSubmitState();
  });
}());

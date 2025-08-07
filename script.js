// === Tracker stage names ===
const stages = [
  "Created",
  "Leather Hard",
  "Trimmed",
  "Bisque Fired",
  "Glazed",
  "Glaze Fired",
  "Completed"
];

// === Pastel background colors for each project row ===
const pastelColors = [
  '#FFEBEE', '#FFF3E0', '#FFFDE7', '#E8F5E9',
  '#E3F2FD', '#F3E5F5', '#E0F7FA'
];

// === Get references to form and container ===
const form = document.getElementById("pieceForm");
const piecesDiv = document.getElementById("pieces");

// === Load saved pieces from localStorage ===
let piecesData = JSON.parse(localStorage.getItem("ceramicPieces")) || [];

// === Save all pieces to localStorage ===
function saveToStorage() {
  localStorage.setItem("ceramicPieces", JSON.stringify(piecesData));
}

// === Create an <img> element from base64 string ===
function createImageElement(base64) {
  const img = document.createElement("img");
  img.src = base64;
  return img;
}

// === Rebuild all pieces on screen ===
function renderPieces() {
  piecesDiv.innerHTML = "";

  piecesData.forEach((data, i) => {
    const piece = document.createElement("div");
    piece.className = "piece-wrapper";
    piece.style.backgroundColor = pastelColors[i % pastelColors.length];

    // === Edit/Delete buttons ===
    const controls = document.createElement("div");
    controls.className = "piece-controls";
    const editBtn = document.createElement("button");
    editBtn.textContent = "✏️";
    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "🗑️";
    controls.appendChild(editBtn);
    controls.appendChild(deleteBtn);
    piece.appendChild(controls);

    // === Title and inputs ===
    const title = document.createElement("h3");
    title.textContent = `${data.name} (${data.clay})`;

    const nameInput = document.createElement("input");
    const clayInput = document.createElement("input");
    nameInput.value = data.name;
    clayInput.value = data.clay;
    nameInput.style.display = "none";
    clayInput.style.display = "none";

    piece.appendChild(title);
    piece.appendChild(nameInput);
    piece.appendChild(clayInput);

    // === Tracker ===
    const tracker = document.createElement("div");
    tracker.className = "tracker";
    const stageCircles = [];

    stages.forEach((stage, index) => {
const wrapper = document.createElement("div");
wrapper.className = "stage-wrapper";
wrapper.style.display = "flex";
wrapper.style.flexDirection = "column";
wrapper.style.alignItems = "center";
wrapper.style.width = "60px";

// Circle
const circle = document.createElement("div");
circle.className = "stage";
circle.dataset.index = index;
circle.title = stage;
if (!data.image || index !== data.stage) {
  circle.textContent = index + 1;
}
if (index <= data.stage) circle.classList.add("active");

// NEW: Stage name label
const label = document.createElement("span");
label.textContent = stage;
label.style.fontSize = "10px";
label.style.marginTop = "4px";
label.style.textAlign = "center";

// Date input
const dateInput = document.createElement("input");
dateInput.type = "text";
dateInput.className = `date-label-${index}`;
dateInput.readOnly = true;
dateInput.value = data.timestamps[stage] || "";

wrapper.appendChild(circle);
wrapper.appendChild(label);      // ✅ Add this line
wrapper.appendChild(dateInput);
tracker.appendChild(wrapper);
stageCircles.push(circle);


      // === Click to update stage ===
      circle.addEventListener("click", () => {
        const current = parseInt(circle.dataset.index);

        stageCircles.forEach((c, i) => {
          c.classList.toggle("active", i <= current);
          if (data.image && c.querySelector("img")) {
            c.textContent = i + 1;
          }
        });

        data.stage = current;

        if ((stage === "Bisque Fired" || stage === "Glazed") && !data.timestamps[stage]) {
          const now = new Date().toLocaleDateString();
          data.timestamps[stage] = now;
          dateInput.value = now;
        }

        if (data.image) {
          const img = createImageElement(data.image);
          const target = stageCircles[current];
          target.innerHTML = "";
          target.appendChild(img);
        }

        saveToStorage();
      });
    });

    piece.appendChild(tracker);

    // === Upload photo ===
    const upload = document.createElement("input");
    upload.type = "file";
    upload.accept = "image/*";
    upload.className = "upload-photo";

    upload.addEventListener("change", function () {
      const file = this.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function (e) {
        const base64 = e.target.result;
        data.image = base64;

        stageCircles.forEach((c, i) => {
          if (c.querySelector("img")) c.textContent = i + 1;
        });

        const img = createImageElement(base64);
        const current = data.stage;
        const target = stageCircles[current];
        target.innerHTML = "";
        target.appendChild(img);

        saveToStorage();
      };
      reader.readAsDataURL(file);
    });

    piece.appendChild(upload);

    // === Notes ===
    const notesArea = document.createElement("textarea");
    notesArea.className = "notes-area";
    notesArea.placeholder = "Notes – e.g. cracking issues, glazing, tips...";
    notesArea.value = data.notes || "";
    notesArea.addEventListener("input", () => {
      data.notes = notesArea.value.trim();
      saveToStorage();
    });
    piece.appendChild(notesArea);

    // === Initial photo display ===
    if (data.image) {
      const img = createImageElement(data.image);
      stageCircles[data.stage].innerHTML = "";
      stageCircles[data.stage].appendChild(img);
    }

    // === Delete functionality ===
    deleteBtn.addEventListener("click", () => {
      piecesData.splice(i, 1);
      saveToStorage();
      renderPieces();
    });

    // === Edit/save toggle ===
    let editing = false;
    editBtn.addEventListener("click", () => {
      if (!editing) {
        nameInput.style.display = "inline-block";
        clayInput.style.display = "inline-block";
        title.style.display = "none";
        editBtn.textContent = "💾";
        const allInputs = piece.querySelectorAll("input[type='text']");
        allInputs.forEach(input => input.readOnly = false);
        editing = true;
      } else {
        data.name = nameInput.value.trim();
        data.clay = clayInput.value.trim();
        title.textContent = `${data.name} (${data.clay})`;
        nameInput.style.display = "none";
        clayInput.style.display = "none";
        title.style.display = "block";
        editBtn.textContent = "✏️";
        editing = false;

        const allDateInputs = piece.querySelectorAll("input[class^='date-label-']");
        allDateInputs.forEach(input => {
          const index = input.className.match(/date-label-(\d)/)[1];
          const stageName = stages[parseInt(index)];
          data.timestamps[stageName] = input.value.trim();
          input.readOnly = true;
        });

        saveToStorage();
      }
    });

    piecesDiv.appendChild(piece);
  });
}

// === Add new piece via form ===
form.addEventListener("submit", function (e) {
  e.preventDefault();

  const name = document.getElementById("pieceName").value.trim();
  const clay = document.getElementById("clayType").value.trim();

  if (!name || !clay) return;

  const newPiece = {
    name,
    clay,
    stage: 0,
    image: null,
    notes: "",
    timestamps: { Created: new Date().toLocaleDateString() }
  };

  piecesData.push(newPiece);
  saveToStorage();
  renderPieces();
  form.reset();
});

renderPieces();

/* ============================================================================
   CERAMIC PIECE TRACKER - Main Application Script
   ============================================================================ */

// ============================================================================
// CONSTANTS & CONFIGURATION
// ============================================================================

// Key used to store ceramic pieces data in the browser's localStorage
const STORAGE_KEY = "ceramicPieces";

// Array of all possible stages a ceramic piece can go through, in order
// Each stage represents a step in the ceramic workflow from creation to completion
const STAGES = [
  "Created",        // Stage 0: Initial creation of the piece
  "Leather Hard",   // Stage 1: Clay has dried to leather-hard consistency
  "Trimmed",        // Stage 2: Piece has been trimmed and refined
  "Bisque Fired",   // Stage 3: First firing in the kiln
  "Glazed",         // Stage 4: Piece has been glazed
  "Glaze Fired",    // Stage 5: Final firing to set the glaze
  "Completed"       // Stage 6: Piece is finished and ready
];

// Array of pastel background colors that cycle through for each piece card
// This helps visually distinguish between different pieces in the list
const PASTEL_COLORS = [
  "#FFEBEE", "#FFF3E0", "#FFFDE7", "#E8F5E9",
  "#E3F2FD", "#F3E5F5", "#E0F7FA"
];

// ============================================================================
// DOM REFERENCES
// ============================================================================

// Reference to the form element where users add new ceramic pieces
const form = document.getElementById("pieceForm");

// Reference to the container div where all piece cards are displayed
const piecesDiv = document.getElementById("pieces");

// ============================================================================
// STATE MANAGEMENT
// ============================================================================

// Global array that holds all the ceramic piece data in memory
let piecesData = [];

/**
 * Loads ceramic pieces data from the browser's localStorage
 * If no data exists or there's an error, starts with an empty array
 */
function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    piecesData = stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error("Failed to load data from storage:", error);
    piecesData = [];
  }
}

/**
 * Saves the current pieces data to the browser's localStorage
 * This persists the data so it survives page refreshes
 */
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(piecesData));
  } catch (error) {
    console.error("Failed to save data to storage:", error);
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Creates a DOM element with specified properties and child elements
 * This is a helper function to reduce repetitive DOM creation code
 * 
 * @param {string} tag - The HTML tag name (e.g., 'div', 'button')
 * @param {Object} props - Properties to set on the element (className, style, etc.)
 * @param {...any} children - Child elements or text to append
 * @returns {HTMLElement} The created DOM element
 */
function createElement(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  
  // Apply all properties to the element
  Object.entries(props).forEach(([key, value]) => {
    if (key === 'style' && typeof value === 'object') {
      // Handle style objects specially by merging them
      Object.assign(element.style, value);
    } else if (key === 'dataset') {
      // Handle dataset properties specially
      Object.assign(element.dataset, value);
    } else {
      // Set other properties directly
      element[key] = value;
    }
  });
  
  // Append all child elements or text nodes
  children.forEach(child => {
    if (child != null) {
      if (typeof child === "string") {
        // Create text node for string children
        element.appendChild(document.createTextNode(child));
      } else {
        // Append DOM element children directly
        element.appendChild(child);
      }
    }
  });
  
  return element;
}

/**
 * Creates an image element from a base64 data URL
 * Used for displaying photo thumbnails in the stage circles
 * 
 * @param {string} base64 - The base64 encoded image data
 * @returns {HTMLImageElement} An img element with the image loaded
 */
function createImageElement(base64) {
  const img = createElement("img", { src: base64 });
  return img;
}

/**
 * Formats a date object into a user-friendly string
 * Uses the browser's locale settings for date formatting
 * 
 * @param {Date} date - The date to format (defaults to current date)
 * @returns {string} Formatted date string (e.g., "12/25/2023")
 */
function formatDate(date = new Date()) {
  return date.toLocaleDateString();
}

// ============================================================================
// STAGE TRACKER COMPONENT
// ============================================================================

/**
 * Class that manages the visual stage tracker for a single ceramic piece
 * Handles the circles, labels, and date inputs for each stage
 */
class StageTracker {
  /**
   * Creates a new stage tracker for a ceramic piece
   * 
   * @param {Object} data - The piece data object containing stage info
   * @param {Function} onStageChange - Callback function when stage changes
   */
  constructor(data, onStageChange) {
    this.data = data;                    // Reference to the piece data
    this.onStageChange = onStageChange;  // Callback for stage changes
    this.stageCircles = [];              // Array to track all stage circle elements
    this.element = this.build();         // Build the tracker UI
  }
  
  /**
   * Builds the complete stage tracker UI
   * Creates all stage circles, labels, and date inputs
   * 
   * @returns {HTMLElement} The complete tracker element
   */
  build() {
    const tracker = createElement("div", { className: "tracker" });
    
    // Create a wrapper for each stage (circle + label + date input)
    STAGES.forEach((stageLabel, index) => {
      const wrapper = this.createStageWrapper(stageLabel, index);
      tracker.appendChild(wrapper);
    });
    
    return tracker;
  }
  
  /**
   * Creates a wrapper element for a single stage
   * Contains the circle, label, and date input vertically arranged
   * 
   * @param {string} stageLabel - The name of the stage
   * @param {number} index - The index of the stage
   * @returns {HTMLElement} The stage wrapper element
   */
  createStageWrapper(stageLabel, index) {
    const wrapper = createElement("div", {
      className: "stage-wrapper",
      style: { 
        display: "flex", 
        flexDirection: "column", 
        alignItems: "center", 
        width: "60px" 
      }
    });
    
    // Create the three components of each stage
    const circle = this.createStageCircle(stageLabel, index);
    const label = this.createStageLabel(stageLabel);
    const dateInput = this.createDateInput(index, stageLabel);
    
    // Assemble the stage wrapper
    wrapper.appendChild(circle);
    wrapper.appendChild(label);
    wrapper.appendChild(dateInput);
    
    return wrapper;
  }
  
  /**
   * Creates a clickable stage circle element
   * Shows either a number or an image, and handles click events
   * 
   * @param {string} stageLabel - The name of the stage
   * @param {number} index - The index of the stage
   * @returns {HTMLElement} The stage circle element
   */
  createStageCircle(stageLabel, index) {
    const circle = createElement("div", {
      className: "stage",
      title: stageLabel,  // Tooltip showing stage name
      dataset: { index: String(index) }  // Store index for click handling
    });
    
    // Set initial content - show number if no image or not current stage
    if (!this.data.image || index !== this.data.stage) {
      circle.textContent = String(index + 1);
    }
    
    // Mark circles up to current stage as active (filled green)
    if (index <= this.data.stage) {
      circle.classList.add("active");
    }
    
    // Add click handler to update stage when clicked
    circle.addEventListener("click", () => this.handleStageClick(index, stageLabel));
    
    // Store reference to this circle for later updates
    this.stageCircles.push(circle);
    return circle;
  }
  
  /**
   * Creates the text label below each stage circle
   * Shows the stage name in small text
   * 
   * @param {string} stageLabel - The name of the stage
   * @returns {HTMLElement} The label element
   */
  createStageLabel(stageLabel) {
    return createElement("span", {
      textContent: stageLabel,
      style: { 
        fontSize: "11px", 
        marginTop: "8px", 
        textAlign: "center" 
      }
    });
  }
  
  /**
   * Creates the date input field below each stage label
   * Shows when that stage was completed (read-only by default)
   * 
   * @param {number} index - The stage index
   * @param {string} stageLabel - The stage name
   * @returns {HTMLInputElement} The date input element
   */
  createDateInput(index, stageLabel) {
    return createElement("input", {
      type: "text",
      className: `date-label-${index}`,  // Class name for finding this input later
      readOnly: true,                     // Read-only unless editing
      value: this.data.timestamps[stageLabel] || ""  // Show existing date or empty
    });
  }
  
  /**
   * Handles when a user clicks on a stage circle
   * Updates the active stage, timestamps, and image placement
   * 
   * @param {number} index - The clicked stage index
   * @param {string} stageLabel - The clicked stage name
   */
  handleStageClick(index, stageLabel) {
    // Update the visual active state of all circles
    this.stageCircles.forEach((circle, i) => {
      // Make circles up to clicked stage active (filled)
      circle.classList.toggle("active", i <= index);
      
      // Reset any circles with images back to numbers
      if (this.data.image && circle.querySelector("img")) {
        circle.textContent = String(i + 1);
      }
    });
    
    // Update the piece data to reflect new stage
    this.data.stage = index;
    
    // Auto-stamp dates for important kiln stages (first time only)
    if ((stageLabel === "Bisque Fired" || stageLabel === "Glazed") && 
        !this.data.timestamps[stageLabel]) {
      const now = formatDate();
      this.data.timestamps[stageLabel] = now;
      this.updateDateInput(index, now);
    }
    
    // If there's an image, place it in the newly selected stage
    if (this.data.image) {
      this.placeImageInStage(index);
    }
    
    // Notify parent component that data has changed
    if (this.onStageChange) {
      this.onStageChange();
    }
  }
  
  /**
   * Updates the date input field for a specific stage
   * Used when auto-stamping dates for kiln stages
   * 
   * @param {number} index - The stage index
   * @param {string} value - The date value to set
   */
  updateDateInput(index, value) {
    const dateInput = this.element.querySelector(`.date-label-${index}`);
    if (dateInput) {
      dateInput.value = value;
    }
  }
  
  /**
   * Places the piece's image in a specific stage circle
   * Clears the circle and inserts the image thumbnail
   * 
   * @param {number} stageIndex - The stage to place the image in
   */
  placeImageInStage(stageIndex) {
    const targetCircle = this.stageCircles[stageIndex];
    if (targetCircle) {
      targetCircle.innerHTML = "";  // Clear existing content
      const img = createImageElement(this.data.image);
      targetCircle.appendChild(img);
    }
  }
  
  /**
   * Updates the image displayed in the tracker
   * Resets all circles to numbers and places image in current stage
   * 
   * @param {string} imageData - Base64 encoded image data
   */
  updateImage(imageData) {
    this.data.image = imageData;
    
    // Reset all circles that contain images back to numbers
    this.stageCircles.forEach((circle, i) => {
      if (circle.querySelector("img")) {
        circle.textContent = String(i + 1);
      }
    });
    
    // Place the new image in the current active stage
    if (imageData) {
      this.placeImageInStage(this.data.stage);
    }
  }
  
  /**
   * Returns the tracker DOM element for mounting
   * 
   * @returns {HTMLElement} The tracker element
   */
  getElement() {
    return this.element;
  }
}

// ============================================================================
// PIECE CARD COMPONENT
// ============================================================================

/**
 * Class that manages a single ceramic piece card
 * Handles the complete UI for one piece including controls, tracker, and notes
 */
class PieceCard {
  /**
   * Creates a new piece card for a ceramic piece
   * 
   * @param {Object} data - The piece data object
   * @param {number} index - The index of this piece in the pieces array
   * @param {Function} onDelete - Callback function when piece is deleted
   * @param {Function} onUpdate - Callback function when piece data changes
   */
  constructor(data, index, onDelete, onUpdate) {
    this.data = data;              // Reference to the piece data
    this.index = index;            // Position in the pieces array
    this.onDelete = onDelete;      // Callback for deletion
    this.onUpdate = onUpdate;      // Callback for updates
    this.isEditing = false;        // Whether the card is in edit mode
    this.element = this.build();   // Build the complete card UI
  }
  
  /**
   * Builds the complete piece card UI
   * Creates all sections: controls, header, tracker, photo upload, and notes
   * 
   * @returns {HTMLElement} The complete card element
   */
  build() {
    const card = createElement("div", {
      className: "piece-wrapper",
      style: { backgroundColor: PASTEL_COLORS[this.index % PASTEL_COLORS.length] }
    });
    
    // Add all the main sections of the card
    card.appendChild(this.createControls());    // Edit/delete buttons
    card.appendChild(this.createHeader());      // Title and edit inputs
    card.appendChild(this.createTracker());     // Stage progress tracker
    card.appendChild(this.createPhotoUpload()); // Photo upload button
    card.appendChild(this.createNotes());       // Notes textarea
    
    // If this piece already has an image, display it in the current stage
    if (this.data.image) {
      this.tracker.updateImage(this.data.image);
    }
    
    return card;
  }
  
  /**
   * Creates the control buttons (edit and delete) at the top of the card
   * 
   * @returns {HTMLElement} The controls container
   */
  createControls() {
    const controls = createElement("div", { className: "piece-controls" });
    
    // Create edit button (pencil icon)
    const editBtn = createElement("button", { 
      textContent: "✏️", 
      title: "Edit" 
    });
    editBtn.addEventListener("click", () => this.toggleEdit());
    
    // Create delete button (trash icon)
    const deleteBtn = createElement("button", { 
      textContent: "🗑️", 
      title: "Delete" 
    });
    deleteBtn.addEventListener("click", () => this.handleDelete());
    
    // Add both buttons to controls container
    controls.appendChild(editBtn);
    controls.appendChild(deleteBtn);
    
    return controls;
  }
  
  /**
   * Creates the header section with title and hidden edit inputs
   * Shows the piece name and clay type, with hidden inputs for editing
   * 
   * @returns {HTMLElement} The header container
   */
  createHeader() {
    // Create the visible title (piece name + clay type)
    const title = createElement("h3", { 
      textContent: `${this.data.name} (${this.data.clay})` 
    });
    
    // Create hidden input for editing the piece name
    this.nameInput = createElement("input", { 
      value: this.data.name,
      style: { display: "none" }  // Hidden by default
    });
    
    // Create hidden input for editing the clay type
    this.clayInput = createElement("input", { 
      value: this.data.clay,
      style: { display: "none" }  // Hidden by default
    });
    
    // Assemble the header
    const header = createElement("div");
    header.appendChild(title);
    header.appendChild(this.nameInput);
    header.appendChild(this.clayInput);
    
    // Store reference to title for later updates
    this.titleElement = title;
    return header;
  }
  
  /**
   * Creates the stage tracker component for this piece
   * Shows the progress through all ceramic stages
   * 
   * @returns {HTMLElement} The tracker element
   */
  createTracker() {
    // Create tracker with callback to save data when stages change
    this.tracker = new StageTracker(this.data, () => {
      if (this.onUpdate) this.onUpdate();
    });
    return this.tracker.getElement();
  }
  
  /**
   * Creates the photo upload input for this piece
   * Allows users to upload photos that become stage thumbnails
   * 
   * @returns {HTMLInputElement} The file input element
   */
  createPhotoUpload() {
    const upload = createElement("input", {
      type: "file",
      accept: "image/*",  // Only accept image files
      className: "upload-photo"
    });
    
    // Handle when user selects a photo file
    upload.addEventListener("change", (e) => this.handlePhotoUpload(e));
    return upload;
  }
  
  /**
   * Creates the notes textarea for this piece
   * Allows users to add detailed notes about the piece
   * 
   * @returns {HTMLTextAreaElement} The notes textarea
   */
  createNotes() {
    this.notesArea = createElement("textarea", {
      className: "notes-area",
      placeholder: "Notes – e.g. cracking issues, glazing, tips...",
      value: this.data.notes || ""  // Show existing notes or empty
    });
    
    // Save notes as user types (auto-save)
    this.notesArea.addEventListener("input", () => {
      this.data.notes = this.notesArea.value.trim();
      if (this.onUpdate) this.onUpdate();
    });
    
    return this.notesArea;
  }
  
  /**
   * Handles when a user uploads a photo for this piece
   * Converts the file to base64 and displays it in the current stage
   * 
   * @param {Event} event - The file input change event
   */
  handlePhotoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;  // No file selected
    
    // Read the file as base64 data URL
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result;
      if (typeof base64 === "string") {
        // Update the tracker to show the new image
        this.tracker.updateImage(base64);
        
        // Notify parent to save the updated data
        if (this.onUpdate) this.onUpdate();
      }
    };
    reader.readAsDataURL(file);
  }
  
  /**
   * Toggles between view mode and edit mode for this card
   * Switches between showing title and showing edit inputs
   */
  toggleEdit() {
    if (!this.isEditing) {
      this.enterEditMode();
    } else {
      this.exitEditMode();
    }
  }
  
  /**
   * Enters edit mode - shows edit inputs and hides title
   * Makes date inputs editable and changes button to save icon
   */
  enterEditMode() {
    // Show the edit inputs
    this.nameInput.style.display = "inline-block";
    this.clayInput.style.display = "inline-block";
    this.titleElement.style.display = "none";
    
    // Change edit button to save button
    const editBtn = this.element.querySelector("button");
    if (editBtn) editBtn.textContent = "💾";
    
    // Make all date inputs editable
    const dateInputs = this.element.querySelectorAll("input[type='text']");
    dateInputs.forEach(input => { input.readOnly = false; });
    
    this.isEditing = true;
  }
  
  /**
   * Exits edit mode - saves changes and returns to view mode
   * Updates the piece data and hides edit inputs
   */
  exitEditMode() {
    // Save the edited values
    this.data.name = this.nameInput.value.trim();
    this.data.clay = this.clayInput.value.trim();
    
    // Update the visible title
    this.titleElement.textContent = `${this.data.name} (${this.data.clay})`;
    
    // Hide edit inputs and show title
    this.nameInput.style.display = "none";
    this.clayInput.style.display = "none";
    this.titleElement.style.display = "block";
    
    // Change save button back to edit button
    const editBtn = this.element.querySelector("button");
    if (editBtn) editBtn.textContent = "✏️";
    
    // Save any changes made to date inputs
    const dateInputs = this.element.querySelectorAll("input[class^='date-label-']");
    dateInputs.forEach(input => {
      const match = input.className.match(/date-label-(\d+)/);
      if (match) {
        const idx = parseInt(match[1], 10);
        const stageName = STAGES[idx];
        this.data.timestamps[stageName] = input.value.trim();
        input.readOnly = true;  // Make read-only again
      }
    });
    
    this.isEditing = false;
    
    // Notify parent to save the updated data
    if (this.onUpdate) this.onUpdate();
  }
  
  /**
   * Handles when the delete button is clicked
   * Calls the onDelete callback to remove this piece
   */
  handleDelete() {
    if (this.onDelete) {
      this.onDelete(this.index);
    }
  }
  
  /**
   * Returns the card DOM element for mounting
   * 
   * @returns {HTMLElement} The card element
   */
  getElement() {
    return this.element;
  }
}

// ============================================================================
// MAIN APPLICATION CLASS
// ============================================================================

/**
 * Main application class that manages the entire ceramic tracker
 * Handles data loading/saving, form submission, and rendering all pieces
 */
class CeramicTracker {
  /**
   * Creates a new ceramic tracker application
   * Initializes data, sets up event listeners, and renders the UI
   */
  constructor() {
    this.piecesData = [];  // Array to hold all ceramic pieces
    this.init();           // Initialize the application
  }
  
  /**
   * Initializes the application
   * Loads data, sets up event handlers, and renders the initial view
   */
  init() {
    this.loadData();           // Load saved pieces from storage
    this.setupEventListeners(); // Set up form submission handler
    this.render();             // Display all pieces
  }
  
  /**
   * Loads ceramic pieces data from localStorage
   * If no data exists, starts with an empty array
   */
  loadData() {
    this.piecesData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  }
  
  /**
   * Saves the current pieces data to localStorage
   * This persists the data between browser sessions
   */
  saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.piecesData));
  }
  
  /**
   * Sets up all event listeners for the application
   * Currently handles form submission for adding new pieces
   */
  setupEventListeners() {
    form.addEventListener("submit", (e) => this.handleFormSubmit(e));
  }
  
  /**
   * Handles when the user submits the form to add a new piece
   * Creates a new piece object and adds it to the pieces array
   * 
   * @param {Event} event - The form submit event
   */
  handleFormSubmit(event) {
    event.preventDefault();  // Prevent page reload
    
    // Get the form input values
    const name = document.getElementById("pieceName").value.trim();
    const clay = document.getElementById("clayType").value.trim();
    
    // Don't create piece if name or clay type is empty
    if (!name || !clay) return;
    
    // Create a new piece object with default values
    const newPiece = {
      name,                                    // Piece name from form
      clay,                                    // Clay type from form
      stage: 0,                                // Start at first stage (Created)
      image: null,                             // No image initially
      notes: "",                               // Empty notes initially
      timestamps: { Created: formatDate() }    // Auto-stamp creation date
    };
    
    // Add the new piece to our data array
    this.piecesData.push(newPiece);
    
    // Save to storage and re-render the UI
    this.saveData();
    this.render();
    
    // Clear the form for the next piece
    form.reset();
  }
  
  /**
   * Renders all ceramic pieces in the UI
   * Clears the container and creates a card for each piece
   */
  render() {
    // Clear the container before re-rendering
    piecesDiv.innerHTML = "";
    
    // Create a card for each piece in the data array
    this.piecesData.forEach((data, index) => {
      const card = new PieceCard(
        data,                                    // The piece data
        index,                                   // Position in array
        (index) => this.deletePiece(index),      // Delete callback
        () => this.saveData()                    // Update callback
      );
      
      // Add the card to the display container
      piecesDiv.appendChild(card.getElement());
    });
  }
  
  /**
   * Deletes a piece from the pieces array
   * Removes the piece at the specified index and re-renders
   * 
   * @param {number} index - The index of the piece to delete
   */
  deletePiece(index) {
    this.piecesData.splice(index, 1);  // Remove piece from array
    this.saveData();                    // Save updated data
    this.render();                      // Re-render the UI
  }
}

// ============================================================================
// INITIALIZATION
// ============================================================================

// Start the application when the DOM is fully loaded
// This ensures all HTML elements exist before we try to access them
document.addEventListener("DOMContentLoaded", () => {
  new CeramicTracker();
});

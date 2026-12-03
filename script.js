// Local browser storage lets the demo account and item posts stay saved when the page is refreshed.
// One storage key holds the signed-in account, while another holds all found and lost posts.
const STORAGE_KEY = "lostFoundUser";

const signInButton = document.getElementById("google-signin-btn");
const authStatus = document.getElementById("auth-status");

// Reads the signed-in demo account from browser storage and returns null if it cannot be read.
function getSavedUser() {
  try {
    const savedUser = localStorage.getItem(STORAGE_KEY);
    return savedUser ? JSON.parse(savedUser) : null;
  } catch (error) {
    return null;
  }
}

const POSTS_KEY = "lostFoundPosts";

// Reads saved item posts and uses an empty list if no posts exist or the storage cannot be read.
function loadPosts() {
  try {
    const saved = localStorage.getItem(POSTS_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
}

// Creates an HTML element and adds its CSS class and text when those values are provided.
function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

// Adds one labeled detail line to an item card when that detail has a value.
function addLine(card, label, value) {
  if (!value) {
    return;
  }
  const line = makeElement("p");
  line.appendChild(makeElement("strong", "", label + ": "));
  line.appendChild(document.createTextNode(value));
  card.appendChild(line);
}

const CARD_LINES = {
  found: [
    ["Category", "category"],
    ["Date and time found", "dateTime"],
    ["Place found", "place"],
    ["Found by", "finderName"],
    ["Description", "description"],
    ["Email", "email"],
    ["Mobile", "mobile"],
    ["Social media", "social"],
  ],
  lost: [
    ["Category", "category"],
    ["Date and time lost", "dateTime"],
    ["Last seen", "place"],
    ["Owner", "ownerName"],
    ["Description", "description"],
    ["Email", "email"],
    ["Mobile", "mobile"],
    ["Social media", "social"],
  ],
};

// Builds the visible card for one found or lost post, including its status and owner controls.
function buildPostCard(post) {
  const card = makeElement("article", "item-card item-" + post.type);
  card.dataset.postId = post.id;

  if (post.photo) {
    const photo = makeElement("img", "card-photo");
    photo.src = post.photo;
    photo.alt = "Photo of " + post.itemName;
    card.appendChild(photo);
  }

  card.appendChild(makeElement("h3", "", post.itemName));
  const statusClass = isClosed(post)
    ? "status-label status-closed"
    : "status-label";
  card.appendChild(makeElement("span", statusClass, post.status));

  (CARD_LINES[post.type] || []).forEach(function (pair) {
    addLine(card, pair[0], post[pair[1]]);
  });

  const user = getSavedUser();
  const isMine = user && post.postedBy && post.postedBy === user.email;

  if (post.status === "Open" && isMine) {
    const word = post.type === "found" ? "Returned" : "Resolved";
    const closeButton = makeElement("button", "close-btn", "Mark as " + word);
    closeButton.type = "button";
    closeButton.dataset.action = "close";
    closeButton.setAttribute(
      "aria-label",
      "Mark as " + word + ": " + post.itemName,
    );
    card.appendChild(closeButton);
  }

  return card;
}

// Reads the search box and turns the entered text into lowercase text for easy matching.
function getSearchText() {
  const box = document.getElementById("search-input");
  return box ? box.value.trim().toLowerCase() : "";
}

// Checks whether a post name, description, or place contains the user's search words.
function matchesSearch(post, searchText) {
  if (searchText === "") {
    return true;
  }
  return [post.itemName, post.description, post.place].some(function (value) {
    return (value || "").toLowerCase().includes(searchText);
  });
}

// Connects the search box to the live board refresh when the user types.
function setupSearch() {
  const box = document.getElementById("search-input");

  if (!box) {
    return;
  }

  box.addEventListener("input", function () {
    redrawAll();
  });
}

// Removes the text currently entered in the search box.
function clearSearch() {
  const box = document.getElementById("search-input");
  if (box) {
    box.value = "";
  }
}

// Clears the search, category, location, date, and Today/All filter choices.
function resetFilters() {
  clearSearch();

  [
    "category-filter",
    "location-filter",
    "date-filter",
  ].forEach(function (id) {
    const control = document.getElementById(id);
    if (control) {
      control.value = "";
    }
  });

  setToggle(false);
}

// Creates the current date as YYYY-MM-DD using the user's local calendar.
function getLocalDateString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// Reads every active dashboard filter and puts it into one object for matching posts.
function getFilters() {
  const category = document.getElementById("category-filter");
  const location = document.getElementById("location-filter");
  const date = document.getElementById("date-filter");
  const todayBtn = document.getElementById("today-btn");

  return {
    category: category ? category.value : "",
    location: location ? location.value.trim().toLowerCase() : "",
    date: date ? date.value : "",
    todayOnly: todayBtn
      ? todayBtn.getAttribute("aria-pressed") === "true"
      : false,
  };
}

// Checks whether one post matches the selected category, location, date, and Today filters.
function matchesFilters(post, filters) {
  const postDate = (post.dateTime || "").slice(0, 10);

  if (filters.category !== "" && post.category !== filters.category) {
    return false;
  }
  if (
    filters.location !== "" &&
    !(post.place || "").toLowerCase().includes(filters.location)
  ) {
    return false;
  }
  if (filters.date !== "" && postDate !== filters.date) {
    return false;
  }
  if (filters.todayOnly && postDate !== getLocalDateString()) {
    return false;
  }
  return true;
}

// Checks whether a post has been marked Returned or Resolved.
function isClosed(post) {
  return post.status === "Returned" || post.status === "Resolved";
}

// Decides whether an open post belongs in Found or Lost, or whether a closed post belongs in the archive.
function belongsToSection(post, section) {
  if (section === "closed") {
    return isClosed(post);
  }
  return post.type === section && !isClosed(post);
}

// Filters the posts for one section, creates their cards, and shows the correct empty message.
function renderPosts(section) {
  const list = document.getElementById(section + "-list");
  const emptyMessage = document.getElementById(section + "-empty");

  if (!list || !emptyMessage) {
    return;
  }

  const searchText = getSearchText();
  const filters = getFilters();
  const allInSection = loadPosts().filter(function (post) {
    return belongsToSection(post, section);
  });
  const posts = allInSection.filter(function (post) {
    return matchesSearch(post, searchText) && matchesFilters(post, filters);
  });

  list.replaceChildren();
  posts.forEach(function (post) {
    list.appendChild(buildPostCard(post));
  });

  if (allInSection.length === 0) {
    emptyMessage.textContent =
      section === "closed"
        ? "No returned or resolved items yet."
        : "No " + section + " items yet.";
  } else {
    emptyMessage.textContent = "No matching items found.";
  }
  emptyMessage.hidden = posts.length > 0;
}
document.addEventListener("DOMContentLoaded", function () {
  redrawAll();
  setupSearch();
  setupToggle();
  setupFilters();
});

document.addEventListener("click", function (event) {
  const button = event.target.closest('[data-action="close"]');
  if (!button) {
    return;
  }
  const card = button.closest(".item-card");
  closePost(card.dataset.postId, card);
});

// Redraws every Found, Lost, and closed-post section after data or filters change.
function redrawAll() {
  renderPosts("found");
  renderPosts("lost");
  renderPosts("closed");
}

// Changes an open post to Returned or Resolved after confirmation and saves the result.
function closePost(postId, card) {
  const posts = loadPosts();
  const post = posts.find(function (item) {
    return String(item.id) === postId;
  });

  if (!post || isClosed(post)) {
    return;
  }

  const word = post.type === "found" ? "Returned" : "Resolved";
  if (
    !confirm(
      'Mark "' + post.itemName + '" as ' + word + "? This cannot be undone.",
    )
  ) {
    return;
  }

  post.status = word;

  if (!savePosts(posts)) {
    let note = card.querySelector(".card-error");
    if (!note) {
      note = makeElement("p", "error-message card-error");
      note.setAttribute("role", "alert");
      card.appendChild(note);
    }
    note.textContent = "Could not save. Browser storage may be full.";
    return;
  }

  redrawAll();
  const moved = document.querySelector('[data-post-id="' + postId + '"]');
  if (moved) {
    moved.tabIndex = -1;
    moved.focus();
  }
}

// Updates the Today and All buttons to show which date option is active.
function setToggle(todayOn) {
  const todayBtn = document.getElementById("today-btn");
  const allBtn = document.getElementById("all-btn");
  if (!todayBtn || !allBtn) {
    return;
  }
  todayBtn.setAttribute("aria-pressed", String(todayOn));
  allBtn.setAttribute("aria-pressed", String(!todayOn));
}

// Connects the Today and All buttons and clears the separate date field when needed.
function setupToggle() {
  const todayBtn = document.getElementById("today-btn");
  const allBtn = document.getElementById("all-btn");
  const dateBox = document.getElementById("date-filter");
  if (!todayBtn || !allBtn || !dateBox) {
    return;
  }
  todayBtn.addEventListener("click", function () {
    dateBox.value = "";
    setToggle(true);
    redrawAll();
  });
  allBtn.addEventListener("click", function () {
    dateBox.value = "";
    setToggle(false);
    redrawAll();
  });
}

// Connects all dashboard filters and the Clear filters button to board redraws.
function setupFilters() {
  const category = document.getElementById("category-filter");
  const location = document.getElementById("location-filter");
  const date = document.getElementById("date-filter");
  const clearButton = document.getElementById("clear-filters-btn");

  if (!category || !location || !date) {
    return;
  }

  category.addEventListener("change", redrawAll);
  location.addEventListener("input", redrawAll);
  date.addEventListener("input", function () {
    if (date.value !== "") {
      setToggle(false);
    }
    redrawAll();
  });
  if (clearButton) {
    clearButton.addEventListener("click", function () {
      resetFilters();
      redrawAll();
    });
  }
}

// Collects the found-item form values and creates a saved post object.
function createFoundPost(form, photoData) {
  const data = new FormData(form);
  const user = getSavedUser();

  return {
    id: Date.now(),
    type: "found",
    status: "Open",
    postedBy: user ? user.email : "",
    itemName: data.get("itemName").trim(),
    category: data.get("category"),
    dateTime: data.get("dateTime"),
    place: data.get("place").trim(),
    finderName: data.get("finderName").trim(),
    description: data.get("description").trim(),
    email: data.get("email").trim(),
    mobile: data.get("mobile").trim(),
    social: data.get("social").trim(),
    photo: photoData,
  };
}

// Saves a completed found-item submission and updates the board after storage succeeds.
function saveFoundPost(form, dialog) {
  const file = document.getElementById("found-photo").files[0];
  const isId =
    document.getElementById("found-category").value === "IDs & Documents";
  const errorSpot = document.getElementById("found-form-error");
  const button = document.getElementById("found-submit-btn");

  errorSpot.textContent = "";
  button.disabled = true;

  const photoStep = file ? shrinkPhoto(file, 800, isId) : Promise.resolve(null);

  photoStep
    .then(function (photoData) {
      const posts = loadPosts();
      posts.unshift(createFoundPost(form, photoData));
      if (savePosts(posts)) {
        resetFilters();
        dialog.close();
        redrawAll();
      } else {
        errorSpot.textContent = "Could not save. Browser storage may be full.";
      }
    })
    .catch(function () {
      errorSpot.textContent =
        "Could not read the photo. Try a different image.";
    })
    .finally(function () {
      button.disabled = false;
    });
}

// Collects the lost-item form values and creates a saved post object.
function createLostPost(form, photoData) {
  const data = new FormData(form);
  const user = getSavedUser();

  return {
    id: Date.now(),
    type: "lost",
    status: "Open",
    postedBy: user ? user.email : "",
    itemName: data.get("itemName").trim(),
    category: data.get("category"),
    dateTime: data.get("dateTime"),
    place: data.get("place").trim(),
    ownerName: data.get("ownerName").trim(),
    description: data.get("description").trim(),
    email: data.get("email").trim(),
    mobile: data.get("mobile").trim(),
    social: data.get("social").trim(),
    photo: photoData,
  };
}

// Handles an optional lost-item photo and saves the completed submission to the board.
function saveLostPost(form, dialog) {
  const file = document.getElementById("lost-photo").files[0];
  const isId =
    document.getElementById("lost-category").value === "IDs & Documents";
  const errorSpot = document.getElementById("lost-form-error");
  const button = document.getElementById("lost-submit-btn");

  errorSpot.textContent = "";
  button.disabled = true;

  const photoStep = file ? shrinkPhoto(file, 800, isId) : Promise.resolve(null);

  photoStep
    .then(function (photoData) {
      const posts = loadPosts();
      posts.unshift(createLostPost(form, photoData));
      if (savePosts(posts)) {
        resetFilters();
        dialog.close();
        redrawAll();
      } else {
        errorSpot.textContent = "Could not save. Browser storage may be full.";
      }
    })
    .catch(function () {
      errorSpot.textContent =
        "Could not read the photo. Try a different image.";
    })
    .finally(function () {
      button.disabled = false;
    });
}

// Saves the complete post list to browser storage and reports whether it succeeded.
function savePosts(posts) {
  try {
    localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    return true;
  } catch (error) {
    return false;
  }
}

// Sends visitors who are not signed in back to the login page before they can use the dashboard.
function requireLogin() {
  if (!getSavedUser()) {
    window.location.replace("index.html");
  }
}

if (signInButton && getSavedUser()) {
  window.location.replace("app.html");
}

// Saves the selected demo account, announces the sign-in, and opens the dashboard.
function signInAs(account) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(account));
    } catch (error) {
        authStatus.textContent = "Sign-in failed. Please allow browser storage.";
        return;
    }

    authStatus.textContent = "Signing in as " + account.name + "...";

    setTimeout(function () {
        window.location.href = "app.html";
    }, 1000);
}

// Opens and closes the demo-account dialog and connects the account choices to sign-in.
function setupAccountChooser() {
    const dialog = document.getElementById("account-dialog");
    const cancelButton = document.getElementById("account-cancel-btn");

    if (!signInButton || !dialog || !cancelButton) {
        return;
    }

    signInButton.addEventListener("click", function () {
        dialog.showModal();
    });

    cancelButton.addEventListener("click", function () {
        dialog.close();
    });

    dialog.querySelectorAll(".account-option").forEach(function (option) {
        option.addEventListener("click", function () {
            dialog.close();
            signInAs({ name: option.dataset.name, email: option.dataset.email });
        });
    });
}

document.addEventListener("DOMContentLoaded", setupAccountChooser);

// Displays the signed-in account name and email in the dashboard header.
function showProfile() {
  const user = getSavedUser();
  const nameElement = document.getElementById("profile-name");
  const emailElement = document.getElementById("profile-email");

  if (user && nameElement && emailElement) {
    nameElement.textContent = user.name;
    emailElement.textContent = user.email;
  }
}

document.addEventListener("DOMContentLoaded", showProfile);

// Removes the saved demo account and returns the user to the login page.
function signOut() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Could not clear the saved session.", error);
  }
  window.location.replace("index.html");
}

document.addEventListener("DOMContentLoaded", function () {
  const signOutButton = document.getElementById("signout-btn");

  if (signOutButton) {
    signOutButton.addEventListener("click", signOut);
  }
});

// Displays a validation message beside a field and marks the field as invalid.
function showError(fieldId, message) {
  const field = document.getElementById(fieldId);
  const errorElement = document.getElementById(fieldId + "-error");

  errorElement.textContent = message;
  field.setAttribute("aria-invalid", "true");
}

// Removes one field's validation message and clears its invalid state.
function clearError(fieldId) {
  const field = document.getElementById(fieldId);
  const errorElement = document.getElementById(fieldId + "-error");

  errorElement.textContent = "";
  field.removeAttribute("aria-invalid");
}

const REQUIRED_FIELDS = {
  found: [
    ["name", "Enter the item name."],
    ["category", "Select a category."],
    ["datetime", "Enter the date and time found."],
    ["place", "Enter the place found."],
    ["finder", "Enter the finder name."],
    ["description", "Enter a description."],
    ["email", "Enter your email."],
    ["mobile", "Enter your mobile number."],
  ],
  lost: [
    ["name", "Enter the item name."],
    ["category", "Select a category."],
    ["description", "Enter a description."],
    ["place", "Enter the last-seen location."],
    ["datetime", "Enter the date and time lost."],
    ["owner", "Enter the owner name."],
    ["email", "Enter your email."],
    ["mobile", "Enter your mobile number."],
  ],
};

// Checks all required fields for a found or lost form and focuses the first empty field later.
function validateRequired(prefix) {
  let firstInvalid = null;
  REQUIRED_FIELDS[prefix].forEach(function (pair) {
    const id = prefix + "-" + pair[0];
    const field = document.getElementById(id);
    if (field.value.trim() === "") {
      showError(id, pair[1]);
      firstInvalid = firstInvalid || field;
    } else {
      clearError(id);
    }
  });
  return firstInvalid;
}

const FORMAT_CHECKS = [
  {
    field: "datetime",
    message: "The date and time cannot be in the future.",
    isBad: function (v) {
      return new Date(v) > new Date();
    },
  },
  {
    field: "email",
    message: "Enter a valid email, like name@example.com.",
    isBad: function (v) {
      return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    },
  },
  {
    field: "mobile",
    message: "Use +639XXXXXXXXX or 09XXXXXXXXX.",
    isBad: function (v) {
      return !/^(\+639|09)\d{9}$/.test(v);
    },
  },
  {
    field: "social",
    message: "Social media must be 50 characters or fewer.",
    isBad: function (v) {
      return v.length > 50;
    },
  },
];

// Checks date, email, mobile, and social-media formats for the selected report form.
function validateFormats(prefix, firstInvalid) {
  FORMAT_CHECKS.forEach(function (rule) {
    const id = prefix + "-" + rule.field;
    const field = document.getElementById(id);
    const value = field.value.trim();

    if (value === "") {
      return;
    }

    if (rule.isBad(value)) {
      showError(id, rule.message);
      firstInvalid = firstInvalid || field;
    } else {
      clearError(id);
    }
  });
  return firstInvalid;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

// Rejects unsupported or oversized photos and keeps track of the first invalid field.
function validatePhoto(prefix, firstInvalid) {
  const id = prefix + "-photo";
  const field = document.getElementById(id);
  const file = field.files[0];

  if (!file) {
    return firstInvalid;
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    showError(id, "Photo must be a JPG, PNG, or WebP file.");
  } else if (file.size > MAX_PHOTO_BYTES) {
    showError(id, "Photo must be 5 MB or smaller.");
  } else {
    clearError(id);
    return firstInvalid;
  }
  return firstInvalid || field;
}

// Requires a confirmation for non-document photos, but not for blurred document photos.
function validatePhotoConfirmation(prefix, firstInvalid) {
  const category = document.getElementById(prefix + "-category").value;
  const photo = document.getElementById(prefix + "-photo").files[0];
  const checkbox = document.getElementById(prefix + "-photo-confirmation");
  const needsConfirmation =
    Boolean(photo) &&
    category !== "" &&
    category !== "IDs & Documents";

  if (needsConfirmation && !checkbox.checked) {
    showError(
      checkbox.id,
      "Confirm that the photo does not show an ID or personal document.",
    );
    return firstInvalid || checkbox;
  }

  clearError(checkbox.id);
  return firstInvalid;
}

// Shows a temporary image preview and clears it when the dialog closes.
function setupPhotoPreview(prefix) {
  const input = document.getElementById(prefix + "-photo");
  const preview = document.getElementById(prefix + "-photo-preview");
  const dialog = document.getElementById(prefix + "-dialog");

  if (!input || !preview || !dialog) {
    return;
  }

  function clearPreview() {
    if (preview.src) {
      URL.revokeObjectURL(preview.src);
    }
    preview.removeAttribute("src");
    preview.hidden = true;
  }

  input.addEventListener("change", function () {
    clearPreview();
    const file = input.files[0];
    if (file && ALLOWED_TYPES.includes(file.type)) {
      preview.src = URL.createObjectURL(file);
      preview.hidden = false;
    }
  });

  dialog.addEventListener("close", clearPreview);
}

document.addEventListener("DOMContentLoaded", function () {
  setupPhotoPreview("found");
  setupPhotoPreview("lost");
});

// Resizes a photo for storage and permanently blurs document photos when required.
function shrinkPhoto(file, maxWidth, blur) {
  return new Promise(function (resolve, reject) {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = function () {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      if (blur) {
        const small = document.createElement("canvas");
        small.width = Math.max(1, Math.round(canvas.width / 25));
        small.height = Math.max(1, Math.round(canvas.height / 25));
        small
          .getContext("2d")
          .drawImage(canvas, 0, 0, small.width, small.height);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
      }

      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };

    img.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read the image."));
    };

    img.src = url;
  });
}

// Connects one report dialog's open, cancel, reset, and submit behavior.
function setupDialog(prefix, openButtonId, onValid) {
  const dialog = document.getElementById(prefix + "-dialog");
  const form = document.getElementById(prefix + "-form");
  const openButton = document.getElementById(openButtonId);
  const cancelButton = document.getElementById(prefix + "-cancel-btn");
  const category = document.getElementById(prefix + "-category");
  const photo = document.getElementById(prefix + "-photo");
  const photoConfirmation = document.getElementById(
    prefix + "-photo-confirmation",
  );

  if (
    !dialog ||
    !form ||
    !openButton ||
    !cancelButton ||
    !category ||
    !photo ||
    !photoConfirmation
  ) {
    return;
  }

  openButton.addEventListener("click", function () {
    dialog.showModal();
  });

  cancelButton.addEventListener("click", function () {
    dialog.close();
  });

  photoConfirmation.addEventListener("change", function () {
    if (photoConfirmation.checked) {
      clearError(photoConfirmation.id);
    }
  });

  category.addEventListener("change", function () {
    if (category.value === "IDs & Documents") {
      clearError(photoConfirmation.id);
    }
  });

  photo.addEventListener("change", function () {
    if (!photo.files[0]) {
      clearError(photoConfirmation.id);
    }
  });

  dialog.addEventListener("close", function () {
    form.reset();
    REQUIRED_FIELDS[prefix].forEach(function (pair) {
      clearError(prefix + "-" + pair[0]);
    });
    FORMAT_CHECKS.forEach(function (rule) {
      clearError(prefix + "-" + rule.field);
    });
    clearError(prefix + "-photo");
    clearError(prefix + "-photo-confirmation");
    document.getElementById(prefix + "-form-error").textContent = "";
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    let firstInvalid = validateRequired(prefix);
    firstInvalid = validateFormats(prefix, firstInvalid);
    firstInvalid = validatePhoto(prefix, firstInvalid);
    firstInvalid = validatePhotoConfirmation(prefix, firstInvalid);

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }
    onValid(form, dialog);
  });
}

document.addEventListener("DOMContentLoaded", function () {
  setupDialog("found", "report-found-btn", saveFoundPost);
  setupDialog("lost", "report-lost-btn", saveLostPost);
});

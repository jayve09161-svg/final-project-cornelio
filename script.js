const STORAGE_KEY = "lostFoundUser";

const DEMO_USER = {
    name: "Userjv",
    email: "userjv@example.com"
};

const signInButton = document.getElementById("google-signin-btn");
const authStatus = document.getElementById("auth-status");

function getSavedUser() {
    try {
        const savedUser = localStorage.getItem(STORAGE_KEY);
        return savedUser ? JSON.parse(savedUser) : null;
    } catch (error) {
        return null;
    }
}

const POSTS_KEY = "lostFoundPosts";

function loadPosts() {
    try {
        const saved = localStorage.getItem(POSTS_KEY);
        return saved ? JSON.parse(saved) : [];
    } catch (error) {
        return [];
    }
}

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

function addLine(card, label, value) {
    if (!value) {
        return;
    }
    const line = makeElement("p");
    line.appendChild(makeElement("strong", "", label + ": "));
    line.appendChild(document.createTextNode(value));
    card.appendChild(line);
}

const CARD_LINES = [
    ["Category", "category"], ["Date and time found", "dateTime"],
    ["Place found", "place"], ["Found by", "finderName"],
    ["Drop-off point", "dropoff"], ["Description", "description"],
    ["Email", "email"], ["Mobile", "mobile"], ["Social media", "social"]
];

function buildPostCard(post) {
    const card = makeElement("article", "item-card");
    card.dataset.postId = post.id;

    if (post.photo) {
        const photo = makeElement("img", "card-photo");
        photo.src = post.photo;
        photo.alt = "Photo of " + post.itemName;
        card.appendChild(photo);
    }

    card.appendChild(makeElement("h3", "", post.itemName));
    card.appendChild(makeElement("span", "status-label", post.status));

    CARD_LINES.forEach(function (pair) {
        addLine(card, pair[0], post[pair[1]]);
    });

    return card;
}

function renderFoundPosts() {
    const list = document.getElementById("found-list");
    const emptyMessage = document.getElementById("found-empty");

    if (!list || !emptyMessage) {
        return;
    }

    const posts = loadPosts().filter(function (post) {
        return post.type === "found";
    });

    list.replaceChildren();
    posts.forEach(function (post) {
        list.appendChild(buildPostCard(post));
    });
    emptyMessage.hidden = posts.length > 0;
}

document.addEventListener("DOMContentLoaded", renderFoundPosts);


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
        dropoff: data.get("dropoff").trim(),
        email: data.get("email").trim(),
        mobile: data.get("mobile").trim(),
        social: data.get("social").trim(),
        photo: photoData
    };
}

function saveFoundPost(form, dialog) {
    const file = document.getElementById("found-photo").files[0];
    const isId = document.getElementById("found-category").value === "IDs & Documents";
    const errorSpot = document.getElementById("found-form-error");
    const button = document.getElementById("found-submit-btn");

    errorSpot.textContent = "";
    button.disabled = true;

    shrinkPhoto(file, 800, isId).then(function (photoData) {
        const posts = loadPosts();
        posts.unshift(createFoundPost(form, photoData));
        if (savePosts(posts)) {
            dialog.close();
            renderFoundPosts();
        } else {
            errorSpot.textContent = "Could not save. Browser storage may be full.";
        }
    }).catch(function () {
        errorSpot.textContent = "Could not read the photo. Try a different image.";
    }).finally(function () {
        button.disabled = false;
    });
}

function savePosts(posts) {
    try {
        localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
        return true;
    } catch (error) {
        return false;
    }
}

function requireLogin() {
    if (!getSavedUser()) {
        window.location.replace("index.html");
    }
}

if (signInButton && getSavedUser()) {
    window.location.replace("app.html");
}

if (signInButton) {
    signInButton.addEventListener("click", function () {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_USER));
        } catch (error) {
            authStatus.textContent = "Sign-in failed. Please allow browser storage.";
            return;
        }

        authStatus.textContent = "Signing in as " + DEMO_USER.name + "...";

        setTimeout(function () {
            window.location.href = "app.html";
        }, 1000);
    });
}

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

function showError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const errorElement = document.getElementById(fieldId + "-error");

    errorElement.textContent = message;
    field.setAttribute("aria-invalid", "true");
}

function clearError(fieldId) {
    const field = document.getElementById(fieldId);
    const errorElement = document.getElementById(fieldId + "-error");

    errorElement.textContent = "";
    field.removeAttribute("aria-invalid");
}

const REQUIRED_FIELDS = {
    found: [
        ["name", "Enter the item name."], ["category", "Select a category."],
        ["datetime", "Enter the date and time found."], ["place", "Enter the place found."],
        ["finder", "Enter the finder name."], ["description", "Enter a description."],
        ["photo", "Choose a photo."], ["dropoff", "Enter the drop-off point."],
        ["email", "Enter your email."], ["mobile", "Enter your mobile number."]
    ],
    lost: [
        ["name", "Enter the item name."], ["category", "Select a category."],
        ["description", "Enter a description."], ["place", "Enter the last-seen location."],
        ["datetime", "Enter the date and time lost."], ["owner", "Enter the owner name."],
        ["email", "Enter your email."], ["mobile", "Enter your mobile number."]
    ]
};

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
        id: "found-datetime",
        message: "The date and time cannot be in the future.",
        isBad: function (v) { return new Date(v) > new Date(); }
    },
    {
        id: "found-email",
        message: "Enter a valid email, like name@example.com.",
        isBad: function (v) { return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
    },
    {
        id: "found-mobile",
        message: "Use +639XXXXXXXXX or 09XXXXXXXXX.",
        isBad: function (v) { return !/^(\+639|09)\d{9}$/.test(v); }
    },
    {
        id: "found-social",
        message: "Social media must be 50 characters or fewer.",
        optional: true,
        isBad: function (v) { return v.length > 50; }
    }
];

function validateFormats(firstInvalid) {
    FORMAT_CHECKS.forEach(function (rule) {
        const field = document.getElementById(rule.id);
        const value = field.value.trim();

        if (value === "") {
            return;
        }

        if (rule.isBad(value)) {
            showError(rule.id, rule.message);
            if (!firstInvalid) {
                firstInvalid = field;
            }
        } else {
            clearError(rule.id);
        }
    });

    return firstInvalid;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function validatePhoto(firstInvalid) {
    const field = document.getElementById("found-photo");
    const file = field.files[0];

    if (!file) {
        return firstInvalid;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
        showError("found-photo", "Photo must be a JPG, PNG, or WebP file.");
    } else if (file.size > MAX_PHOTO_BYTES) {
        showError("found-photo", "Photo must be 5 MB or smaller.");
    } else {
        clearError("found-photo");
        return firstInvalid;
    }
    return firstInvalid || field;
}

function setupPhotoPreview() {
    const input = document.getElementById("found-photo");
    const preview = document.getElementById("found-photo-preview");
    const dialog = document.getElementById("found-dialog");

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

document.addEventListener("DOMContentLoaded", setupPhotoPreview);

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
                small.getContext("2d").drawImage(canvas, 0, 0, small.width, small.height);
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

function setupFoundDialog() {
    const dialog = document.getElementById("found-dialog");
    const form = document.getElementById("found-form");
    const openButton = document.getElementById("report-found-btn");
    const cancelButton = document.getElementById("found-cancel-btn");

    if (!dialog || !form || !openButton || !cancelButton) {
        return;
    }

    openButton.addEventListener("click", function () {
        dialog.showModal();
    });

    cancelButton.addEventListener("click", function () {
        dialog.close();
    });

    dialog.addEventListener("close", function () {
        form.reset();
        REQUIRED_FIELDS.found.forEach(function (pair) { clearError("found-" + pair[0]); });
        FORMAT_CHECKS.forEach(function (rule) { clearError(rule.id); });   
            document.getElementById("found-form-error").textContent = "";          
    });


    form.addEventListener("submit", function (event) {
        event.preventDefault();
        let firstInvalid = validateRequired("found");
        firstInvalid = validateFormats(firstInvalid);
        firstInvalid = validatePhoto(firstInvalid);

        if (firstInvalid) {
            firstInvalid.focus();
            return;
        }
        saveFoundPost(form, dialog);
    });
}

document.addEventListener("DOMContentLoaded", setupFoundDialog);
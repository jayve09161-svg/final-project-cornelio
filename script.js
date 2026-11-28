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

const REQUIRED_FIELDS = [
    { id: "found-name", message: "Enter the item name." },
    { id: "found-category", message: "Select a category." },
    { id: "found-datetime", message: "Enter the date and time found." },
    { id: "found-place", message: "Enter the place found." },
    { id: "found-finder", message: "Enter the finder name." },
    { id: "found-description", message: "Enter a description." },
    { id: "found-photo", message: "Choose a photo." },
    { id: "found-dropoff", message: "Enter the drop-off point." },
    { id: "found-email", message: "Enter your email." },
    { id: "found-mobile", message: "Enter your mobile number." }
];

function validateRequired() {
    let firstInvalid = null;

    REQUIRED_FIELDS.forEach(function (item) {
        const field = document.getElementById(item.id);

        if (field.value.trim() === "") {
            showError(item.id, item.message);
            if (!firstInvalid) {
                firstInvalid = field;
            }
        } else {
            clearError(item.id);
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
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        const firstInvalid = validateRequired();

        if (firstInvalid) {
            firstInvalid.focus();
        }
    });
}

document.addEventListener("DOMContentLoaded", setupFoundDialog);
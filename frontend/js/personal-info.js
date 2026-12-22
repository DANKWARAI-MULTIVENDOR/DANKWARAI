/* =========================================
   DANKWARAI - PERSONAL INFORMATION
========================================= */

const PROFILE_API =
  "https://dankwarai-backend-production.up.railway.app/api";

const token = localStorage.getItem("token");

let profileImage = null;
let processingImage = false;

const form = document.getElementById("profileForm");

const fullNameInput =
  document.getElementById("fullName");

const usernameInput =
  document.getElementById("piUsername");

const photoInput =
  document.getElementById("profilePhoto");

const preview =
  document.getElementById("profilePreview");

const saveButton =
  document.getElementById("saveProfile");

const message =
  document.getElementById("message");


/* =========================================
   AUTHENTICATION
========================================= */

function headers() {

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

}


/* =========================================
   LOAD PROFILE
========================================= */

async function loadProfile() {

  if (!token) {

    window.location.replace(
      "../html/profile.html"
    );

    return;
  }

  message.textContent = "Loading profile...";

  try {

    const response = await fetch(
      `${PROFILE_API}/profile`,
      {
        method: "GET",
        headers: headers()
      }
    );

    const data = await response.json();

    if (!response.ok) {

      throw new Error(
        data.message || "Failed to load profile"
      );

    }

    const user = data.user;

    fullNameInput.value = user.name || "";

    usernameInput.value =
      user.pi_username || "";

    profileImage = user.profile_image || null;

    if (profileImage) {

      preview.src = profileImage;

    } else {

      preview.style.display = "none";

    }

    message.textContent = "";

  } catch (error) {

    message.textContent = error.message;
    saveButton.disabled = true;

  }

}


/* =========================================
   UPLOAD PROFILE PICTURE
========================================= */

photoInput.addEventListener(
  "change",
  async function () {

    const file = this.files[0];

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"]
        .includes(file.type)
    ) {

      message.textContent =
        "Please select a JPG, PNG or WEBP image.";

      this.value = "";

      return;
    }

    if (file.size > 5 * 1024 * 1024) {

      message.textContent =
        "Image must be smaller than 5 MB.";

      this.value = "";

      return;
    }

    processingImage = true;
    saveButton.disabled = true;

    try {

      const bitmap = await createImageBitmap(file);

      const scale = Math.min(
        1,
        512 / Math.max(bitmap.width, bitmap.height)
      );

      const canvas =
        document.createElement("canvas");

      canvas.width = Math.max(
        1,
        Math.round(bitmap.width * scale)
      );

      canvas.height = Math.max(
        1,
        Math.round(bitmap.height * scale)
      );

      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#ffffff";

      ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
      );

      ctx.drawImage(
        bitmap,
        0,
        0,
        canvas.width,
        canvas.height
      );

      bitmap.close();

      profileImage =
        canvas.toDataURL("image/jpeg", 0.75);

      preview.src = profileImage;

      preview.style.display = "block";

      message.textContent =
        "Picture selected. Save changes to apply.";

    } catch (error) {

      message.textContent =
        "Unable to process this image.";

    } finally {

      processingImage = false;
      saveButton.disabled = false;

    }

  }
);


/* =========================================
   REMOVE PROFILE PICTURE
========================================= */

document.getElementById("removePhoto")
  .addEventListener("click", function () {

    if (processingImage) return;

    profileImage = null;

    photoInput.value = "";

    preview.removeAttribute("src");

    preview.style.display = "none";

    message.textContent =
      "Picture removed. Save changes to apply.";

  });


/* =========================================
   SAVE PROFILE
========================================= */

form.addEventListener(
  "submit",
  async function (event) {

    event.preventDefault();

    if (processingImage) return;

    const name = fullNameInput.value.trim();

    if (!name) {

      message.textContent =
        "Please enter your full name.";

      return;
    }

    saveButton.disabled = true;

    saveButton.textContent = "Saving...";

    try {

      const response = await fetch(
        `${PROFILE_API}/profile`,
        {
          method: "PUT",
          headers: headers(),

          body: JSON.stringify({
            name: name,
            profile_image: profileImage
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {

        throw new Error(
          data.message || "Failed to save profile"
        );

      }


      /* UPDATE LOCAL USER INFORMATION */

      let user = {};

      try {

        user = JSON.parse(
          localStorage.getItem("user") || "{}"
        );

      } catch (error) {

        user = {};

      }

      user.name = name;
      user.profile_image = profileImage;

      localStorage.setItem(
        "user",
        JSON.stringify(user)
      );

      message.textContent =
        "Profile updated successfully!";

      saveButton.textContent = "Saved";

      setTimeout(() => {

        window.location.href =
          "../html/profile.html";

      }, 1000);

    } catch (error) {

      message.textContent = error.message;

      saveButton.disabled = false;

      saveButton.textContent = "Save Changes";

    }

  }
);


/* =========================================
   INITIALIZE
========================================= */

document.addEventListener(
  "DOMContentLoaded",
  loadProfile
);
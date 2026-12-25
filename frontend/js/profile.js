/* =========================================================
   DANKWARAI MULTIVENDOR - PROFILE
========================================================= */


/* =========================
   CONFIG
========================= */

const API_URL =
  "https://dankwarai-backend-production.up.railway.app/api";


/* =========================
   PAGE INITIALIZATION
========================= */

document.addEventListener("DOMContentLoaded", () => {

  loadProfile();

});


/* =========================
   LOAD PROFILE
========================= */

function loadProfile() {

  const token =
    localStorage.getItem("token");


  /*
    No login token
    ----------------
    Show only the public profile/login screen.
  */

  if (!token) {

    showLoggedOut();

    return;
  }


  /*
    Token exists
    ----------------
    Display the authenticated profile.
  */

  showLoggedIn();


  /*
    Get saved user information.

    This information should have been saved
    after successful Pi authentication.
  */

  const savedUser =
    localStorage.getItem("user");


  if (!savedUser) {

    /*
      Token exists but user information
      is missing.

      Do NOT display sensitive account
      information.
    */

    showLoggedOut();

    return;
  }


  try {

    const user =
      JSON.parse(savedUser);


    /* =========================
       USER NAME
    ========================= */

    const userName =
      document.getElementById("userName");

    if (userName) {

      userName.textContent =
        user.name ||
        user.username ||
        "Pi User";

    }


    /* =========================
       USERNAME
    ========================= */

    const userUsername =
      document.getElementById("userUsername");

    if (userUsername) {

      const username =
  user.pi_username || user.username;

userUsername.textContent =
  username ? "@" + username : "@pi-user";

    }


    /* =========================
       VENDOR STATUS
    ========================= */

    updateVendorStatus(user);


    /* =========================
       STATISTICS
    ========================= */

    loadStatistics();

  } catch (error) {

    console.error(
      "Failed to read user:",
      error
    );

    /*
      If saved user data is corrupted,
      don't show sensitive information.
    */

    showLoggedOut();

  }

}


/* =========================
   LOGGED OUT
========================= */

function showLoggedOut() {

  const loggedOutView =
    document.getElementById("loggedOutView");

  const loggedInView =
    document.getElementById("loggedInView");


  if (loggedOutView) {

    loggedOutView.classList.remove(
      "hidden"
    );

  }


  if (loggedInView) {

    loggedInView.classList.add(
      "hidden"
    );

  }

}


/* =========================
   LOGGED IN
========================= */

function showLoggedIn() {

  const loggedOutView =
    document.getElementById("loggedOutView");

  const loggedInView =
    document.getElementById("loggedInView");


  if (loggedOutView) {

    loggedOutView.classList.add(
      "hidden"
    );

  }


  if (loggedInView) {

    loggedInView.classList.remove(
      "hidden"
    );

  }

}


/* =======================================================
   PI LOGIN
======================================================= */

async function loginWithPi() {

  const msg =
    document.getElementById("msg");

  const btn =
    document.getElementById("piLoginBtn");


  /* =========================
     CHECK PI BROWSER
  ========================= */

  if (!window.Pi) {

    if (msg) {

      msg.textContent =
        "Please open Dankwarai Multivendor in Pi Browser.";

      msg.style.color =
        "#dc3545";

    } else {

      alert(
        "Please open  Dankwarai Multivendor in Pi Browser."
      );

    }

    return;
  }


  /* =========================
     DISABLE BUTTON
  ========================= */

  if (btn) {

    btn.disabled = true;

    btn.style.opacity = "0.7";

  }


  if (msg) {

    msg.textContent =
      "Initializing Pi...";

    msg.style.color =
      "#666";

  }


  try {

    /* =========================
       INITIALIZE PI SDK

       sandbox=true is ONLY used for the
       Pi Sandbox environment. A normal
       Pi Testnet/Developer Portal app
       must not force sandbox mode.
    ========================= */

    const piSandbox =
      location.hostname === "sandbox.minepi.com" ||
      localStorage.getItem("PI_SANDBOX") === "true";

    const initOptions = {
      version: "2.0"
    };

    if (piSandbox) {
      initOptions.sandbox = true;
    }

    await Promise.race([
      Pi.init(initOptions),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(
            new Error(
              "Pi SDK initialization timed out. Please reopen the app in Pi Browser."
            )
          ),
          15000
        )
      )
    ]);

    console.log(
      piSandbox
        ? "✅ Pi SDK initialized in Sandbox"
        : "✅ Pi SDK initialized"
    );

    if (msg) {
      msg.textContent =
        "Connecting to Pi...";
    }

    /* =========================
       PI AUTHENTICATION
    ========================= */

    const auth =
      await Promise.race([
        Pi.authenticate(
          [
            "username"
          ],
          function (payment) {
            console.log(
              "Incomplete payment found:",
              payment
            );
          }
        ),
        new Promise((_, reject) =>
          setTimeout(
            () => reject(
              new Error(
                "Pi authentication timed out. Please make sure you are opening the app from Pi Browser and that this app URL is registered in the Pi Developer Portal."
              )
            ),
            30000
          )
        )
      ]);


    console.log(
      "✅ Pi authentication response:",
      auth
    );


    /* =========================
       CHECK AUTH RESPONSE
    ========================= */

    if (
      !auth ||
      !auth.accessToken ||
      !auth.user
    ) {

      throw new Error(
        "Pi did not return a valid authentication response."
      );

    }


    if (msg) {

      msg.textContent =
        "Verifying your Pi account...";

    }


    /* =========================
       SEND TOKEN TO RAILWAY
    ========================= */

    const response =
      await fetch(
        `${API_URL}/auth/pi-login`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json"
          },

          body: JSON.stringify({

            accessToken:
              auth.accessToken

          })

        }
      );


    /* =========================
       READ BACKEND RESPONSE
    ========================= */

    const data =
      await response.json();


    console.log(
      "Backend login response:",
      data
    );


    /* =========================
       BACKEND LOGIN FAILED
    ========================= */

    if (
      !response.ok ||
      !data.success ||
      !data.token
    ) {

      throw new Error(
        data.message ||
        "Backend Pi login failed."
      );

    }


    /* =========================
       SAVE JWT
    ========================= */

    localStorage.setItem(
      "token",
      data.token
    );


    /* =========================
       SAVE USER
    ========================= */

    if (data.user) {

      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

    }


    /* =========================
       SUCCESS
    ========================= */

    if (msg) {

      msg.textContent =
        "Pi login successful ✔";

      msg.style.color =
        "#28a745";

    }


    console.log(
      "🎉 Pi login completed successfully"
    );


    /* =========================
       RELOAD PROFILE
    ========================= */

    setTimeout(() => {

      window.location.reload();

    }, 500);


  } catch (error) {

    console.error(
      "❌ Pi login error:",
      error
    );


    if (msg) {

      msg.textContent =
        error.message ||
        "Pi login failed. Please try again.";

      msg.style.color =
        "#dc3545";

    } else {

      alert(
        error.message ||
        "Pi login failed. Please try again."
      );

    }

  } finally {

    if (btn) {

      btn.disabled = false;

      btn.style.opacity = "1";

    }

  }

}

/* =========================================================
   USER STATISTICS
========================================================= */

function loadStatistics() {

  /* =========================
     ORDERS
  ========================= */

  const orderCount =
    localStorage.getItem(
      "orderCount"
    ) || 0;


  /* =========================
     CART
  ========================= */

  let cartCount = 0;

  try {

    const cart =
      JSON.parse(
        localStorage.getItem("cart")
      ) || [];

    cartCount =
      cart.reduce(
        (total, item) =>
          total + Number(item.qty || 0),
        0
      );

  } catch (error) {

    console.error(
      "Cart data error:",
      error
    );

    cartCount = 0;

  }


  /* =========================
     SAVED PRODUCTS
  ========================= */

  const savedCount =
    localStorage.getItem(
      "savedCount"
    ) || 0;


  /* =========================
     UPDATE UI
  ========================= */

  const orderElement =
    document.getElementById(
      "orderCount"
    );

  const cartElement =
    document.getElementById(
      "cartCount"
    );

  const savedElement =
    document.getElementById(
      "savedCount"
    );


  if (orderElement) {

    orderElement.textContent =
      orderCount;

  }


  if (cartElement) {

    cartElement.textContent =
      cartCount;

  }


  if (savedElement) {

    savedElement.textContent =
      savedCount;

  }

}


/* =========================================================
   VENDOR STATUS
========================================================= */

function updateVendorStatus(user) {

  const vendorTitle =
    document.getElementById(
      "vendorTitle"
    );

  const vendorDescription =
    document.getElementById(
      "vendorDescription"
    );

  const earningsMenu =
    document.getElementById(
      "earningsMenuItem"
    );


  if (
    !vendorTitle ||
    !vendorDescription ||
    !earningsMenu
  ) {

    return;

  }


  /* =======================================================
     DETERMINE VENDOR STATUS
     
     IMPORTANT:
     A user can be BOTH:
     
       role = admin
       vendor_status = approved
     
     Therefore we must use vendor_status to determine
     vendor permission instead of checking only role.
  ======================================================= */

  const vendorStatus =
    String(
      user.vendor_status || ""
    ).toLowerCase();


  const accountStatus =
    String(
      user.status || ""
    ).toLowerCase();


  /* =======================================================
     APPROVED VENDOR
     
     This includes:
     
       role = vendor
       vendor_status = approved
     
     AND:
     
       role = admin
       vendor_status = approved
  ======================================================= */

  if (
    vendorStatus === "approved" &&
    accountStatus === "approved"
  ) {

    vendorTitle.textContent =
      "Vendor Dashboard";

    vendorDescription.textContent =
      "Manage your products and orders";


    /* Show My Earnings */

    earningsMenu.classList.remove(
      "hidden"
    );

    return;

  }


  /* =======================================================
     PENDING VENDOR APPLICATION
     
     This also works for an admin who has submitted
     a vendor application but has not yet been approved.
  ======================================================= */

  if (
    vendorStatus === "pending"
  ) {

    vendorTitle.textContent =
      "Vendor Application";

    vendorDescription.textContent =
      "Your application is awaiting approval";


    earningsMenu.classList.add(
      "hidden"
    );

    return;

  }


  /* =======================================================
     REJECTED VENDOR APPLICATION
  ======================================================= */

  if (
    vendorStatus === "rejected"
  ) {

    vendorTitle.textContent =
      "Become a Vendor";

    vendorDescription.textContent =
      "Your previous application was rejected. You can apply again.";


    earningsMenu.classList.add(
      "hidden"
    );

    return;

  }


  /* =======================================================
     NORMAL BUYER / NON-VENDOR
  ======================================================= */

  vendorTitle.textContent =
    "Become a Vendor";

  vendorDescription.textContent =
    "Start selling your products on the marketplace";


  earningsMenu.classList.add(
    "hidden"
  );

}




/* =========================================================
   PROFILE NAVIGATION
========================================================= */


function goProfile() {

  window.location.href =
    "../html/profile.html";

}


/* =========================================================
   ACCOUNT ACTIONS
========================================================= */

function openOrders() {

  requireLogin(
    "../html/orders.html"
  );

}


function openCart() {

  requireLogin(
    "../html/cart.html"
  );

}


function openSaved() {

  requireLogin(
    "../html/saved.html"
  );

}


function openNotifications() {

  requireLogin(
    "../html/notifications.html"
  );

}


function openPersonalInfo() {

  requireLogin(
    "../html/personal-info.html"
  );

}


function openSettings() {

  requireLogin(
    "../html/settings.html"
  );

}


function openSecurity() {

  requireLogin(
    "../html/security.html"
  );

}


function openSupport() {

  window.location.href =
    "../html/support.html";

}


/* =========================================================
   VENDOR
========================================================= */

function openVendorAccount() {

  const token =
    localStorage.getItem(
      "token"
    );


  /* =======================================================
     NOT LOGGED IN
  ======================================================= */

  if (!token) {

    window.location.href =
      "../html/vendor.html";

    return;

  }


  const savedUser =
    localStorage.getItem(
      "user"
    );


  if (!savedUser) {

    window.location.href =
      "../html/vendor.html";

    return;

  }


  try {

    const user =
      JSON.parse(savedUser);


    /* =====================================================
       APPROVED VENDOR
    ===================================================== */

    if (
      user.vendor_status === "approved" &&
      user.status === "approved"
    ) {

      window.location.href =
        "../html/vendor.html";

      return;

    }


    /* =====================================================
       NOT YET APPROVED
    ===================================================== */

    window.location.href =
      "../html/vendor.html";


  } catch (error) {

    console.error(
      "Vendor status error:",
      error
    );

    window.location.href =
      "../html/vendor.html";

  }

}



/* =========================================================
   EARNINGS
========================================================= */

function openEarnings() {

  requireLogin(
    "../html/vendor-earnings.html"
  );

}


/* =========================================================
   EDIT PROFILE
========================================================= */

function editProfile() {

  requireLogin(
    "../html/personal-info.html"
  );

}


/* =========================================================
   LOGIN CHECK
========================================================= */

function requireLogin(page) {

  const token =
    localStorage.getItem(
      "token"
    );


  if (!token) {

    alert(
      "Please continue with Pi to access this feature."
    );

    return;

  }


  window.location.href =
    page;

}


/* =========================================================
   LOGOUT
========================================================= */

function logout() {

  const confirmLogout =
    confirm(
      "Are you sure you want to logout?"
    );


  if (!confirmLogout) {

    return;

  }


  /*
    Remove authentication information.
  */

  localStorage.removeItem(
    "token"
  );

  localStorage.removeItem(
    "user"
  );


  /*
    Reload profile.

    It will now show the
    logged-out screen.
  */

  window.location.reload();

}

/* =========================================
   UNREAD NOTIFICATION COUNTER
========================================= */

async function updateNotificationBadge() {
  const badge = document.getElementById("notificationBadge");
  if (!badge) return;

  const token = localStorage.getItem("token");

  if (!token) {
    badge.textContent = "";
    badge.hidden = true;
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/notifications`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        },
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error("Could not load notifications");
    }

    const data = await response.json();

    const notifications = Array.isArray(data)
      ? data
      : data.notifications || [];

    const unreadCount = notifications.filter(
      n => n.is_read === false ||
           n.is_read === 0 ||
           n.is_read === "0" ||
           n.is_read == null
    ).length;

    badge.textContent = unreadCount > 0
      ? String(unreadCount)
      : "";

    badge.hidden = unreadCount === 0;

  } catch (error) {
    console.error("Notification badge:", error);
  }
}

/* Load the count when the profile opens */
document.addEventListener(
  "DOMContentLoaded",
  updateNotificationBadge
);

/* Refresh when the user returns to the profile */
window.addEventListener(
  "pageshow",
  updateNotificationBadge
);

/* Check for new notifications every 30 seconds */
setInterval(() => {
  if (!document.hidden) {
    updateNotificationBadge();
  }
}, 30000);

/* =========================================
   LOAD SAVED PROFILE PICTURE
========================================= */

async function loadProfilePicture() {
  const avatar = document.getElementById("profileAvatar");
  const token = localStorage.getItem("token");

  if (!avatar || !token) return;

  try {
    const response = await fetch(`${API_URL}/profile`, {
      headers: {
        Authorization: `Bearer ${token}`
      },
      cache: "no-store"
    });

    if (!response.ok) return;

    const data = await response.json();
    const picture = data.user?.profile_image;

    if (
      typeof picture !== "string" ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(picture)
    ) {
      return;
    }

    const image = document.createElement("img");
    image.alt = "Profile picture";

    image.onload = () => avatar.replaceChildren(image);
    image.src = picture;

  } catch (error) {
    console.error("Profile picture:", error);
  }
}

window.addEventListener("pageshow", loadProfilePicture);
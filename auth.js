/* VÉRAX — Supabase real authentication (email + password)
   Signup / login / logout / session / header name / admin gate.
   Uses the Supabase Auth REST API directly — no extra library needed.
   The publishable key is safe to ship in the browser; data is protected
   by Row Level Security (see setup.sql). Never put a secret/service key here. */
(function () {
  "use strict";
  if (window.VeraxAuth) return; // load once, even if included twice

  var SUPABASE_URL = "https://vnafwdcxjqrrbealhiub.supabase.co";
  var SUPABASE_KEY = "sb_publishable_8YEPYx7F4wQ8hCn6OqfyWw_ybTGdCm5";

  /* ADMIN GATE — only these emails may open admin.html / admin-*.html.
     Change / add emails here (keep setup.sql in sync). */
  var ADMIN_EMAILS = ["zeghamsyed1807@gmail.com"];

  var SESSION_KEY = "verax_session";
  var listeners = [];

  /* ---------- session storage ---------- */
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; }
    catch (e) { return null; }
  }
  function saveSession(s) {
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
      // keep the old demo key in sync so existing pages keep working
      if (s && s.user) {
        localStorage.setItem("verax_user", JSON.stringify({
          name: displayName(s.user), email: s.user.email || ""
        }));
      } else {
        localStorage.removeItem("verax_user");
      }
    } catch (e) {}
    listeners.forEach(function (fn) { try { fn(s); } catch (e) {} });
    updateHeader();
  }
  function displayName(user) {
    if (!user) return "";
    var meta = user.user_metadata || {};
    if (meta.full_name) return meta.full_name;
    if (meta.name) return meta.name;
    var local = (user.email || "Client").split("@")[0];
    return local.replace(/[._-]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  /* ---------- Supabase REST helpers ---------- */
  function api(path, opts) {
    opts = opts || {};
    var session = readSession();
    var headers = {
      "apikey": SUPABASE_KEY,
      "Content-Type": "application/json"
    };
    if (opts.auth && session && session.access_token) {
      headers["Authorization"] = "Bearer " + session.access_token;
    }
    return fetch(SUPABASE_URL + path, {
      method: opts.method || "POST",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) {}
        if (!res.ok) {
          var msg = (data && (data.msg || data.message || data.error_description || data.error)) ||
                    ("Request failed (" + res.status + ")");
          var err = new Error(msg);
          err.status = res.status; err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function storeAuthResponse(data) {
    if (!data || !data.access_token) return null; // e.g. email confirmation pending
    var session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || null,
      expires_at: data.expires_at ||
        (data.expires_in ? Math.floor(Date.now() / 1000) + data.expires_in : null),
      user: data.user || null
    };
    saveSession(session);
    return session;
  }

  /* ---------- public API ---------- */
  function signUp(name, email, password) {
    return api("/auth/v1/signup", {
      body: { email: email, password: password, data: { full_name: name } }
    }).then(function (data) {
      var session = storeAuthResponse(data);
      return { user: (data && data.user) || null, session: session,
               needsEmailConfirm: !session };
    });
  }

  function signIn(email, password) {
    return api("/auth/v1/token?grant_type=password", {
      body: { email: email, password: password }
    }).then(function (data) {
      var session = storeAuthResponse(data);
      return { user: session && session.user, session: session };
    });
  }

  function signOut() {
    var done = function () { saveSession(null); };
    return api("/auth/v1/logout", { auth: true })
      .then(done, done); // clear locally even if the network call fails
  }

  function resetPassword(email) {
    return api("/auth/v1/recover", { body: { email: email } });
  }

  function refreshSession() {
    var session = readSession();
    if (!session || !session.refresh_token) return Promise.resolve(null);
    return api("/auth/v1/token?grant_type=refresh_token", {
      body: { refresh_token: session.refresh_token }
    }).then(storeAuthResponse)
      .catch(function () { saveSession(null); return null; });
  }

  /* Current valid session, refreshing the access token if it has expired. */
  function getSession() {
    var session = readSession();
    if (!session) return Promise.resolve(null);
    var now = Math.floor(Date.now() / 1000);
    if (session.expires_at && session.expires_at - 60 < now) {
      return refreshSession();
    }
    return Promise.resolve(session);
  }

  function getUser() {
    return getSession().then(function (s) { return s ? s.user : null; });
  }

  function isAdmin(user) {
    if (!user || !user.email) return false;
    return ADMIN_EMAILS.indexOf(user.email.toLowerCase()) !== -1;
  }

  /* Profile row from public.profiles (created by setup.sql trigger).
     Resolves to null if the table is not set up yet — never breaks the page. */
  function getProfile() {
    var session = readSession();
    if (!session || !session.user) return Promise.resolve(null);
    return api("/rest/v1/profiles?id=eq." + encodeURIComponent(session.user.id) +
               "&select=*", { method: "GET", auth: true })
      .then(function (rows) { return (rows && rows[0]) || null; })
      .catch(function () { return null; });
  }

  function updateProfile(fields) {
    var session = readSession();
    if (!session || !session.user) return Promise.reject(new Error("Not signed in"));
    var row = Object.assign({ id: session.user.id, email: session.user.email }, fields);
    return fetch(SUPABASE_URL + "/rest/v1/profiles", {
      method: "POST",
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": "Bearer " + session.access_token,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=representation"
      },
      body: JSON.stringify(row)
    }).then(function (res) {
      if (!res.ok) throw new Error("Profile save failed (" + res.status + ")");
      return res.json();
    });
  }

  /* Real orders for the signed-in user ([] if none / table not set up yet). */
  function getOrders() {
    var session = readSession();
    if (!session || !session.user) return Promise.resolve([]);
    return api("/rest/v1/orders?user_id=eq." + encodeURIComponent(session.user.id) +
               "&select=*&order=created_at.desc", { method: "GET", auth: true })
      .then(function (rows) { return rows || []; })
      .catch(function () { return []; });
  }

  /* ---------- header: show the client's name when signed in ---------- */
  function updateHeader() {
    var session = readSession();
    var link = document.querySelector('.nav-icons a[href="login.html"], .nav-icons a[href="account.html"]');
    if (!link) return;
    var oldOut = document.getElementById("veraxSignOut");
    var oldAdmin = document.getElementById("veraxAdminLink");
    if (oldOut) oldOut.remove();
    if (oldAdmin) oldAdmin.remove();

    if (session && session.user) {
      var first = displayName(session.user).split(" ")[0];
      link.textContent = first;
      link.setAttribute("href", "account.html");
      link.title = session.user.email || "";

      if (isAdmin(session.user)) {
        var admin = document.createElement("a");
        admin.id = "veraxAdminLink";
        admin.href = "admin.html";
        admin.className = "hide-m";
        admin.textContent = "Admin";
        link.parentNode.insertBefore(admin, link.nextSibling);
      }
      var out = document.createElement("button");
      out.id = "veraxSignOut";
      out.type = "button";
      out.className = "hide-m";
      out.textContent = "Sign Out";
      out.onclick = function () {
        signOut().then(function () { location.href = "index.html"; });
      };
      link.parentNode.insertBefore(out, (oldAdmin || link).nextSibling);
    } else {
      link.textContent = "Account";
      link.setAttribute("href", "login.html");
      link.removeAttribute("title");
    }
  }

  /* ---------- page guards ---------- */
  function nextParam() {
    var m = location.search.match(/[?&]next=([^&]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }
  function safeNext(fallback) {
    var n = nextParam();
    // only same-site .html pages, never an external URL
    if (n && /^[a-z0-9\-]+\.html(\?.*)?$/i.test(n)) return n;
    return fallback;
  }

  function requireAuth() {
    return getSession().then(function (session) {
      if (!session) {
        var here = location.pathname.split("/").pop() || "account.html";
        location.replace("login.html?next=" + encodeURIComponent(here));
        return null;
      }
      return session;
    });
  }

  function requireAdmin() {
    return getSession().then(function (session) {
      if (!session) {
        var here = location.pathname.split("/").pop() || "admin.html";
        location.replace("login.html?next=" + encodeURIComponent(here));
        return null;
      }
      if (!isAdmin(session.user)) {
        document.body.innerHTML =
          '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;' +
          'background:#050608;color:#F1EDE3;font-family:Manrope,system-ui,sans-serif;padding:24px;text-align:center">' +
          '<div><div style="letter-spacing:.35em;color:#D6B46A;font-size:12px">VÉRAX GENÈVE</div>' +
          '<h1 style="font-family:\'Cormorant Garamond\',serif;font-size:52px;margin:18px 0 10px">Access Denied</h1>' +
          '<p style="color:#9aa0ab;max-width:420px;margin:0 auto 28px">This console is for the VÉRAX atelier admin only. ' +
          'You are signed in as ' + (session.user.email || "") + '.</p>' +
          '<a href="index.html" style="color:#D6B46A;border:1px solid #D6B46A;padding:12px 28px;' +
          'text-decoration:none;letter-spacing:.15em;font-size:12px">BACK TO WEBSITE</a> ' +
          '<button id="veraxDeniedOut" style="background:none;color:#F1EDE3;border:1px solid #444;' +
          'padding:12px 28px;letter-spacing:.15em;font-size:12px;cursor:pointer;margin-left:10px">SIGN OUT</button>' +
          '</div></div>';
        var btn = document.getElementById("veraxDeniedOut");
        if (btn) btn.onclick = function () {
          signOut().then(function () { location.href = "login.html"; });
        };
        return null;
      }
      return session;
    });
  }

  /* ---------- auto-init ---------- */
  function init() {
    updateHeader();
    // refresh an expired token quietly in the background
    getSession().then(updateHeader);
    var page = (location.pathname.split("/").pop() || "").toLowerCase();
    if (/^admin(-[a-z]+)?\.html$/.test(page)) requireAdmin();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else { init(); }

  window.VeraxAuth = {
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    resetPassword: resetPassword,
    getSession: getSession,
    getUser: getUser,
    getProfile: getProfile,
    updateProfile: updateProfile,
    getOrders: getOrders,
    isAdmin: isAdmin,
    requireAuth: requireAuth,
    requireAdmin: requireAdmin,
    displayName: displayName,
    safeNext: safeNext,
    ADMIN_EMAILS: ADMIN_EMAILS,
    onChange: function (fn) { listeners.push(fn); }
  };
})();

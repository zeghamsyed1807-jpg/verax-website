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
    if (opts.headers) {
      Object.keys(opts.headers).forEach(function (k) { headers[k] = opts.headers[k]; });
    }
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    return fetch(SUPABASE_URL + path, {
      method: opts.method || "POST",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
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
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      if (err && err.name === "AbortError") {
        throw new Error("Connection timed out. Please check your internet and try again.");
      }
      throw err;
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


  /* ---------- security hardening (2026-12-25) ---------- */
  function escHtml(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}

  /* Strong password policy for NEW accounts (existing logins unaffected).
     Server-side policy must ALSO be set in Supabase Dashboard ->
     Authentication -> Providers -> Email (see SECURITY-AUDIT.txt). */
  var COMMON_PW=["password","password123","1234567890","qwerty123","letmein123","verax1234","admin1234"];
  function validatePassword(pw){
    pw=String(pw||"");
    if(pw.length<10) return "Password must be at least 10 characters.";
    if(!/[a-z]/.test(pw)||!/[A-Z]/.test(pw)||!/\d/.test(pw)||!/[^A-Za-z0-9]/.test(pw))
      return "Password needs upper and lowercase letters, a number and a symbol.";
    if(COMMON_PW.indexOf(pw.toLowerCase())!==-1) return "That password is too common. Choose another.";
    return null;
  }

  /* Client-side throttle (defence in depth only — easily bypassed by a
     determined attacker; real limits are Supabase Auth rate limits,
     which must be checked in the dashboard). */
  var THROTTLE_KEY="verax_auth_throttle";
  function throttleState(){try{return JSON.parse(localStorage.getItem(THROTTLE_KEY))||{}}catch(e){return{}}}
  function throttleCheck(kind){
    var t=throttleState()[kind]||{fails:0,until:0};
    if(t.until>Date.now()) throw new Error("Too many attempts. Wait "+
      Math.ceil((t.until-Date.now())/60000)+" minute(s) and try again.");
  }
  function throttleFail(kind){
    var all=throttleState(),t=all[kind]||{fails:0,until:0};
    t.fails++; if(t.fails>=5){t.until=Date.now()+Math.min(30,Math.pow(2,t.fails-5)*5)*60000;}
    all[kind]=t; try{localStorage.setItem(THROTTLE_KEY,JSON.stringify(all))}catch(e){}
  }
  function throttleOk(kind){
    var all=throttleState(); delete all[kind];
    try{localStorage.setItem(THROTTLE_KEY,JSON.stringify(all))}catch(e){}
  }

  /* Safe error messages: never surface raw server/DB detail to the UI. */
  function safeAuthError(err){
    var m=String((err&&err.message)||"");
    if(/invalid login credentials/i.test(m)) return new Error("Wrong email or password.");
    if(/email not confirmed/i.test(m)) return new Error("Please confirm your email first — check your inbox.");
    if(/rate limit|too many/i.test(m)) return new Error("Too many attempts. Please wait and try again.");
    if(/captcha/i.test(m)) return new Error("Security check failed. Please complete it again and retry.");
    if(/already registered|already exists/i.test(m)) return new Error("This email already has an account — sign in instead.");
    if(/password/i.test(m)) return new Error("Password does not meet the security policy (10+ characters, mixed case, number, symbol).");
    return new Error("Something went wrong. Please try again.");
  }

  /* Idle timeout: sign out after 60 minutes without activity.
     NOTE: session tokens live in localStorage because this is a static
     site with no server to set HttpOnly cookies — see audit. */
  var IDLE_MS=60*60*1000,lastActive=Date.now();
  ["click","keydown","touchstart","scroll"].forEach(function(ev){
    document.addEventListener(ev,function(){lastActive=Date.now();},{passive:true});});
  setInterval(function(){
    if(readSession()&&Date.now()-lastActive>IDLE_MS){signOut();}
  },60000);

  /* Admin access: email + password only (owner decision 2026-12-25).
     No TOTP/AAL2 gate. Other protections remain: confirmed admin email,
     strong password policy, login throttle, idle sign-out, RLS. */


  /* ---------- Cloudflare Turnstile CAPTCHA ----------
     Site key is public by design; the secret key lives only in the
     Supabase dashboard (Authentication -> Bot and Abuse Protection).
     Order matters: this widget code must be live BEFORE CAPTCHA is
     switched on in Supabase, or every login would be refused.
     While CAPTCHA is still off in Supabase, GoTrue ignores the token,
     so sending it early is safe. */
  var TURNSTILE_SITE_KEY = "0x4AAAAAAHFkDbDmWihuWXGB";
  var CAPTCHA_HOST = "verax-website-nine.vercel.app";
  var captchaWidgetId = null, captchaTokenValue = "", captchaScriptLoading = false;

  function captchaUsableHere() {
    var h = (location.hostname || "").toLowerCase();
    return h === CAPTCHA_HOST || h.slice(-(CAPTCHA_HOST.length + 1)) === "." + CAPTCHA_HOST;
  }
  function captchaHint(text) {
    var el = document.getElementById("vxCaptchaHint");
    if (el) el.textContent = text;
  }
  function injectCaptchaStyle() {
    if (document.getElementById("vxCaptchaStyle")) return;
    var st = document.createElement("style");
    st.id = "vxCaptchaStyle";
    st.textContent =
      ".vx-captcha{min-height:65px;max-width:100%;overflow:hidden}" +
      ".vx-captcha iframe{max-width:100%}" +
      ".vx-captcha-note{border:1px solid rgba(214,180,106,.45);color:#D6B46A;" +
      "padding:12px 14px;font-size:12.5px;line-height:1.5;background:rgba(214,180,106,.06)}";
    document.head.appendChild(st);
  }
  /* Render the widget into #vxCaptcha (login / register / admin profile).
     On any other hostname (local file, localhost, preview) Turnstile would
     refuse with a hostname error, so show a clear note instead and let the
     form submit without a token — that works while Supabase CAPTCHA is off,
     and the live site is where the check is enforced. */
  function mountCaptcha() {
    var box = document.getElementById("vxCaptcha");
    if (!box || captchaWidgetId !== null) return;
    injectCaptchaStyle();
    if (!captchaUsableHere()) {
      box.innerHTML = '<div class="vx-captcha-note">Security check runs on the live website ' +
        '(verax-website-nine.vercel.app). On this local copy it is skipped.</div>';
      captchaHint("");
      return;
    }
    var render = function () {
      if (!window.turnstile || captchaWidgetId !== null) return;
      try {
        captchaWidgetId = window.turnstile.render(box, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "dark",
          size: "flexible",
          callback: function (token) {
            captchaTokenValue = token || "";
            captchaHint("Security check complete.");
          },
          "expired-callback": function () {
            captchaTokenValue = "";
            captchaHint("Security check expired — please complete it again.");
          },
          "error-callback": function () {
            captchaTokenValue = "";
            captchaHint("Security check hit a problem — it will retry automatically. If it stays stuck, refresh the page.");
            setTimeout(resetCaptcha, 1500);
          }
        });
      } catch (e) {
        captchaHint("Security check could not load. Check your internet, then try again.");
      }
    };
    if (window.turnstile) { render(); return; }
    if (captchaScriptLoading) return;
    captchaScriptLoading = true;
    var sc = document.createElement("script");
    sc.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    sc.async = true; sc.defer = true;
    sc.onload = render;
    sc.onerror = function () {
      captchaScriptLoading = false;
      captchaHint("Security check could not load. Check your internet, then tap the box above to retry.");
      box.style.cursor = "pointer";
      box.onclick = function () { box.onclick = null; box.style.cursor = ""; mountCaptcha(); };
    };
    document.head.appendChild(sc);
  }
  function resetCaptcha() {
    captchaTokenValue = "";
    if (window.turnstile && captchaWidgetId !== null) {
      try { window.turnstile.reset(captchaWidgetId); } catch (e) {}
    }
  }
  /* Token for the next auth call. Returns "" where the widget cannot run
     (local copy). Throws a friendly error when the live widget is present
     but not completed yet, so the form stops before submitting. */
  function requireCaptchaToken() {
    if (!captchaUsableHere()) return "";
    if (!captchaTokenValue) {
      throw new Error("Please complete the security check first.");
    }
    return captchaTokenValue;
  }
  function captchaBody(body, token) {
    if (token) body.gotrue_meta_security = { captcha_token: token };
    return body;
  }

  /* ---------- public API ---------- */
  function signUp(name, email, password, captchaToken) {
    var pwErr=validatePassword(password);
    if(pwErr) return Promise.reject(new Error(pwErr));
    try{throttleCheck("signup");}catch(e){return Promise.reject(e);}
    return api("/auth/v1/signup", {
      body: captchaBody({ email: email, password: password, data: { full_name: name } }, captchaToken)
    }).then(function (data) {
      resetCaptcha(); /* tokens are single-use */
      var session = storeAuthResponse(data);
      return { user: (data && data.user) || null, session: session,
               needsEmailConfirm: !session };
    }).catch(function(err){resetCaptcha();throttleFail("signup");throw safeAuthError(err);});
  }

  function signIn(email, password, captchaToken) {
    try{throttleCheck("login");}catch(e){return Promise.reject(e);}
    return api("/auth/v1/token?grant_type=password", {
      body: captchaBody({ email: email, password: password }, captchaToken)
    }).then(function (data) {
      resetCaptcha();
      var session = storeAuthResponse(data);
      throttleOk("login");
      return { user: session && session.user, session: session };
    }).catch(function(err){resetCaptcha();throttleFail("login");throw safeAuthError(err);});
  }

  function signOut() {
    var done = function () { saveSession(null); };
    return api("/auth/v1/logout", { auth: true })
      .then(done, done); // clear locally even if the network call fails
  }

  function resetPassword(email, captchaToken) {
    try{throttleCheck("reset");}catch(e){return Promise.resolve(null);}
    throttleFail("reset"); /* count every request, success or not */
    return api("/auth/v1/recover", { body: captchaBody({ email: email }, captchaToken) })
      .then(function(){resetCaptcha();return null;},
            function(){resetCaptcha();return null;});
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
    var ctrl2 = ("AbortController" in window) ? new AbortController() : null;
    var timer2 = ctrl2 ? setTimeout(function () { ctrl2.abort(); }, 12000) : null;
    return fetch(SUPABASE_URL + "/rest/v1/profiles", {
      method: "POST",
      signal: ctrl2 ? ctrl2.signal : undefined,
      headers: {
        "apikey": SUPABASE_KEY,
        "Authorization": "Bearer " + session.access_token,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=representation"
      },
      body: JSON.stringify(row)
    }).then(function (res) {
      if (timer2) clearTimeout(timer2);
      if (!res.ok) throw new Error("Profile save failed (" + res.status + ")");
      return res.json();
    }).catch(function (err) {
      if (timer2) clearTimeout(timer2);
      if (err && err.name === "AbortError") throw new Error("Connection timed out. Please try again.");
      throw err;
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
      /* short header name: first name only, capped so a long
         email-derived name can never crowd the navigation */
      var first = displayName(session.user).split(" ")[0];
      if (first.length > 10) first = first.slice(0, 10) + "…";
      link.textContent = first;
      link.style.whiteSpace = "nowrap";
      link.setAttribute("href", "account.html");
      link.title = session.user.email || "";

      if (isAdmin(session.user)) {
        var admin = document.createElement("a");
        admin.id = "veraxAdminLink";
        admin.href = "admin.html";
        admin.textContent = "⚙ Admin";
        admin.style.cssText = "border:1px solid #D6B46A;color:#D6B46A;padding:6px 12px;white-space:nowrap;line-height:1";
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
      var anchor = document.getElementById("veraxAdminLink") || link;
      link.parentNode.insertBefore(out, anchor.nextSibling);
    } else {
      link.textContent = "Sign In";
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
          'You are signed in as ' + escHtml(session.user.email || "") + '.</p>' +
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
      if(!session.user.email_confirmed_at&&!session.user.confirmed_at){
        document.body.innerHTML='<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050608;color:#F1EDE3;font-family:Manrope,system-ui,sans-serif;padding:24px;text-align:center"><div><h1 style="font-family:serif;font-size:44px">Verify Your Email</h1><p style="color:#9aa0ab">Admin access needs a confirmed email address. Check your inbox, then sign in again.</p></div></div>';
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
    mountCaptcha: mountCaptcha,
    resetCaptcha: resetCaptcha,
    requireCaptchaToken: requireCaptchaToken,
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
    escHtml: escHtml,
    validatePassword: validatePassword,
    ADMIN_EMAILS: ADMIN_EMAILS,
    SUPABASE_URL: SUPABASE_URL,
    /* Authenticated Supabase REST call for the admin panel.
       Row Level Security decides what the signed-in user may touch;
       the publishable key alone grants no admin access. */
    db: function (path, opts) {
      opts = opts || {};
      opts.auth = true;
      if (!opts.method) opts.method = "GET";
      return api(path, opts);
    },
    onChange: function (fn) { listeners.push(fn); }
  };
})();

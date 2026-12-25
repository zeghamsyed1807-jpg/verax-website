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

  /* ---------- MFA (TOTP) via Supabase Auth REST ----------
     Admin pages require AAL2 (password + authenticator code).
     First admin visit enrols a TOTP factor (QR + secret shown once);
     later visits ask for the 6-digit code. Customers may enrol too
     via VeraxAuth.enrollMFA() (optional MFA). UNTESTED against the
     live project until the admin enrols — see SECURITY-AUDIT.txt. */
  function jwtClaims(token){
    try{var part=token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
      return JSON.parse(decodeURIComponent(escape(atob(part))));}catch(e){return{};}
  }
  function aalLevel(){
    var s=readSession();
    return s&&s.access_token?(jwtClaims(s.access_token).aal||"aal1"):"aal1";
  }
  function listFactors(){
    return api("/auth/v1/user",{method:"GET",auth:true})
      .then(function(u){return (u&&u.factors)||[];});
  }
  function enrollMFA(){
    return api("/auth/v1/factors",{auth:true,body:{
      factor_type:"totp",friendly_name:"VERAX "+new Date().toISOString().slice(0,10)}});
  }
  function challengeAndVerify(factorId,code){
    return api("/auth/v1/factors/"+encodeURIComponent(factorId)+"/challenge",
      {auth:true,body:{}}).then(function(ch){
      return api("/auth/v1/factors/"+encodeURIComponent(factorId)+"/verify",
        {auth:true,body:{challenge_id:ch.id,code:String(code).trim()}});
    }).then(function(data){storeAuthResponse(data);return data;});
  }
  function showMfaScreen(session){
    document.body.innerHTML=
      '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050608;color:#F1EDE3;font-family:Manrope,system-ui,sans-serif;padding:24px;text-align:center">'+
      '<div style="max-width:460px"><div style="letter-spacing:.35em;color:#D6B46A;font-size:12px">VÉRAX GENÈVE · ADMIN SECURITY</div>'+
      '<h1 style="font-family:\'Cormorant Garamond\',serif;font-size:44px;margin:18px 0 10px">Two-Factor Required</h1>'+
      '<p id="mfaMsg" style="color:#9aa0ab;margin:0 auto 22px">Admin access needs an authenticator code (Google Authenticator / Authy). Signed in as '+escHtml(session.user.email||"")+'.</p>'+
      '<div id="mfaQr" style="margin:0 auto 16px"></div>'+
      '<input id="mfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6-digit code" '+
      'style="background:#101218;border:1px solid #333;color:#F1EDE3;padding:14px 18px;font-size:18px;letter-spacing:.3em;text-align:center;width:220px">'+
      '<div style="margin-top:20px"><button id="mfaVerify" style="background:#D6B46A;color:#050608;border:0;padding:14px 34px;letter-spacing:.15em;font-size:12px;font-weight:700;cursor:pointer">VERIFY</button> '+
      '<button id="mfaOut" style="background:none;color:#F1EDE3;border:1px solid #444;padding:14px 28px;letter-spacing:.15em;font-size:12px;cursor:pointer">SIGN OUT</button></div>'+
      '</div></div>';
    var factorId=null,msg=document.getElementById("mfaMsg");
    document.getElementById("mfaOut").onclick=function(){
      signOut().then(function(){location.href="login.html";});};
    listFactors().then(function(factors){
      var totp=factors.filter(function(f){return f.factor_type==="totp"&&f.status==="verified";})[0];
      if(totp){factorId=totp.id;return;}
      return enrollMFA().then(function(data){
        factorId=data.id;
        var qr=data.totp&&data.totp.qr_code,secret=data.totp&&data.totp.secret;
        if(qr)document.getElementById("mfaQr").innerHTML=
          '<img alt="MFA QR code" style="background:#fff;padding:10px;width:190px" src="'+escHtml(qr)+'">'+
          '<p style="color:#9aa0ab;font-size:12px;margin-top:10px">Scan with your authenticator app, then enter the code. Secret (keep private):<br><b style="color:#D6B46A;word-break:break-all">'+escHtml(secret||"")+'</b></p>';
      });
    }).catch(function(){msg.textContent="Could not start two-factor setup. Check Supabase MFA is enabled, then reload.";});
    document.getElementById("mfaVerify").onclick=function(){
      var code=document.getElementById("mfaCode").value.trim();
      if(!factorId||!/^\d{6}$/.test(code)){msg.textContent="Enter the 6-digit code from your authenticator app.";return;}
      challengeAndVerify(factorId,code).then(function(){location.reload();})
        .catch(function(){msg.textContent="Wrong or expired code. Try the newest code.";});
    };
  }

  /* ---------- public API ---------- */
  function signUp(name, email, password) {
    var pwErr=validatePassword(password);
    if(pwErr) return Promise.reject(new Error(pwErr));
    try{throttleCheck("signup");}catch(e){return Promise.reject(e);}
    return api("/auth/v1/signup", {
      body: { email: email, password: password, data: { full_name: name } }
    }).then(function (data) {
      var session = storeAuthResponse(data);
      return { user: (data && data.user) || null, session: session,
               needsEmailConfirm: !session };
    }).catch(function(err){throttleFail("signup");throw safeAuthError(err);});
  }

  function signIn(email, password) {
    try{throttleCheck("login");}catch(e){return Promise.reject(e);}
    return api("/auth/v1/token?grant_type=password", {
      body: { email: email, password: password }
    }).then(function (data) {
      var session = storeAuthResponse(data);
      throttleOk("login");
      return { user: session && session.user, session: session };
    }).catch(function(err){throttleFail("login");throw safeAuthError(err);});
  }

  function signOut() {
    var done = function () { saveSession(null); };
    return api("/auth/v1/logout", { auth: true })
      .then(done, done); // clear locally even if the network call fails
  }

  function resetPassword(email) {
    try{throttleCheck("reset");}catch(e){return Promise.resolve(null);}
    throttleFail("reset"); /* count every request, success or not */
    return api("/auth/v1/recover", { body: { email: email } })
      .then(function(){return null;},function(){return null;});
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
      if(aalLevel()!=="aal2"){showMfaScreen(session);return null;}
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
    escHtml: escHtml,
    validatePassword: validatePassword,
    enrollMFA: enrollMFA,
    listFactors: listFactors,
    challengeAndVerify: challengeAndVerify,
    aalLevel: aalLevel,
    ADMIN_EMAILS: ADMIN_EMAILS,
    onChange: function (fn) { listeners.push(fn); }
  };
})();

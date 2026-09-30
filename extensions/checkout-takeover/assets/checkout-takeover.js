/**
 * PingGo Checkout — storefront takeover.
 *
 * Intercepts the theme's checkout and "Buy it now" buttons, opens a checkout
 * session on our API, and sends the shopper to our hosted checkout instead of
 * Shopify's.
 *
 * THE RULE THIS FILE LIVES BY: fail open.
 *
 * Every failure path — our API down, the cart unreadable, a slow network, an
 * unexpected theme — must end with the shopper on Shopify's native checkout,
 * never on a broken page. A checkout app that breaks checkout is worse than no
 * checkout app, so the interception is undone and the original action replayed
 * whenever anything at all goes wrong.
 */
(function () {
  "use strict";

  var configEl = document.getElementById("pinggo-checkout-config");
  if (!configEl) return;

  var settings;
  try {
    settings = JSON.parse(configEl.textContent || "{}");
  } catch (e) {
    return;
  }
  if (!settings.shopDomain || !settings.apiBase || !settings.checkoutBase) return;

  var API = settings.apiBase.replace(/\/+$/, "");
  var CHECKOUT = settings.checkoutBase.replace(/\/+$/, "");
  var CACHE_KEY = "pinggo_ck_enabled";
  var CACHE_TTL_MS = 5 * 60 * 1000;
  var REQUEST_TIMEOUT_MS = 8000;

  var busy = false;
  var enabled = false;

  /**
   * Opt-in tracing.
   *
   * This script fails open by design: when anything goes wrong it steps aside
   * and lets Shopify's checkout through. That is the right behaviour for
   * shoppers and miserable for diagnosis, because a takeover that never
   * happens looks identical to one that was never installed.
   *
   * Turn it on with ?pinggo_debug=1, or once per browser with
   * localStorage.setItem('pinggo_debug','1').
   */
  var DEBUG = false;
  try {
    DEBUG =
      /[?&]pinggo_debug=1/.test(window.location.search) ||
      window.localStorage.getItem("pinggo_debug") === "1";
  } catch (e) {
    DEBUG = /[?&]pinggo_debug=1/.test(window.location.search);
  }

  function log() {
    if (!DEBUG) return;
    var args = Array.prototype.slice.call(arguments);
    args.unshift("[PingGo]");
    console.log.apply(console, args);
  }

  // ── Utilities ──────────────────────────────────────────────────────────────

  /**
   * fetch with a hard timeout. Without one, a hung request leaves the shopper
   * staring at our overlay with the native checkout already suppressed.
   */
  function request(url, options) {
    options = options || {};
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    if (controller) options.signal = controller.signal;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, REQUEST_TIMEOUT_MS);

    return fetch(url, options)
      .then(function (res) {
        clearTimeout(timer);
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .catch(function (err) {
        clearTimeout(timer);
        throw err;
      });
  }

  function readCache() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (Date.now() > parsed.expiresAt) return null;
      return parsed.enabled;
    } catch (e) {
      return null;
    }
  }

  function writeCache(value) {
    try {
      sessionStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ enabled: value, expiresAt: Date.now() + CACHE_TTL_MS })
      );
    } catch (e) {
      // Private browsing, or storage full. The extra request is harmless.
    }
  }

  // ── Modal shell ────────────────────────────────────────────────────────────

  /**
   * The sheet opens the instant the shopper clicks — before the session even
   * exists — and shows a skeleton of the checkout until the real one reports
   * ready and cross-fades in. One continuous surface from click to form, rather
   * than a spinner, then a blank pause, then a modal popping in.
   *
   * Phones get a bottom sheet (thumb-reachable, reads as "still in the store");
   * wider screens get a centred card.
   *
   * Styles live in one injected <style> with namespaced classes, so nothing
   * here can collide with the theme's CSS, and the layout can respond to the
   * viewport with media queries rather than a width sniffed once at open.
   */

  var STYLE_ID = "pinggo-ck-style";

  var CSS =
    ".pinggo-ck{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:flex-end;" +
    "justify-content:center;background:rgba(12,12,18,0);-webkit-tap-highlight-color:transparent;" +
    "transition:background-color .28s ease;font:500 13px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}" +
    ".pinggo-ck.is-open{background:rgba(12,12,18,.56)}" +
    ".pinggo-ck__panel{position:relative;width:100%;height:calc(100% - 14px);background:#fff;" +
    "border-radius:18px 18px 0 0;overflow:hidden;box-shadow:0 -10px 40px rgba(0,0,0,.20);" +
    "transform:translateY(100%);transition:transform .38s cubic-bezier(.32,.72,0,1)}" +
    ".pinggo-ck.is-open .pinggo-ck__panel{transform:none}" +
    "@media (min-width:640px){" +
    ".pinggo-ck{align-items:center;padding:24px}" +
    ".pinggo-ck.is-open{-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}" +
    ".pinggo-ck__panel{max-width:480px;height:min(90vh,860px);border-radius:20px;opacity:0;" +
    "box-shadow:0 32px 90px rgba(0,0,0,.32),0 0 0 1px rgba(0,0,0,.05);" +
    "transform:translateY(18px) scale(.97);" +
    "transition:transform .32s cubic-bezier(.2,.8,.2,1),opacity .22s ease}" +
    ".pinggo-ck.is-open .pinggo-ck__panel{opacity:1}}" +
    ".pinggo-ck__frame{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;" +
    "background:transparent;opacity:0;pointer-events:none;transition:opacity .3s ease}" +
    ".pinggo-ck.is-ready .pinggo-ck__frame{opacity:1;pointer-events:auto}" +
    ".pinggo-ck__skel{position:absolute;inset:0;display:flex;flex-direction:column;background:#f6f6f7;" +
    "transition:opacity .25s ease}" +
    ".pinggo-ck.is-ready .pinggo-ck__skel{opacity:0;pointer-events:none}" +
    ".pinggo-ck__bar{height:64px;flex:none;display:flex;align-items:center;gap:12px;padding:0 20px;" +
    "background:#fff;border-bottom:1px solid #ececef}" +
    ".pinggo-ck__body{padding:16px;display:flex;flex-direction:column;gap:14px}" +
    ".pinggo-ck__card{background:#fff;border:1px solid #ececef;border-radius:14px;padding:18px;" +
    "display:flex;flex-direction:column;gap:12px}" +
    ".pinggo-ck__b{border-radius:8px;background:linear-gradient(90deg,#efeff2 25%,#e4e4e9 37%,#efeff2 63%);" +
    "background-size:400% 100%;animation:pinggo-shimmer 1.3s ease infinite}" +
    ".pinggo-ck__status{display:flex;align-items:center;justify-content:center;gap:8px;color:#5c5f66;" +
    "padding:6px 0 2px}" +
    ".pinggo-ck__spin{animation:pinggo-spin .7s linear infinite}" +
    ".pinggo-ck__x{margin-left:auto;width:36px;height:36px;border:0;border-radius:999px;background:transparent;" +
    "color:#6b6f76;display:flex;align-items:center;justify-content:center;cursor:pointer}" +
    ".pinggo-ck__x:hover{background:rgba(0,0,0,.06)}" +
    "@keyframes pinggo-shimmer{0%{background-position:100% 50%}100%{background-position:0 50%}}" +
    "@keyframes pinggo-spin{to{transform:rotate(360deg)}}" +
    "@media (prefers-reduced-motion:reduce){.pinggo-ck,.pinggo-ck__panel,.pinggo-ck__frame," +
    ".pinggo-ck__skel{transition:none!important}.pinggo-ck__b{animation:none}}";

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = CSS;
    (document.head || document.documentElement).appendChild(style);
  }

  function bone(width, height, extra) {
    return (
      '<div class="pinggo-ck__b" style="width:' + width + ";height:" + height + "px" +
      (extra ? ";" + extra : "") + '"></div>'
    );
  }

  /** A step card: numbered header, then `rows` fields and a button if open. */
  function skeletonCard(rows) {
    var html =
      '<div class="pinggo-ck__card"><div style="display:flex;align-items:center;gap:12px">' +
      bone("28px", 28, "border-radius:999px;flex:none") +
      bone("42%", 15) +
      "</div>";
    for (var i = 0; i < rows; i++) html += bone("100%", 52, "border-radius:10px");
    if (rows) html += bone("100%", 52, "border-radius:10px;opacity:.7");
    return html + "</div>";
  }

  /** The open sheet, or null. Only ever one. */
  var modal = null;

  function openShell() {
    if (modal) return modal;
    injectStyles();

    var shell = document.createElement("div");
    shell.className = "pinggo-ck";
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-modal", "true");
    shell.setAttribute("aria-label", "Checkout");

    var panel = document.createElement("div");
    panel.className = "pinggo-ck__panel";

    var skel = document.createElement("div");
    skel.className = "pinggo-ck__skel";
    skel.setAttribute("aria-hidden", "false");
    skel.innerHTML =
      '<div class="pinggo-ck__bar">' +
      bone("110px", 22) +
      bone("96px", 24, "border-radius:999px;margin-left:auto") +
      '<button type="button" class="pinggo-ck__x" aria-label="Close checkout" style="margin-left:4px">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
      "</button></div>" +
      '<div class="pinggo-ck__body">' +
      '<div class="pinggo-ck__status" role="status" aria-live="polite">' +
      '<svg class="pinggo-ck__spin" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9" stroke="#d6d7db" stroke-width="3"/>' +
      '<path d="M21 12a9 9 0 0 0-9-9" stroke="#1f2124" stroke-width="3" stroke-linecap="round"/></svg>' +
      "<span>Preparing your secure checkout…</span></div>" +
      '<div class="pinggo-ck__card" style="flex-direction:row;align-items:center;gap:12px;padding:12px 16px">' +
      bone("40px", 40, "flex:none") +
      '<div style="flex:1;display:flex;flex-direction:column;gap:6px">' +
      bone("45%", 13) +
      bone("25%", 10) +
      "</div>" +
      bone("64px", 18) +
      "</div>" +
      skeletonCard(2) +
      skeletonCard(0) +
      skeletonCard(0) +
      "</div>";

    panel.appendChild(skel);
    shell.appendChild(panel);

    var m = {
      shell: shell,
      panel: panel,
      frame: null,
      closed: false,
      ready: false,
      onClose: null,
      previousOverflow: document.documentElement.style.overflow,
      previousFocus: document.activeElement
    };

    // A tap on the dimmed backdrop closes, as every sheet on a phone does. The
    // cart is untouched, so closing costs the shopper nothing.
    shell.addEventListener("click", function (event) {
      if (event.target === shell) closeShell();
    });
    skel.querySelector(".pinggo-ck__x").addEventListener("click", function () {
      closeShell();
    });

    document.addEventListener("keydown", onShellKey);
    document.body.appendChild(shell);
    document.documentElement.style.overflow = "hidden";

    // Two frames, so the browser paints the closed state before the open
    // class lands — otherwise there is nothing to transition from.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        shell.classList.add("is-open");
      });
    });

    modal = m;
    return m;
  }

  function onShellKey(event) {
    if (event.key === "Escape") closeShell();
  }

  /**
   * Closes the sheet. `immediate` skips the exit animation — used when we are
   * about to navigate away and a half-finished slide would only flicker.
   */
  function closeShell(immediate) {
    var m = modal;
    if (!m || m.closed) return;
    m.closed = true;
    modal = null;
    busy = false;

    document.removeEventListener("keydown", onShellKey);
    if (m.onClose) m.onClose();
    document.documentElement.style.overflow = m.previousOverflow;

    function remove() {
      if (m.shell.parentNode) m.shell.parentNode.removeChild(m.shell);
    }

    if (immediate) {
      remove();
    } else {
      m.shell.classList.remove("is-open");
      setTimeout(remove, 320);
    }

    try {
      if (m.previousFocus && m.previousFocus.focus) m.previousFocus.focus();
    } catch (e) {
      // The element may have been re-rendered away by the theme; harmless.
    }
  }

  // ── Attribution ────────────────────────────────────────────────────────────

  function attribution() {
    try {
      var params = new URLSearchParams(window.location.search);
      var data = {};
      var map = {
        utm_source: "source",
        utm_medium: "medium",
        utm_campaign: "campaign",
        utm_term: "term",
        utm_content: "content"
      };
      Object.keys(map).forEach(function (key) {
        var value = params.get(key);
        if (value) data[map[key]] = value.slice(0, 200);
      });
      if (document.referrer) data.referrer = document.referrer.slice(0, 500);
      data.landingPage = window.location.href.slice(0, 500);
      return data;
    } catch (e) {
      return undefined;
    }
  }

  // ── Cart reading ───────────────────────────────────────────────────────────

  function cartLines() {
    return request(window.Shopify && window.Shopify.routes
      ? window.Shopify.routes.root + "cart.js"
      : "/cart.js"
    ).then(function (cart) {
      if (!cart || !cart.items || cart.items.length === 0) {
        throw new Error("empty cart");
      }
      return cart.items.map(function (item) {
        var line = {
          variantGid: "gid://shopify/ProductVariant/" + item.variant_id,
          quantity: item.quantity
        };
        // Line item properties carry personalisation (engraving, gift notes);
        // dropping them would silently lose what the shopper asked for.
        if (item.properties) {
          var props = {};
          var kept = 0;
          Object.keys(item.properties).forEach(function (key) {
            // Underscore-prefixed keys are theme/app internals, not shopper data.
            if (key.charAt(0) === "_" || kept >= 20) return;
            var value = item.properties[key];
            if (value == null) return;
            props[key] = String(value).slice(0, 500);
            kept++;
          });
          if (kept > 0) line.properties = props;
        }
        return line;
      });
    });
  }

  /** Reads a single variant straight off a product form, for "Buy it now". */
  function formLines(form) {
    var idInput = form.querySelector('[name="id"]');
    if (!idInput || !idInput.value) return null;
    var qtyInput = form.querySelector('[name="quantity"]');
    var quantity = qtyInput ? parseInt(qtyInput.value, 10) : 1;
    return [
      {
        variantGid: "gid://shopify/ProductVariant/" + idInput.value,
        quantity: quantity > 0 ? quantity : 1
      }
    ];
  }

  // ── Takeover ───────────────────────────────────────────────────────────────

  /**
   * Opens our checkout, or hands back to the theme.
   *
   * `fallback` replays whatever the shopper originally did. It is called from
   * every failure branch, which is what makes the interception safe to attempt
   * at all.
   */
  function takeover(linesPromise, fallback) {
    if (busy) return;
    busy = true;
    var sheet = openShell();

    linesPromise
      .then(function (lines) {
        // The shopper closed the sheet while we were reading the cart.
        if (sheet.closed) throw { cancelled: true };
        return request(API + "/checkout/public/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shopDomain: settings.shopDomain,
            lines: lines,
            sourceCartToken: settings.cartToken || undefined,
            attribution: attribution()
          })
        });
      })
      .then(function (body) {
        if (sheet.closed) throw { cancelled: true };
        var token = body && body.data && body.data.token;
        if (!token) throw new Error("no token");
        openCheckout(token, sheet);
      })
      .catch(function (err) {
        // Closing the sheet mid-load is a choice, not a failure — the shopper
        // wanted to stay on the store, so don't push them into a checkout.
        if ((err && err.cancelled) || sheet.closed) {
          log("Checkout cancelled by the shopper before it loaded");
          busy = false;
          return;
        }
        closeShell(true);
        log("Takeover failed, falling back to Shopify checkout:", err && err.message);
        // Something went wrong on our side — give the shopper Shopify's
        // checkout rather than nothing.
        fallback();
      });
  }

  // ── The checkout modal ─────────────────────────────────────────────────────

  /**
   * Opens the checkout over the storefront, so the shopper never leaves.
   *
   * Falls back to a full-page redirect whenever the modal can't be trusted to
   * work: a browser without postMessage, a frame that never reports ready, or
   * a payment step that refuses to be embedded. The redirect is the same
   * checkout at the same URL, so nothing is lost by taking it.
   */
  function openCheckout(token, sheet) {
    var base = CHECKOUT + "/checkout/" + encodeURIComponent(token);

    // replace(), not assign(): Back from the checkout should return to the
    // cart, not bounce through this interception again. The skeleton stays up
    // while the browser navigates, so there is no flash of the store.
    function redirect() {
      window.location.replace(base);
    }

    if (!window.postMessage || !window.addEventListener) {
      log("No postMessage support; redirecting instead of opening the modal");
      redirect();
      return;
    }

    var checkoutOrigin;
    try {
      checkoutOrigin = new URL(CHECKOUT).origin;
    } catch (e) {
      redirect();
      return;
    }

    var frame = document.createElement("iframe");
    frame.className = "pinggo-ck__frame";
    frame.src = base + "?display=modal";
    frame.setAttribute("title", "Checkout");
    // `payment` is what lets gateway SDKs inside the frame use the Payment
    // Request API; without it some UPI and card flows silently degrade.
    frame.setAttribute("allow", "payment *; clipboard-write");

    // Loads underneath the skeleton and cross-fades in on `pinggo:ready`.
    sheet.panel.appendChild(frame);
    sheet.frame = frame;

    function onMessage(event) {
      // The only trust boundary here. Anything from another origin is noise or
      // an attack, and is ignored outright.
      if (event.origin !== checkoutOrigin) return;
      if (sheet.closed) return;
      var data = event.data || {};

      switch (data.type) {
        case "pinggo:ready":
          sheet.ready = true;
          sheet.shell.classList.add("is-ready");
          try {
            frame.focus();
          } catch (e) {
            // Focus is a nicety for keyboard users; never worth failing over.
          }
          log("Checkout modal ready");
          break;

        case "pinggo:close":
          log("Checkout closed by the shopper");
          closeShell();
          break;

        case "pinggo:breakout":
          // A payment page that cannot be framed. Promote it to the whole
          // window rather than trapping it in the modal.
          if (typeof data.url === "string") {
            log("Payment needs the full page; leaving the modal", data.url);
            sheet.closed = true;
            window.location.href = data.url;
          }
          break;

        case "pinggo:done":
          log("Checkout completed");
          closeShell(true);
          // The checkout owns the confirmation screen, so the storefront only
          // needs to go wherever it says — or to the order status it opened.
          window.location.href =
            typeof data.url === "string" && data.url ? data.url : base;
          break;

        default:
          break;
      }
    }

    window.addEventListener("message", onMessage);
    sheet.onClose = function () {
      window.removeEventListener("message", onMessage);
    };

    /**
     * If the frame never reports ready — blocked by CSP, an ad blocker, or an
     * outage — fall back to the full page. Without this the shopper would be
     * left looking at a skeleton with no way forward.
     */
    setTimeout(function () {
      if (!sheet.ready && !sheet.closed) {
        log("Modal did not load in time; redirecting to the full checkout");
        window.removeEventListener("message", onMessage);
        redirect();
      }
    }, 8000);
  }

  // ── Interception ───────────────────────────────────────────────────────────

  var CHECKOUT_SELECTORS = [
    '[name="checkout"]',
    'a[href$="/checkout"]',
    'a[href*="/checkout?"]',
    'button[value="Checkout"]',
    '.cart__checkout',
    '#CartDrawer-Checkout',
    '[data-pinggo-checkout]'
  ].join(",");

  /**
   * "Buy it now" / dynamic checkout buttons.
   *
   * The custom-element tags are listed alongside the button class on purpose:
   * Shopify renders these inside a shadow root in several themes, and a click
   * inside a shadow root is retargeted to its host. `closest()` from the host
   * would never see the inner `.shopify-payment-button__button`, so without the
   * tag names the interception silently misses and the shopper lands on
   * Shopify's checkout.
   */
  var BUY_NOW_SELECTOR = [
    ".shopify-payment-button__button",
    "shopify-accelerated-checkout",
    "shopify-accelerated-checkout-cart",
    "shopify-payment-button",
    '[data-shopify="payment-button"]'
  ].join(",");

  function closestMatch(element, selector) {
    if (!element || !element.closest) return null;
    try {
      return element.closest(selector);
    } catch (e) {
      return null;
    }
  }

  function onClick(event) {
    if (!enabled || busy) return;
    // Let modified clicks through — a shopper opening checkout in a new tab is
    // making a deliberate choice.
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    if (event.button !== undefined && event.button !== 0) return;

    var target = event.target;

    var buyNow = closestMatch(target, BUY_NOW_SELECTOR);
    if (buyNow && !settings.takeoverBuyNow) {
      log('"Buy it now" clicked, but takeover is off for it in the theme editor');
      return;
    }
    if (buyNow) {
      // The button can sit outside the product form (or inside a shadow root
      // whose host is a sibling of it), so fall back to the page's add-to-cart
      // form rather than giving up.
      var form =
        closestMatch(buyNow, "form") ||
        document.querySelector('form[action*="/cart/add"]');
      var lines = form ? formLines(form) : null;
      if (!lines) {
        log("Could not read a variant from the product form — leaving it to the theme");
        return; // can't read it — let the theme handle it
      }
      log("Intercepting Buy it now", lines);
      event.preventDefault();
      event.stopPropagation();
      takeover(Promise.resolve(lines), function () {
        // Dynamic checkout buttons re-render; re-clicking is unreliable, so
        // send the shopper to the cart, which always works.
        window.location.href = "/cart";
      });
      return;
    }

    var trigger = closestMatch(target, CHECKOUT_SELECTORS);
    if (!trigger) return;

    log("Intercepting checkout button", trigger);
    event.preventDefault();
    event.stopPropagation();

    takeover(cartLines(), function () {
      // Replay the original intent natively.
      if (trigger.tagName === "A" && trigger.href) {
        window.location.href = trigger.href;
      } else {
        var form = closestMatch(trigger, "form");
        if (form) {
          form.setAttribute("data-pinggo-bypass", "true");
          form.submit();
        } else {
          window.location.href = "/checkout";
        }
      }
    });
  }

  function onSubmit(event) {
    if (!enabled || busy) return;
    var form = event.target;
    if (!form || form.getAttribute("data-pinggo-bypass") === "true") return;

    // Only the cart form, and only when it was the checkout button that
    // submitted it — "update cart" must still behave normally.
    var action = form.getAttribute("action") || "";
    if (action.indexOf("/cart") === -1) return;

    var submitter = event.submitter;
    if (!submitter || submitter.name !== "checkout") return;

    event.preventDefault();
    takeover(cartLines(), function () {
      form.setAttribute("data-pinggo-bypass", "true");
      form.submit();
    });
  }

  // ── Boot ───────────────────────────────────────────────────────────────────

  function attach() {
    // Capture phase, so we run before theme handlers that would otherwise
    // navigate away or open a cart drawer first.
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
  }

  function boot() {
    log("Booting", {
      shop: settings.shopDomain,
      api: API,
      checkout: CHECKOUT,
      takeoverBuyNow: settings.takeoverBuyNow
    });

    // Debugging always asks the server fresh — otherwise a stale "off" cached
    // before the merchant enabled the checkout hides the real answer for five
    // minutes, which is exactly when someone is trying to work out why nothing
    // is happening.
    var cached = DEBUG ? null : readCache();

    if (cached === false) {
      log("Cached as disabled; not attaching. Re-check with ?pinggo_debug=1");
      return;
    }
    if (cached === true) {
      enabled = true;
      attach();
      log("Enabled (from cache); listening for checkout clicks");
      return;
    }

    request(API + "/checkout/public/config/" + encodeURIComponent(settings.shopDomain))
      .then(function (body) {
        var data = body && body.data;
        var isOn = Boolean(data && data.enabled);
        writeCache(isOn);
        log("Config from server:", { enabled: isOn });
        if (isOn) {
          enabled = true;
          attach();
          log("Listening for checkout clicks");
        } else {
          log('Checkout is OFF for this store — turn on "Checkout on your storefront" in PingGo');
        }
      })
      .catch(function (err) {
        // Couldn't reach us — leave the native checkout completely alone.
        log("Could not reach the PingGo API:", err && err.message);
        writeCache(false);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

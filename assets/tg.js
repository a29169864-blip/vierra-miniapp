/* vierra miniapp — tg.js
   Telegram WebApp bridge. guards every call — older clients / non-TG browsers
   lack parts of the API. the sendData contract: it ONLY delivers when the
   WebApp was opened from a web_app button in a reply OR inline keyboard.
   opened from the chat menu button it throws / no-ops — that is the root cause
   of "taps don't respond". tg.send returns true/false so ui.js can show the
   guidance banner instead of dying silently. */
(function (global) {
    "use strict";

    var TG = global.Telegram && global.Telegram.WebApp ? global.Telegram.WebApp : null;

    var tg = {
        ready: false,
        available: !!TG,
        sendDataAvailable: true   // optimistic; flipped false on first throw
    };

    function safe(fn, fallback) {
        try { return fn(); } catch (e) { return fallback; }
    }

    tg.init = function () {
        if (!TG) { tg.available = false; return; }
        safe(function () { TG.ready(); });
        safe(function () { TG.expand(); });
        // disable the in-app closing confirm — we close ourselves on send.
        safe(function () { TG.disableVerticalSwipes && TG.disableVerticalSwipes(); });
        tg.ready = true;
    };

    // theme string for the topbar meta (compact).
    tg.themeTag = function () {
        if (!TG) return "web";
        var c = safe(function () { return TG.colorScheme; }, null);
        if (c === "light") return "light";
        if (c === "dark") return "dark";
        return "control";
    };

    // light haptic tick — wrapped, older clients lack HapticFeedback.
    tg.tap = function () {
        if (!TG) return;
        safe(function () {
            TG.HapticFeedback && TG.HapticFeedback.impactOccurred("light");
        });
    };

    // error/destructive haptic.
    tg.warn = function () {
        if (!TG) return;
        safe(function () {
            TG.HapticFeedback && TG.HapticFeedback.notificationOccurred("error");
        });
    };

    // send a command string to the bot via web_app_data.
    // returns true if dispatched, false if the launch context can't deliver
    // (opened from menu button / direct link). the app closes on success —
    // that is Telegram's contract, not a bug.
    tg.send = function (cmd) {
        if (!TG) {
            // not inside Telegram at all (e.g. preview in a browser) —
            // surface the command so the dev can copy it.
            return false;
        }
        try {
            TG.sendData(cmd);
            return true;
        } catch (e) {
            tg.sendDataAvailable = false;
            return false;
        }
    };

    tg.close = function () {
        if (!TG) return;
        safe(function () { TG.close(); });
    };

    global.VTg = tg;
})(window);

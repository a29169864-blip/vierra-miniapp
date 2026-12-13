/* vierra miniapp — ui.js
   rendering + interaction. no inline onclick — addEventListener is more
   reliable inside Telegram's WebView (some client builds drop inline handler
   resolution under their CSP). tap → haptic + pressed state + toast, then
   tg.send. if send fails (opened from menu button) we surface a persistent
   guidance banner instead of dying silently. */
(function (global) {
    "use strict";

    var groupsEl = document.getElementById("groups");
    var toastEl  = document.getElementById("toast");
    var searchEl = document.getElementById("search");
    var metaEl   = document.getElementById("topbar-meta");
    var panelEl  = document.getElementById("panel");

    var toastTimer = null;

    function el(tag, cls, html) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }

    // render a single button. returns the node.
    function renderBtn(it) {
        var b = el("button", "btn" + (it.wide ? " is-wide" : "") + (it.danger ? " is-danger" : ""));
        b.type = "button";
        b.setAttribute("data-cmd", it.cmd);
        b.setAttribute("data-label", it.label);

        var row = el("div", "btn-row");
        if (it.icon) {
            var ic = el("span", "btn-icon", it.icon);
            row.appendChild(ic);
        }
        var body = el("div", "btn-body");
        body.appendChild(el("div", "btn-label", it.label));
        body.appendChild(el("div", "btn-cmd", it.cmd));
        row.appendChild(body);
        b.appendChild(row);

        return b;
    }

    function renderGroup(g, filter) {
        var f = filter.trim().toLowerCase();
        var items = g.items.filter(function (it) {
            if (!f) return true;
            return it.label.toLowerCase().indexOf(f) !== -1 ||
                   it.cmd.toLowerCase().indexOf(f) !== -1;
        });
        if (!items.length) return null;

        var wrap = el("div", "group");
        var head = el("div", "group-head");
        head.appendChild(el("span", "group-title", g.title));
        head.appendChild(el("span", "group-count", String(items.length)));
        wrap.appendChild(head);

        var grid = el("div", "grid");
        for (var i = 0; i < items.length; i++) {
            grid.appendChild(renderBtn(items[i]));
        }
        wrap.appendChild(grid);
        return wrap;
    }

    function renderAll(filter) {
        filter = filter || "";
        groupsEl.innerHTML = "";
        var any = false;
        for (var i = 0; i < VCommands.groups.length; i++) {
            var node = renderGroup(VCommands.groups[i], filter);
            if (node) { groupsEl.appendChild(node); any = true; }
        }
        if (!any) {
            groupsEl.appendChild(el("div", "empty", "no commands match"));
        }
    }

    function showToast(text, cmd, warn) {
        clearTimeout(toastTimer);
        toastEl.className = "toast" + (warn ? " is-warn" : "");
        var html = text;
        if (cmd) {
            html += '<span class="toast-cmd">' + escapeHtml(cmd) + '</span>';
        }
        toastEl.innerHTML = html;
        toastEl.classList.add("is-visible");
    }

    function hideToast() {
        toastEl.classList.remove("is-visible");
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
        });
    }

    // guidance banner — shown when tg.send returned false (menu-button launch).
    function showGuidance() {
        var existing = document.getElementById("guidance-banner");
        if (existing) return;
        var banner = el("div", "banner");
        banner.id = "guidance-banner";
        banner.innerHTML = "<b>Commands won't deliver from this launch.</b><br>" +
            "Telegram only routes Mini App data to the bot when the app is opened " +
            "from a web_app keyboard button. Close this view and tap " +
            "<b>Open vierra</b> in chat, then taps here will fire.";
        var btn = el("button", "banner-btn", "Back to chat");
        btn.type = "button";
        btn.addEventListener("click", function () { VTg.close(); });
        banner.appendChild(btn);
        panelEl.insertBefore(banner, document.querySelector(".search"));
    }

    // dispatch a tap.
    function dispatch(cmd, btn) {
        VTg.tap();
        btn.classList.add("is-pressed");
        // visual feedback before the app closes on sendData success.
        showToast("→ sent", cmd, false);

        var ok = VTg.send(cmd);
        if (!ok) {
            VTg.warn();
            showToast("not delivered — see below", cmd, true);
            btn.classList.remove("is-pressed");
            showGuidance();
            return;
        }
        // success: app closes (Telegram contract). nothing to clean up.
        // BUT some Telegram client builds no-op sendData instead of throwing
        // when the app was launched from the chat menu button — the call
        // returns without sending AND without closing. a real successful
        // sendData closes the WebView immediately, so this deferred probe
        // never fires in that case. if it fires, the call no-oped → guide.
        setTimeout(function () {
            // page still alive → sendData did not close us.
            VTg.warn();
            showToast("not delivered — see below", cmd, true);
            btn.classList.remove("is-pressed");
            showGuidance();
        }, 600);
    }

    function bind() {
        // event delegation — one listener handles all buttons, survives
        // search re-renders.
        groupsEl.addEventListener("click", function (ev) {
            var btn = ev.target.closest(".btn");
            if (!btn || !groupsEl.contains(btn)) return;
            var cmd = btn.getAttribute("data-cmd");
            if (!cmd) return;
            dispatch(cmd, btn);
        });

        searchEl.addEventListener("input", function () {
            renderAll(searchEl.value);
        });
    }

    function setMeta(tag) {
        metaEl.textContent = tag;
    }

    global.VUi = {
        renderAll: renderAll,
        bind: bind,
        setMeta: setMeta
    };
})(window);

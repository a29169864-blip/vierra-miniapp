/* vierra miniapp — app.js
   bootstrap. wires tg bridge → command catalog → ui. */
(function () {
    "use strict";

    function boot() {
        VTg.init();
        VUi.renderAll("");
        VUi.bind();
        VUi.setMeta(VTg.themeTag());
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();

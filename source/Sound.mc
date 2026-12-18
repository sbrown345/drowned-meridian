import Toybox.Application;
import Toybox.Lang;
import Toybox.System;

// Sound effects only, off until the player turns them on.
const MIN_GAP_MS = 200;

class Snd {
    var on = false;
    var clips = {};
    var quietUntil = 0;

    function initialize() {
        on = Application.Storage.getValue("snd") == true;
    }

    function available() {
        return (Toybox has :Audio) && (Toybox.Audio has :Output);
    }

    function setOn(v) {
        on = v;
        Application.Storage.setValue("snd", v);
        if (!on) { stopAll(); }
    }

    function stopAll() {
        if (!available()) { return; }
        quietUntil = 0;
        try { Toybox.Audio.Output.stop(); } catch (e) {}
    }

    // A sound never cuts into another, and plays stay MIN_GAP_MS apart: rapid plays are a suspect in fenix 9 Pro
    // crashes (monkeyjump WATCH-PERF.md, WristDoom's RTL trap), not yet settled by MJ Risk's audioBurst.
    function sfx(id) {
        if (!on || !available() || id < 0) { return; }
        var t = System.getTimer();
        if (t < quietUntil) { return; }
        var ms = GD.AUD_MS[id];
        quietUntil = t + (ms > MIN_GAP_MS ? ms : MIN_GAP_MS);
        try {
            var c = clips.get(id);
            if (c == null) {
                c = Application.loadResource(GD.AUD[id]);
                clips.put(id, c);
            }
            Toybox.Audio.Output.play(c, 0);
        } catch (e) {
        }
    }
}

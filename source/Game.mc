import Toybox.Application;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;

// Op codes of the script program in GD.P. tools/compile.ts writes the program; keep the two in step.
enum {
    OP_RET = 0,
    OP_SAY = 1,
    OP_SET = 2,
    OP_CLR = 3,
    OP_GIVE = 4,
    OP_TAKE = 5,
    OP_GO = 6,
    OP_IFNOT = 7,
    OP_JMP = 8,
    OP_CHOICES = 9,
    OP_MORSE = 10,
    OP_SFX = 11,
    OP_CLIP = 12,
    OP_WAIT = 13,
    OP_WALK = 14,
    OP_FACE = 15,
    OP_CARD = 16,
    OP_SHAKE = 18,
    OP_LISTEN = 19,
    OP_END = 20,
    OP_HOLD = 21,
    OP_SCRAP = 22
}

enum {
    WAIT_NONE,
    WAIT_SAY,
    WAIT_CHOICE,
    WAIT_WALK,
    WAIT_TIME,
    WAIT_MORSE,
    WAIT_CARD,
    WAIT_LISTEN,
    WAIT_FADE
}

const SAVE_VERSION = 1;

// Everything a save holds, plus the script interpreter that changes it.
class Game {
    var scene = 0;
    var nx = 233;
    var ny = 400;
    var face = 1;
    var flags;
    var inv = [];
    var clips = 0;
    var held = -1;

    var pc = -1;
    var wait = WAIT_NONE;
    var waitUntil = 0;
    var sayWho = -1;
    var sayText = "";
    var choices = [];
    var cardText = "";
    var morseIdx = 0;
    var listenIdx = 0;
    var pendingScene = -1;
    var pendingEntry = 0;
    var ended = false;
    var view;

    function initialize(v) {
        view = v;
        flags = new [GD.FLAG_COUNT];
        for (var i = 0; i < GD.FLAG_COUNT; i++) { flags[i] = false; }
    }

    function newGame() {
        for (var i = 0; i < GD.FLAG_COUNT; i++) { flags[i] = false; }
        inv = [];
        for (var i = 0; i < GD.START_ITEMS.size(); i++) { inv.add(GD.START_ITEMS[i]); }
        clips = GD.START_CLIPS;
        held = -1;
        ended = false;
        enterScene(GD.START_SCENE, 0, true);
    }

    function hasItem(item) { return inv.indexOf(item) >= 0; }

    function cond(addr) {
        if (addr < 0) { return true; }
        var P = GD.C;
        var n = P[addr];
        for (var i = 0; i < n; i++) {
            var op = P[addr + 1 + i * 2];
            var a = P[addr + 2 + i * 2];
            var ok;
            if (op == 1) { ok = flags[a]; }
            else if (op == 2) { ok = !flags[a]; }
            else if (op == 3) { ok = hasItem(a); }
            else { ok = !hasItem(a); }
            if (!ok) { return false; }
        }
        return true;
    }

    function busy() { return pc >= 0 || wait != WAIT_NONE; }

    function run(addr) {
        if (addr < 0) { return; }
        pc = addr;
        wait = WAIT_NONE;
        step();
    }

    // Runs ops until one has to wait for the player, the clock or a walk.
    function step() {
        var P = GD.P;
        var guard = 0;
        while (pc >= 0 && wait == WAIT_NONE && guard < 400) {
            guard++;
            var op = P[pc];
            if (op == OP_RET) {
                pc = -1;
            } else if (op == OP_SAY) {
                sayWho = P[pc + 1];
                sayText = GD.S[P[pc + 2]];
                pc += 3;
                wait = WAIT_SAY;
                view.onSay();
            } else if (op == OP_SET) {
                flags[P[pc + 1]] = true;
                if (DIAGNOSTICS) { System.println("#F " + P[pc + 1] + "!"); }
                pc += 2;
            } else if (op == OP_CLR) {
                flags[P[pc + 1]] = false; pc += 2;
            } else if (op == OP_GIVE) {
                var it = P[pc + 1];
                if (!hasItem(it)) { inv.add(it); }
                if (DIAGNOSTICS) { System.println("#I " + it + "!"); }
                pc += 2;
                view.onGive(it);
            } else if (op == OP_TAKE) {
                var it2 = P[pc + 1];
                inv.remove(it2);
                if (held == it2) { held = -1; }
                pc += 2;
            } else if (op == OP_GO) {
                pendingScene = P[pc + 1];
                pendingEntry = P[pc + 2];
                pc += 3;
                wait = WAIT_FADE;
                view.startFade();
            } else if (op == OP_IFNOT) {
                if (cond(P[pc + 1])) { pc += 3; } else { pc = P[pc + 2]; }
            } else if (op == OP_JMP) {
                pc = P[pc + 1];
            } else if (op == OP_CHOICES) {
                var n = P[pc + 1];
                choices = [];
                for (var i = 0; i < n; i++) {
                    var b = pc + 2 + i * 3;
                    if (cond(P[b])) { choices.add([P[b + 1], P[b + 2]]); }
                }
                pc += 2 + n * 3;
                if (choices.size() == 0) { pc = -1; }
                else { wait = WAIT_CHOICE; view.onChoices(); }
            } else if (op == OP_MORSE) {
                morseIdx = P[pc + 1];
                pc += 2;
                wait = WAIT_MORSE;
                view.startMorse(morseIdx);
            } else if (op == OP_LISTEN) {
                listenIdx = P[pc + 1];
                pc += 2;
                wait = WAIT_LISTEN;
                view.startListen(listenIdx);
            } else if (op == OP_SFX) {
                view.sfx(P[pc + 1]); pc += 2;
            } else if (op == OP_CLIP) {
                var c = P[pc + 1];
                if ((clips & (1 << c)) == 0) { clips |= (1 << c); view.onClip(c); }
                pc += 2;
            } else if (op == OP_WAIT) {
                waitUntil = System.getTimer() + P[pc + 1];
                pc += 2;
                wait = WAIT_TIME;
            } else if (op == OP_WALK) {
                var x = P[pc + 1];
                var y = P[pc + 2];
                pc += 3;
                if (view.walkTo(x, y)) { wait = WAIT_WALK; }
            } else if (op == OP_FACE) {
                face = P[pc + 1]; pc += 2;
            } else if (op == OP_CARD) {
                cardText = GD.S[P[pc + 1]];
                pc += 2;
                wait = WAIT_CARD;
                view.onCard();
            } else if (op == OP_SHAKE) {
                view.shake(P[pc + 1]); pc += 2;
            } else if (op == OP_END) {
                pc = -1;
                ended = true;
                view.onEnd();
            } else if (op == OP_HOLD) {
                held = P[pc + 1]; pc += 2;
            } else if (op == OP_SCRAP) {
                pc += 1;
                view.openScrap();
            } else {
                pc = -1;
            }
        }
        if (pc < 0 && wait == WAIT_NONE) { view.onScriptDone(); }
    }

    function resume() {
        wait = WAIT_NONE;
        step();
    }

    function choose(i) {
        if (wait != WAIT_CHOICE || i < 0 || i >= choices.size()) { return; }
        pc = choices[i][1];
        resume();
    }

    function tick(now) {
        if (wait == WAIT_TIME && now >= waitUntil) { resume(); }
    }

    function enterScene(s, entry, silent) {
        scene = s;
        if (DIAGNOSTICS) { System.println("#S " + s + "!"); }
        var e = GD.SC_ENTRY[s];
        var b = entry * 3;
        if (b + 2 < e.size()) {
            nx = e[b]; ny = e[b + 1]; face = e[b + 2];
        }
    }

    // The scene's enter script, run after the fade.
    function arrived() {
        var a = GD.SC_ENTER[scene];
        if (a >= 0) { run(a); }
    }

    function finishFade() {
        if (pendingScene >= 0) {
            enterScene(pendingScene, pendingEntry, false);
            pendingScene = -1;
        }
    }

    // ---- save ----

    function flagWords() {
        var n = (GD.FLAG_COUNT + 29) / 30;
        var w = new [n];
        for (var i = 0; i < n; i++) { w[i] = 0; }
        for (var f = 0; f < GD.FLAG_COUNT; f++) {
            if (flags[f]) { w[f / 30] |= (1 << (f % 30)); }
        }
        return w;
    }

    function save(key) {
        try {
            var rev = Application.Storage.getValue("rev");
            rev = rev == null ? 1 : rev + 1;
            Application.Storage.setValue("rev", rev);
            Application.Storage.setValue(key, [SAVE_VERSION, scene, nx.toNumber(), ny.toNumber(), face, inv, clips, flagWords(), rev]);
        } catch (e) {
        }
    }

    function hasSave(key) {
        var d = Application.Storage.getValue(key);
        return d != null && d instanceof Array && d.size() >= 8 && d[0] == SAVE_VERSION;
    }

    function load(key) {
        var d = Application.Storage.getValue(key);
        if (d == null || !(d instanceof Array) || d.size() < 8 || d[0] != SAVE_VERSION) { return false; }
        scene = d[1]; nx = d[2]; ny = d[3]; face = d[4];
        inv = [];
        var di = d[5];
        for (var i = 0; i < di.size(); i++) { inv.add(di[i]); }
        clips = d[6];
        var w = d[7];
        for (var f = 0; f < GD.FLAG_COUNT; f++) {
            var wi = f / 30;
            flags[f] = wi < w.size() && (w[wi] & (1 << (f % 30))) != 0;
        }
        held = -1;
        pc = -1;
        wait = WAIT_NONE;
        ended = flags[GD.FLAG_END];
        return true;
    }
}

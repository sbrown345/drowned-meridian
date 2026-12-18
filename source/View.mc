import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

enum {
    M_TITLE,
    M_PLAY,
    M_MENU,
    M_INV,
    M_SCRAP,
    M_MORSE,
    M_LISTEN
}

enum {
    K_USE,
    K_TALK,
    K_TAKE,
    K_EXIT
}

const TICK_MS = 66;
const WALK_PX_PER_S = 150;
const FADE_MS = 420;
const HINT_MS = 2200;
const BTN_R = 42;
const MENU_BTN_Y = 30;
const MENU_ROW = 46;
const HS_STRIDE = 13;
const SAY_LINES = 4;
const GOLD = 0xC9A35A;

class DmView extends WatchUi.View {
    var g;
    var snd;
    var mode = M_TITLE;
    var W = 466;
    var H = 466;
    var CX = 233;
    var CY = 233;

    var bg = null;
    var bgScene = -1;
    var bgAlt = -1;
    var imgs = {};
    var nellR = null;
    var nellL = null;

    var walking = false;
    var tx = 0;
    var ty = 0;
    var walkT = 0;
    var reachUntil = 0;
    var pendingAddr = -1;

    var sel = -1;
    var selItem = -1;
    var invItems = [];
    var menuSel = 0;
    var menuItems = [];
    var menuFrom = M_PLAY;
    var listenAud = -1;
    var titleItems = [];
    var scrapPage = 0;
    var toast = "";
    var toastUntil = 0;
    var hintUntil = 0;
    var shakeUntil = 0;

    var fadeT0 = 0;
    var fading = 0;

    var sayLines = [];
    var sayPage = 0;
    var choiceRects = [];

    var morse = "";
    var morseLetter = 0;
    var morseSym = 0;
    var morseFlash = 0;
    var morseBad = 0;
    var listenT0 = 0;
    var listenSeq = [];
    var listenShown = "";

    var fText;
    var fBold;
    var fSerif;
    var fSerifBig;
    var fTitle;
    var fItalic;
    var fMenu;

    var now = 0;
    var last = 0;
    var timer = null;
    var frame = 0;

    function initialize() {
        View.initialize();
        snd = new Snd();
        g = new Game(self);
    }

    function onLayout(dc) {
        W = dc.getWidth();
        H = dc.getHeight();
        CX = W / 2;
        CY = H / 2;
        fText = vfont(["RobotoCondensedRegular", "RobotoRegular"], 27, Graphics.FONT_XTINY);
        fBold = vfont(["RobotoCondensedBold", "RobotoMedium"], 25, Graphics.FONT_XTINY);
        fMenu = vfont(["RobotoCondensedRegular", "RobotoRegular"], 31, Graphics.FONT_TINY);
        fItalic = vfont(["RobotoItalic", "RobotoCondensedRegular"], 24, Graphics.FONT_XTINY);
        fSerif = vfont(["PridiRegular", "RobotoCondensedRegular"], 21, Graphics.FONT_XTINY);
        fSerifBig = vfont(["PridiRegular", "RobotoCondensedRegular"], 34, Graphics.FONT_SMALL);
        fTitle = vfont(["PridiRegular", "RobotoCondensedBold"], 50, Graphics.FONT_MEDIUM);
        buildTitle();
    }

    function vfont(faces, size, fallback) {
        if (Graphics has :getVectorFont) {
            var f = Graphics.getVectorFont({:face => faces, :size => size});
            if (f != null) { return f; }
        }
        return fallback;
    }

    function onShow() {
        if (timer == null) {
            timer = new Timer.Timer();
            timer.start(method(:onTick), TICK_MS, true);
        }
        last = System.getTimer();
    }

    function onHide() {
        if (timer != null) { timer.stop(); timer = null; }
        if (mode != M_TITLE && !g.busy()) { g.save("auto"); }
        snd.stopAll();
    }

    // ---- clock ----

    function onTick() as Void {
        now = System.getTimer();
        var dt = now - last;
        if (dt > 200) { dt = 200; }
        last = now;
        frame++;
        if (walking && mode == M_PLAY) { stepWalk(dt); }
        if (fading != 0) { stepFade(); }
        if (mode == M_LISTEN) { stepListen(); }
        if (DIAGNOSTICS) {
            debugTick();
            idle = (mode == M_PLAY && fading == 0 && !walking && !g.busy()) ? 1 : 0;
        }
        if (mode == M_PLAY) { g.tick(now); }
        if (dirty || moving()) {
            dirty = false;
            WatchUi.requestUpdate();
        } else if (ambient() && frame % 2 == 0) {
            WatchUi.requestUpdate();
        }
    }

    var dirty = true;

    function moving() {
        return walking || fading != 0 || mode == M_MORSE || mode == M_LISTEN || now < shakeUntil || now < toastUntil + 100 || now < hintUntil + 100 || now < morseFlash + 100;
    }

    // Scene effects and the title animate on their own; cards, menus, the satchel and the scrapbook only change on input.
    function ambient() {
        if (mode == M_TITLE) { return true; }
        if (mode != M_PLAY || g.ended) { return false; }
        return g.wait != WAIT_CARD && g.wait != WAIT_CHOICE;
    }

    var autotest = false;
    // Read by tools/walkthrough.ts through mj's `until view.idle == 1`.
    var idle = 0;

    // Debug builds only: lets tools/walkthrough.ts drive the game through mj without reading every line.
    var dbgChoose = null;

    function debugTick() {
        var d = Application.Storage.getValue("dbg");
        if (d instanceof Dictionary) {
            Application.Storage.deleteValue("dbg");
            if (d["scene"] != null) {
                g.enterScene(d["scene"], 0, true);
                dropSceneImages();
            }
            var pos = d["pos"];
            if (pos != null) {
                g.nx = pos[0];
                g.ny = pos[1];
                if (pos.size() > 2) { g.face = pos[2]; }
                walking = false;
            }
            if (d["hold"] != null) { g.held = d["hold"]; }
            var fl = d["flags"];
            if (fl != null) {
                for (var i = 0; i < fl.size(); i++) { g.flags[fl[i]] = true; }
            }
            var c = d["combine"];
            if (c != null) {
                var a = itemRule(GD.IT_COMB[c], g.held);
                if (a < 0 && g.held >= 0) { a = itemRule(GD.IT_COMB[g.held], c); }
                g.held = -1;
                g.run(a >= 0 ? a : GD.FAIL_COMBINE);
            }
            if (d["choose"] != null) { dbgChoose = d["choose"]; }
        }
        if (dbgChoose != null && g.wait == WAIT_CHOICE) {
            for (var i = 0; i < g.choices.size(); i++) {
                if (g.choices[i][0] == dbgChoose) { g.choose(i); break; }
            }
            dbgChoose = null;
        }
        if (!autotest) { return; }
        if (g.wait == WAIT_SAY || g.wait == WAIT_CARD) { g.resume(); }
        else if (mode == M_MORSE) { mode = M_PLAY; g.resume(); }
        else if (mode == M_LISTEN) { listenDone(); }
    }

    // ---- images ----

    function img(i) {
        var b = imgs.get(i);
        if (b == null) {
            b = WatchUi.loadResource(GD.IMG[i]);
            imgs.put(i, b);
        }
        return b;
    }

    function dropSceneImages() {
        imgs = {};
        bg = null;
        bgScene = -1;
    }

    function ensureBg() {
        var alts = GD.SC_BGALT[g.scene];
        var alt = -1;
        for (var i = 0; i < alts.size(); i += 2) {
            if (g.cond(alts[i])) { alt = i; break; }
        }
        if (bgScene == g.scene && bgAlt == alt && bg != null) { return; }
        dropSceneImages();
        bg = WatchUi.loadResource(alt >= 0 ? alts[alt + 1] : GD.SC_BG[g.scene]);
        bgScene = g.scene;
        bgAlt = alt;
    }

    var nellSuit = -1;

    function nellFrame(f, left) {
        var suit = GD.SC_NELL[g.scene][4];
        if (nellR == null || suit != nellSuit) {
            nellSuit = suit;
            nellR = new [GD.NELL_R.size()];
            nellL = new [GD.NELL_L.size()];
        }
        var arr = left ? nellL : nellR;
        if (arr[f] == null) {
            var src = suit == 1 ? (left ? GD.DIVE_L : GD.DIVE_R) : (left ? GD.NELL_L : GD.NELL_R);
            arr[f] = WatchUi.loadResource(src[f]);
        }
        return arr[f];
    }

    // ---- title ----

    function buildTitle() {
        titleItems = [];
        if (g.hasSave("auto") || g.hasSave("manual")) { titleItems.add(0); }
        titleItems.add(1);
        titleItems.add(2);
        menuSel = 0;
    }

    function titleLabel(k) {
        if (k == 0) { return "Continue"; }
        if (k == 1) { return "New Game"; }
        return snd.on ? "Sound: On" : "Sound: Off";
    }

    function titleAct(k) {
        if (k == 0) {
            var a = g.hasSave("auto") ? Application.Storage.getValue("auto") : null;
            var m = g.hasSave("manual") ? Application.Storage.getValue("manual") : null;
            var key = "auto";
            if (a == null || (m != null && m[8] >= a[8])) { key = "manual"; }
            if (g.load(key)) { startPlay(false); }
        } else if (k == 1) {
            if (DIAGNOSTICS) { autotest = Application.Storage.getValue("autotest") == true; }
            mode = M_PLAY;
            g.newGame();
            fading = -1;
            fadeT0 = now;
        } else {
            snd.setOn(!snd.on);
            if (snd.on) { snd.sfx(GD.SFX_CLICK); }
        }
    }

    function startPlay(runEnter) {
        mode = M_PLAY;
        walking = false;
        pendingAddr = -1;
        sel = -1;
        dropSceneImages();
        fading = -1;
        fadeT0 = now;
        toastMsg("Welcome back.");
    }

    // ---- callbacks from Game ----

    function onSay() {
        dirty = true;
        sayLines = [];
        sayPage = 0;
        if (g.sayWho == GD.SPK_MARCONI) { snd.sfx(GD.SFX_PARROT); }
    }

    function onChoices() {
        dirty = true;
        menuSel = 0;
    }

    function onGive(it) {
        snd.sfx(GD.SFX_PICKUP);
        toastMsg("Got: " + GD.S[GD.IT_NAME[it]]);
    }

    function onClip(c) {
        snd.sfx(GD.SFX_PAPER);
        toastMsg("Scrapbook: new clipping");
    }

    function onCard() {
        dirty = true;
        snd.sfx(GD.SFX_SUCCESS);
    }

    function onEnd() {
        g.save("auto");
    }

    function onScriptDone() {
        dirty = true;
        if (mode == M_PLAY && !g.ended) { g.save("auto"); }
    }

    function startFade() {
        fading = 1;
        fadeT0 = now;
        sel = -1;
        walking = false;
    }

    function stepFade() {
        var t = now - fadeT0;
        if (fading == 1 && t >= FADE_MS) {
            g.finishFade();
            dropSceneImages();
            fading = -1;
            fadeT0 = now;
        } else if (fading == -1 && t >= FADE_MS) {
            fading = 0;
            if (g.wait == WAIT_FADE) {
                g.wait = WAIT_NONE;
                g.arrived();
                if (g.pc < 0) { g.step(); } else { g.step(); }
            } else if (mode == M_PLAY && !g.busy()) {
                g.arrived();
            }
        }
    }

    function sfx(id) { snd.sfx(id); }
    function shake(ms) { shakeUntil = now + ms; }

    function toastMsg(s) {
        toast = s;
        toastUntil = System.getTimer() + 1800;
    }

    // ---- walking ----

    var finalX = 0;
    var finalY = 0;
    var viaCorner = false;

    // Straight there if the line stays on the floor; otherwise through the floor corner that keeps both legs on it.
    function walkTo(x, y) {
        var p = clampWalk(x, y);
        finalX = p[0];
        finalY = p[1];
        var d = (finalX - g.nx).abs() + (finalY - g.ny).abs();
        if (d < 4) { walking = false; return false; }
        viaCorner = false;
        tx = finalX;
        ty = finalY;
        if (!lineOnFloor(g.nx, g.ny, finalX, finalY)) {
            var c = corner(g.nx, g.ny, finalX, finalY);
            if (c != null) {
                tx = c[0];
                ty = c[1];
                viaCorner = true;
            }
        }
        walking = true;
        g.face = tx < g.nx ? 0 : 1;
        return true;
    }

    function lineOnFloor(x0, y0, x1, y1) {
        var poly = GD.SC_WALK[g.scene];
        if (poly.size() < 6) { return true; }
        for (var k = 1; k < 12; k++) {
            var t = k / 12.0;
            if (!inPoly(poly, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) { return false; }
        }
        return true;
    }

    function corner(x0, y0, x1, y1) {
        var poly = GD.SC_WALK[g.scene];
        var n = poly.size() / 2;
        var cx = 0.0;
        var cy = 0.0;
        for (var i = 0; i < n; i++) { cx += poly[i * 2]; cy += poly[i * 2 + 1]; }
        cx /= n;
        cy /= n;
        var best = null;
        var bestLen = 1.0e9;
        for (var i = 0; i < n; i++) {
            var vx = poly[i * 2] + (cx - poly[i * 2]) * 0.12;
            var vy = poly[i * 2 + 1] + (cy - poly[i * 2 + 1]) * 0.12;
            if (!lineOnFloor(x0, y0, vx, vy) || !lineOnFloor(vx, vy, x1, y1)) { continue; }
            var len = Math.sqrt((vx - x0) * (vx - x0) + (vy - y0) * (vy - y0)) + Math.sqrt((x1 - vx) * (x1 - vx) + (y1 - vy) * (y1 - vy));
            if (len < bestLen) { bestLen = len; best = [vx, vy]; }
        }
        return best;
    }

    function stepWalk(dt) {
        var dx = tx - g.nx;
        var dy = ty - g.ny;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var s = scaleAt(g.ny);
        var stepPx = WALK_PX_PER_S * dt / 1000.0 * (0.45 + 0.55 * s);
        walkT += dt;
        if (dist <= stepPx) {
            g.nx = tx;
            g.ny = ty;
            if (viaCorner) {
                viaCorner = false;
                tx = finalX;
                ty = finalY;
                g.face = tx < g.nx ? 0 : 1;
                return;
            }
            walking = false;
            arrive();
        } else {
            g.nx = g.nx + dx * stepPx / dist;
            g.ny = g.ny + dy * stepPx / dist;
        }
    }

    function arrive() {
        if (g.wait == WAIT_WALK) {
            g.resume();
        } else if (pendingAddr >= 0) {
            var a = pendingAddr;
            pendingAddr = -1;
            reachUntil = now + 450;
            g.run(a);
        }
    }

    function scaleAt(y) {
        var n = GD.SC_NELL[g.scene];
        if (n[1] <= 0) { return 1.0; }
        var t = (y - n[0]).toFloat() / (n[2] - n[0]);
        if (t < 0) { t = 0.0; }
        if (t > 1) { t = 1.0; }
        return (n[1] + (n[3] - n[1]) * t) / GD.NELL_H.toFloat();
    }

    function inPoly(poly, x, y) {
        var n = poly.size() / 2;
        var c = false;
        var j = n - 1;
        for (var i = 0; i < n; i++) {
            var xi = poly[i * 2];
            var yi = poly[i * 2 + 1];
            var xj = poly[j * 2];
            var yj = poly[j * 2 + 1];
            if (((yi > y) != (yj > y)) && (x < (xj - xi) * (y - yi).toFloat() / (yj - yi) + xi)) { c = !c; }
            j = i;
        }
        return c;
    }

    function clampWalk(x, y) {
        var poly = GD.SC_WALK[g.scene];
        if (poly.size() < 6 || inPoly(poly, x, y)) { return [x, y]; }
        var n = poly.size() / 2;
        var bx = x;
        var by = y;
        var best = 1.0e9;
        for (var i = 0; i < n; i++) {
            var j = (i + 1) % n;
            var ax = poly[i * 2].toFloat();
            var ay = poly[i * 2 + 1].toFloat();
            var ex = poly[j * 2] - ax;
            var ey = poly[j * 2 + 1] - ay;
            var len = ex * ex + ey * ey;
            var t = len > 0 ? ((x - ax) * ex + (y - ay) * ey) / len : 0.0;
            if (t < 0) { t = 0.0; }
            if (t > 1) { t = 1.0; }
            var px = ax + ex * t;
            var py = ay + ey * t;
            var d = (px - x) * (px - x) + (py - y) * (py - y);
            if (d < best) { best = d; bx = px; by = py; }
        }
        var cx = 0.0;
        var cy = 0.0;
        for (var i = 0; i < n; i++) { cx += poly[i * 2]; cy += poly[i * 2 + 1]; }
        cx /= n;
        cy /= n;
        return [bx + (cx - bx) * 0.02, by + (cy - by) * 0.02];
    }

    // ---- hotspots ----

    function hsCount() { return GD.SC_HS[g.scene].size() / HS_STRIDE; }

    function hs(i, k) { return GD.SC_HS[g.scene][i * HS_STRIDE + k]; }

    function hsVisible(i) { return g.cond(hs(i, 8)); }

    function hotspotAt(x, y) {
        var n = hsCount();
        for (var i = n - 1; i >= 0; i--) {
            if (!hsVisible(i)) { continue; }
            var hx = hs(i, 0);
            var hy = hs(i, 1);
            if (x >= hx && x < hx + hs(i, 2) && y >= hy && y < hy + hs(i, 3)) { return i; }
        }
        return -1;
    }

    function verb(i, look) {
        sel = -1;
        var addr;
        if (look) {
            addr = hs(i, 9);
        } else if (g.held >= 0) {
            addr = itemRule(hs(i, 11), g.held);
            if (addr < 0) { addr = GD.FAIL_USE_ITEM; }
            g.held = -1;
        } else {
            addr = hs(i, 10);
            if (addr < 0) { addr = GD.FAIL_USE; }
        }
        var wx = hs(i, 5);
        var wy = hs(i, 6);
        if (look || wx < 0) {
            if (hs(i, 7) >= 0 && wx >= 0) { g.face = hs(i, 7); }
            else { g.face = (hs(i, 0) + hs(i, 2) / 2) < g.nx ? 0 : 1; }
            g.run(addr);
            return;
        }
        pendingAddr = addr;
        if (walkTo(wx, wy)) {
            return;
        }
        if (hs(i, 7) >= 0) { g.face = hs(i, 7); }
        pendingAddr = -1;
        reachUntil = now + 450;
        g.run(addr);
    }

    function itemRule(list, item) {
        if (list < 0) { return -1; }
        var P = GD.L;
        var n = P[list];
        for (var k = 0; k < n; k++) {
            if (P[list + 1 + k * 2] == item) { return P[list + 2 + k * 2]; }
        }
        return -1;
    }

    // ---- input ----

    function tap(x, y) {
        dirty = true;
        if (fading != 0) { return; }
        if (mode == M_TITLE) { tapTitle(x, y); return; }
        if (mode == M_MENU) { tapMenu(x, y); return; }
        if (mode == M_INV) { tapInv(x, y); return; }
        if (mode == M_SCRAP) {
            if (dist(x, y, CX, H - 40) < 34) { mode = M_PLAY; return; }
            scrapTurn(x < CX ? -1 : 1);
            return;
        }
        if (mode == M_MORSE) {
            if (dist(x, y, CX - 90, H - 132) < 58) { morseKey(false); }
            else if (dist(x, y, CX + 90, H - 132) < 58) { morseKey(true); }
            return;
        }
        if (mode == M_LISTEN) { listenSkip(); return; }
        if (g.ended) {
            if (y >= 310 && y < 344) { mode = M_SCRAP; scrapPage = clipList().size() - 1; return; }
            mode = M_TITLE;
            buildTitle();
            return;
        }
        if (g.wait == WAIT_SAY) { advanceSay(); return; }
        if (g.wait == WAIT_CARD) { g.resume(); return; }
        if (g.wait == WAIT_CHOICE) { tapChoice(x, y); return; }
        if (g.busy()) { return; }
        if (sel < 0 && dist(x, y, CX, MENU_BTN_Y) < 28) { openMenu(); return; }
        if (sel >= 0) {
            var b = popupButton(x, y);
            if (b >= 0) { verb(sel, b == 0); return; }
            sel = -1;
        }
        if (dist(x, y, CX, H - 40) < 40) { openInv(); return; }
        var h = hotspotAt(x, y);
        if (h >= 0) {
            pendingAddr = -1;
            walking = false;
            if (hs(h, 12) == K_EXIT && g.held < 0) { verb(h, false); return; }
            sel = h;
            snd.sfx(GD.SFX_CLICK);
            return;
        }
        pendingAddr = -1;
        walkTo(x, y);
    }

    function dist(x, y, a, b) {
        var dx = x - a;
        var dy = y - b;
        return Math.sqrt(dx * dx + dy * dy);
    }

    function popupButton(x, y) {
        if (dist(x, y, CX - 78, H - 118) <= BTN_R + 6) { return 0; }
        if (dist(x, y, CX + 78, H - 118) <= BTN_R + 6) { return 1; }
        return -1;
    }

    function key(k) {
        dirty = true;
        if (fading != 0) { return true; }
        if (k == :menu) {
            if (mode == M_MENU) { mode = menuFrom; }
            else if (mode == M_PLAY || mode == M_INV || mode == M_SCRAP) { openMenu(); }
            return true;
        }
        if (mode == M_TITLE) {
            if (k == :up) { menuSel = (menuSel + titleItems.size() - 1) % titleItems.size(); }
            else if (k == :down) { menuSel = (menuSel + 1) % titleItems.size(); }
            else if (k == :start) { titleAct(titleItems[menuSel]); }
            else if (k == :back) { return false; }
            return true;
        }
        if (mode == M_MENU) {
            if (k == :up) { menuSel = (menuSel + menuItems.size() - 1) % menuItems.size(); }
            else if (k == :down) { menuSel = (menuSel + 1) % menuItems.size(); }
            else if (k == :start) { menuAct(menuItems[menuSel]); }
            else if (k == :back) { mode = menuFrom; }
            return true;
        }
        if (mode == M_INV) {
            if (k == :back || k == :start) { mode = M_PLAY; selItem = -1; }
            return true;
        }
        if (mode == M_SCRAP) {
            if (k == :back || k == :start) { mode = M_PLAY; }
            else if (k == :up) { scrapTurn(-1); }
            else if (k == :down) { scrapTurn(1); }
            return true;
        }
        if (mode == M_MORSE) {
            if (k == :up) { morseKey(false); }
            else if (k == :down || k == :start) { morseKey(true); }
            else if (k == :back) { morseAbort(); }
            return true;
        }
        if (mode == M_LISTEN) { listenSkip(); return true; }
        if (g.ended) {
            if (k == :down) { mode = M_SCRAP; scrapPage = clipList().size() - 1; return true; }
            mode = M_TITLE;
            buildTitle();
           
            return true;
        }
        if (g.wait == WAIT_SAY) {
            if (k == :back || k == :start) { advanceSay(); }
            return true;
        }
        if (g.wait == WAIT_CARD) { g.resume(); return true; }
        if (g.wait == WAIT_CHOICE) {
            if (k == :up) { menuSel = (menuSel + g.choices.size() - 1) % g.choices.size(); }
            else if (k == :down) { menuSel = (menuSel + 1) % g.choices.size(); }
            else if (k == :start) { g.choose(menuSel); menuSel = 0; }
            else if (k == :back) { g.choose(g.choices.size() - 1); menuSel = 0; }
            return true;
        }
        if (g.busy()) { return true; }
        if (k == :back) {
            if (sel >= 0) { sel = -1; return true; }
            if (g.held >= 0) { g.held = -1; return true; }
            openMenu();
            return true;
        }
        if (k == :start) { openInv(); return true; }
        if (k == :up) { hintUntil = now + HINT_MS; return true; }
        if (k == :down) { mode = M_SCRAP; scrapPage = firstClipPage(); return true; }
        return true;
    }

    // ---- speech ----

    function advanceSay() {
        if (sayPage + 1 < pages()) { sayPage++; return; }
        g.resume();
    }

    function pages() {
        var n = sayLines.size();
        return n == 0 ? 1 : (n + SAY_LINES - 1) / SAY_LINES;
    }

    // Spreads lines evenly over the pages, so a punchline doesn't land alone on the last one.
    function perPage() {
        var p = pages();
        return (sayLines.size() + p - 1) / p;
    }

    function wrap(dc, text, font, width) {
        var out = [];
        var words = [];
        var s = text;
        var start = 0;
        var chars = s.toCharArray();
        for (var i = 0; i <= chars.size(); i++) {
            if (i == chars.size() || chars[i] == ' ' || chars[i] == '\n') {
                if (i > start) { words.add(s.substring(start, i)); }
                if (i < chars.size() && chars[i] == '\n') { words.add("\n"); }
                start = i + 1;
            }
        }
        var line = "";
        for (var i = 0; i < words.size(); i++) {
            var w = words[i];
            if (w.equals("\n")) { out.add(line); line = ""; continue; }
            var tryLine = line.length() == 0 ? w : line + " " + w;
            if (dc.getTextWidthInPixels(tryLine, font) > width && line.length() > 0) {
                out.add(line);
                line = w;
            } else {
                line = tryLine;
            }
        }
        if (line.length() > 0) { out.add(line); }
        return out;
    }

    // Word-wraps to the width of the round screen at each line's height.
    function wrapRound(dc, text, font, y0, lineH, margin) {
        var words = wrap(dc, text, font, 10000);
        var all = words.size() > 0 ? words[0] : "";
        var tokens = [];
        var start = 0;
        for (var i = 0; i <= all.length(); i++) {
            if (i == all.length() || all.substring(i, i + 1).equals(" ")) {
                if (i > start) { tokens.add(all.substring(start, i)); }
                start = i + 1;
            }
        }
        var out = [];
        var line = "";
        var y = y0;
        for (var i = 0; i < tokens.size(); i++) {
            var mid = y + lineH / 2 - CY;
            var half = Math.sqrt(CX * CX - mid * mid) - margin;
            if (half < 60) { half = 60; }
            var t = line.length() == 0 ? tokens[i] : line + " " + tokens[i];
            if (dc.getTextWidthInPixels(t, font) > half * 2 && line.length() > 0) {
                out.add(line);
                line = tokens[i];
                y += lineH;
            } else {
                line = t;
            }
        }
        if (line.length() > 0) { out.add(line); }
        return out;
    }

    function tapChoice(x, y) {
        if (x < 54 || x > W - 54) { return; }
        for (var i = 0; i < choiceRects.size(); i++) {
            var r = choiceRects[i];
            if (y >= r[0] && y < r[1]) { g.choose(i); menuSel = 0; return; }
        }
    }

    // ---- inventory ----

    function openInv() {
        if (g.busy()) { return; }
        walking = false;
        pendingAddr = -1;
        sel = -1;
        selItem = -1;
        mode = M_INV;
        snd.sfx(GD.SFX_CLICK);
    }

    // Two arcs, left and right, so the top stays free for the label and the bottom for the close button.
    function invPos(i, n) {
        var right = (n + 1) / 2;
        var side = i < right ? 0 : 1;
        var k = side == 0 ? i : i - right;
        var m = side == 0 ? right : n - right;
        var span = m <= 1 ? 0.0 : 120.0;
        var deg = m <= 1 ? 0.0 : -60.0 + span * k / (m - 1);
        if (side == 1) { deg = 180.0 - deg; }
        var a = Math.toRadians(deg);
        var r = 158;
        return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
    }

    function invButton(x, y) {
        if (dist(x, y, CX - 52, CY + 22) <= 40) { return 0; }
        if (dist(x, y, CX + 52, CY + 22) <= 40) { return 1; }
        return -1;
    }

    function tapInv(x, y) {
        var n = g.inv.size();
        if (dist(x, y, CX, H - 40) < 32) { mode = M_PLAY; selItem = -1; return; }
        if (selItem >= 0) {
            var b = invButton(x, y);
            if (b == 0) {
                var it = selItem;
                selItem = -1;
                mode = M_PLAY;
                g.run(GD.IT_LOOK[it]);
                return;
            }
            if (b == 1) {
                var it2 = selItem;
                selItem = -1;
                mode = M_PLAY;
                if (g.held == it2) {
                    g.held = -1;
                    toastMsg("Put away");
                } else if (g.held >= 0) {
                    var a = itemRule(GD.IT_COMB[it2], g.held);
                    if (a < 0) { a = itemRule(GD.IT_COMB[g.held], it2); }
                    g.held = -1;
                    g.run(a >= 0 ? a : GD.FAIL_COMBINE);
                } else {
                    g.held = it2;
                    toastMsg("Holding: " + GD.S[GD.IT_NAME[it2]]);
                }
                return;
            }
        }
        for (var i = 0; i < n; i++) {
            var p = invPos(i, n);
            if (dist(x, y, p[0], p[1]) < 40) {
                selItem = g.inv[i];
                snd.sfx(GD.SFX_CLICK);
                return;
            }
        }
        if (dist(x, y, CX, CY) > 212) { mode = M_PLAY; }
        selItem = -1;
    }

    // ---- menu ----

    function openMenu() {
        if (mode != M_MENU) { menuFrom = mode; }
        mode = M_MENU;
        walking = false;
        sel = -1;
        menuItems = [0, 1, 2, 3, 4, 5, 6];
        menuSel = 0;
    }

    // A save holds no script position, so saving mid-conversation would keep half of what the script set.
    function canSave() { return !g.busy() && !walking; }

    function menuLabel(k) {
        if (k == 0) { return "Resume"; }
        if (k == 1) { return canSave() ? "Save game" : "Save (after talk)"; }
        if (k == 2) { return g.hasSave("manual") ? "Load game" : "Load (empty)"; }
        if (k == 3) { return "Scrapbook"; }
        if (k == 4) { return snd.on ? "Sound: On" : "Sound: Off"; }
        if (k == 5) { return "Quit to title"; }
        return "Exit game";
    }

    function menuAct(k) {
        if (k == 0) { mode = menuFrom; }
        else if (k == 1) { if (canSave()) { g.save("manual"); mode = M_PLAY; toastMsg("Game saved"); } }
        else if (k == 2) { if (g.load("manual")) { startPlay(false); toastMsg("Game loaded"); } }
        else if (k == 3) { mode = M_SCRAP; scrapPage = firstClipPage(); }
        else if (k == 4) { snd.setOn(!snd.on); if (snd.on) { snd.sfx(GD.SFX_CLICK); } }
        else if (k == 5) { if (canSave()) { g.save("auto"); } mode = M_TITLE; buildTitle(); }
        else { if (canSave()) { g.save("auto"); } snd.stopAll(); System.exit(); }
    }

    function menuTop() { return CY - menuItems.size() * MENU_ROW / 2; }

    function tapMenu(x, y) {
        var n = menuItems.size();
        var top = menuTop();
        var i = ((y - top) / MENU_ROW).toNumber();
        if (x >= CX - 130 && x <= CX + 130 && y >= top && i >= 0 && i < n) { menuSel = i; menuAct(menuItems[i]); }
        else if (dist(x, y, CX, CY) > 200) { mode = menuFrom; }
    }

    function tapTitle(x, y) {
        var n = titleItems.size();
        var top = 300;
        var i = ((y - top) / 46).toNumber();
        if (y >= top && i >= 0 && i < n) { menuSel = i; titleAct(titleItems[i]); }
    }

    // ---- scrapbook ----

    function clipList() {
        var out = [];
        for (var c = 0; c < GD.CLIP_TITLE.size(); c++) {
            if ((g.clips & (1 << c)) != 0) { out.add(c); }
        }
        return out;
    }

    function firstClipPage() { return 0; }

    function openScrap() {
        mode = M_SCRAP;
        scrapPage = clipList().size() - 1;
    }

    function scrapTurn(d) {
        dirty = true;
        var n = clipList().size();
        if (n == 0) { return; }
        scrapPage = (scrapPage + d + n) % n;
        snd.sfx(GD.SFX_PAPER);
    }

    // ---- morse ----

    function startMorse(i) {
        morse = GD.MORSE[i];
        morseLetter = 0;
        morseSym = 0;
        morseBad = 0;
        mode = M_MORSE;
    }

    function codeOf(ch) {
        var idx = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".find(ch);
        if (idx == null) { return ""; }
        return GD.MORSE_CODE[idx];
    }

    function morseKey(dash) {
        if (morseLetter >= morse.length()) { return; }
        var ch = morse.substring(morseLetter, morseLetter + 1);
        if (ch.equals(" ")) { morseLetter++; return; }
        var code = codeOf(ch);
        var want = code.substring(morseSym, morseSym + 1).equals("-");
        snd.sfx(dash ? GD.SFX_DASH : GD.SFX_DOT);
        morseFlash = now + (dash ? 260 : 110);
        if (want != dash) {
            morseSym = 0;
            morseBad = now + 400;
            return;
        }
        morseSym++;
        if (morseSym >= code.length()) {
            morseSym = 0;
            morseLetter++;
            while (morseLetter < morse.length() && morse.substring(morseLetter, morseLetter + 1).equals(" ")) { morseLetter++; }
            if (morseLetter >= morse.length()) {
                snd.sfx(GD.SFX_SUCCESS);
                mode = M_PLAY;
                g.resume();
            }
        }
    }

    function morseAbort() {
        mode = M_PLAY;
        g.wait = WAIT_NONE;
        g.pc = -1;
        g.run(GD.MORSE_ABORT);
    }

    function startListen(i) {
        morse = GD.MORSE[i];
        listenAud = GD.MORSE_AUD[i];
        listenSeq = [];
        var t = GD.LISTEN_LEAD;
        for (var k = 0; k < morse.length(); k++) {
            var ch = morse.substring(k, k + 1);
            if (ch.equals(" ")) { t += GD.LISTEN_WORD; continue; }
            var code = codeOf(ch);
            for (var s = 0; s < code.length(); s++) {
                var dash = code.substring(s, s + 1).equals("-");
                listenSeq.add([t, dash ? 1 : 0, k]);
                t += dash ? GD.LISTEN_DASH : GD.LISTEN_DOT;
            }
            t += GD.LISTEN_LETTER;
        }
        listenSeq.add([t + 300, -1, morse.length()]);
        listenT0 = now;
        listenShown = "";
        morseLetter = 0;
        mode = M_LISTEN;
    }

    function stepListen() {
        var t = now - listenT0;
        while (listenSeq.size() > 0 && listenSeq[0][0] <= t) {
            var e = listenSeq[0];
            listenSeq = listenSeq.slice(1, null);
            if (e[1] < 0) { listenDone(); return; }
            if (listenAud >= 0) { snd.sfx(listenAud); listenAud = -1; }
            morseFlash = now + (e[1] == 1 ? 240 : 100);
            morseLetter = e[2];
        }
    }

    function listenSkip() { snd.stopAll(); listenDone(); }

    function listenDone() {
        listenSeq = [];
        mode = M_PLAY;
        g.resume();
    }

    // ---- drawing ----

    function onUpdate(dc) {
        if (now == 0) { now = System.getTimer(); }
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();
        if (mode == M_TITLE) { drawTitle(dc); return; }
        drawScene(dc);
        if (mode == M_INV) { drawInv(dc); }
        else if (mode == M_MENU) { drawMenu(dc); }
        else if (mode == M_SCRAP) { drawScrap(dc); }
        else if (mode == M_MORSE) { drawMorse(dc); }
        else if (mode == M_LISTEN) { drawListen(dc); }
        else { drawPlayUi(dc); }
        if (fading != 0) { drawIris(dc); }
        if (now < toastUntil && (mode == M_PLAY || mode == M_TITLE)) { drawLabel(dc, toast, H - 108); }
    }

    function drawScene(dc) {
        ensureBg();
        var ox = 0;
        var oy = 0;
        if (now < shakeUntil) {
            ox = (frame % 3) * 4 - 4;
            oy = ((frame + 1) % 3) * 3 - 3;
        }
        dc.drawBitmap(ox, oy, bg);
        var hasNell = GD.SC_NELL[g.scene][1] > 0;
        drawSprites(dc, 0, ox, oy, hasNell ? -1 : 0);
        Fx.draw(self, dc, GD.SC_FX[g.scene], ox, oy);
        if (hasNell) {
            drawNell(dc, ox, oy);
            drawInFront(dc, ox, oy);
            drawSprites(dc, 0, ox, oy, 1);
        }
        drawSprites(dc, 1, ox, oy, 0);
    }

    // Sprite records: [imgA, imgB, x, y, cond, layer, animMs]; imgB alternates with imgA every animMs.
    // side -1 draws the layer-0 sprites standing behind Nell (feet above hers), 1 those in front, 0 all of them.
    function drawSprites(dc, layer, ox, oy, side) {
        var s = GD.SC_SPR[g.scene];
        for (var i = 0; i + 6 < s.size(); i += 7) {
            if (s[i + 5] != layer || !g.cond(s[i + 4])) { continue; }
            var im = s[i];
            if (s[i + 1] >= 0 && s[i + 6] > 0 && (now / s[i + 6]) % 2 == 1) { im = s[i + 1]; }
            var b = img(im);
            if (side != 0) {
                var front = s[i + 3] + b.getHeight() > g.ny;
                if (front != (side == 1)) { continue; }
            }
            dc.drawBitmap(s[i + 2] + ox, s[i + 3] + oy, b);
        }
    }

    var nellBox = [0, 0, 0, 0];

    // The nearest walk-behind layer that is still nearer than the floor under Nell's feet (tools/depth.ts).
    function drawInFront(dc, ox, oy) {
        var grid = GD.SC_DGRID[g.scene];
        var occ = GD.SC_OCC[g.scene];
        if (grid == null || occ.size() == 0) { return; }
        var gx = g.nx.toNumber() / GD.DCELL;
        var gy = (g.ny.toNumber() - 2) / GD.DCELL;
        if (gx < 0) { gx = 0; }
        if (gy < 0) { gy = 0; }
        if (gx >= GD.DGRID) { gx = GD.DGRID - 1; }
        if (gy >= GD.DGRID) { gy = GD.DGRID - 1; }
        var feet = grid[gy * GD.DGRID + gx];
        for (var i = 0; i + 3 < occ.size(); i += 4) {
            if (occ[i + 3] <= feet) { continue; }
            var b = img(occ[i]);
            var x = occ[i + 1];
            var y = occ[i + 2];
            if (x < nellBox[0] + nellBox[2] && x + b.getWidth() > nellBox[0] && y < nellBox[1] + nellBox[3] && y + b.getHeight() > nellBox[1]) {
                dc.drawBitmap(x + ox, y + oy, b);
            }
            return;
        }
    }

    function drawNell(dc, ox, oy) {
        var f = 0;
        if (walking) {
            f = 1 + (walkT / 110) % 6;
        } else if (now < reachUntil) {
            f = 7;
        }
        var b = nellFrame(f, g.face == 0);
        var s = scaleAt(g.ny);
        var w = (b.getWidth() * s).toNumber();
        var h = (b.getHeight() * s).toNumber();
        var x = g.nx.toNumber() - w / 2 + ox;
        var y = g.ny.toNumber() - h + oy;
        dc.drawScaledBitmap(x, y, w, h, b);
        nellBox = [x - ox, y - oy, w, h];
    }

    function drawPlayUi(dc) {
        if (g.ended) { drawEnd(dc); return; }
        if (now < hintUntil) { drawHints(dc); }
        if (g.wait == WAIT_SAY) { drawSay(dc); return; }
        if (g.wait == WAIT_CHOICE) { drawChoices(dc); return; }
        if (g.wait == WAIT_CARD) { drawCard(dc); return; }
        if (g.busy()) { return; }
        drawExits(dc);
        drawSatchel(dc);
        if (sel >= 0) { drawPopup(dc, GD.S[hs(sel, 4)], hs(sel, 12)); }
        else { drawMenuButton(dc); }
    }

    function panel(dc, x, y, w, h) {
        dc.drawScaledBitmap(x, y, w, h, img(GD.IMG_PANEL));
        dc.setPenWidth(1);
        dc.setColor(0x6E5630, Graphics.COLOR_TRANSPARENT);
        dc.drawRoundedRectangle(x, y, w, h, 6);
    }

    function drawHints(dc) {
        var n = hsCount();
        var pulse = (now / 120) % 4;
        dc.setPenWidth(2);
        for (var i = 0; i < n; i++) {
            if (!hsVisible(i)) { continue; }
            var x = hs(i, 0) + hs(i, 2) / 2;
            var y = hs(i, 1) + hs(i, 3) / 2;
            dc.setColor(0xFFE9A0, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(x, y, 4 + pulse);
            dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(x, y, 2);
            dc.setColor(0xFFD060, Graphics.COLOR_TRANSPARENT);
            dc.drawCircle(x, y, 10 + pulse * 3);
        }
    }

    function drawExits(dc) {
        var n = hsCount();
        for (var i = 0; i < n; i++) {
            if (hs(i, 12) != K_EXIT || !hsVisible(i)) { continue; }
            var x = hs(i, 0) + hs(i, 2) / 2;
            var y = hs(i, 1) + hs(i, 3) / 2;
            dc.setColor(0x14100C, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(x, y, 15);
            dc.setPenWidth(2);
            dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
            dc.drawCircle(x, y, 15);
            dc.drawScaledBitmap(x - 11, y - 11, 22, 22, img(GD.IMG_DOOR));
        }
    }

    function drawSatchel(dc) {
        var x = CX;
        var y = H - 40;
        dc.setColor(0x1A120A, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x, y, 30);
        dc.setPenWidth(2);
        dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(x, y, 30);
        var b = img(g.held >= 0 ? GD.IT_ICON[g.held] : GD.IMG_SATCHEL);
        if (g.held >= 0) {
            dc.drawScaledBitmap(x - 22, y - 22, 44, 44, b);
        } else {
            dc.drawBitmap(x - b.getWidth() / 2, y - b.getHeight() / 2, b);
        }
    }

    function drawMenuButton(dc) {
        dc.setColor(0x1A120A, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(CX, MENU_BTN_Y, 19);
        dc.setPenWidth(2);
        dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(CX, MENU_BTN_Y, 19);
        for (var i = -1; i <= 1; i++) {
            dc.fillRoundedRectangle(CX - 9, MENU_BTN_Y + i * 6 - 1, 18, 3, 1);
        }
    }

    function drawLabel(dc, text, y) {
        var tw = dc.getTextWidthInPixels(text, fBold) + 30;
        var fh = dc.getFontHeight(fBold);
        if (tw > 340) { tw = 340; }
        panel(dc, CX - tw / 2, y, tw, fh + 10);
        dc.setColor(0xFFE2A8, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX, y + 5, fBold, text, Graphics.TEXT_JUSTIFY_CENTER);
    }

    function drawPopup(dc, name, kind) {
        drawLabel(dc, name, 40);
        var by = H - 118;
        drawButton(dc, CX - 78, by, GD.IMG_EYE, -1);
        var ic = GD.IMG_HAND;
        if (kind == K_TALK) { ic = GD.IMG_MOUTH; }
        else if (kind == K_EXIT) { ic = GD.IMG_DOOR; }
        drawButton(dc, CX + 78, by, ic, g.held);
    }

    function drawButton(dc, x, y, icon, item) {
        dc.setColor(0x14100C, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x, y, BTN_R);
        dc.setPenWidth(3);
        dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(x, y, BTN_R);
        if (item >= 0) {
            dc.drawScaledBitmap(x - 24, y - 20, 48, 48, img(GD.IT_ICON[item]));
            dc.drawScaledBitmap(x - 34, y - 34, 26, 26, img(icon));
        } else {
            var b = img(icon);
            dc.drawBitmap(x - b.getWidth() / 2, y - b.getHeight() / 2, b);
        }
    }

    function medallion(dc, x, y, r, im) {
        dc.setColor(0x14100C, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x, y, r + 3);
        var p = img(im);
        dc.drawBitmap(x - p.getWidth() / 2, y - p.getHeight() / 2, p);
        dc.setPenWidth(3);
        dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(x, y, r + 2);
    }

    function drawSay(dc) {
        var who = g.sayWho;
        var f = who >= 0 ? fText : fItalic;
        var boxX = 66;
        var boxW = W - 132;
        var portrait = who >= 0 ? GD.SPK_PORTRAIT[who] : -1;
        if (sayLines.size() == 0) { sayLines = wrap(dc, g.sayText, f, boxW - 26); }
        var fh = dc.getFontHeight(f) - 2;
        var per = perPage();
        var first = sayPage * per;
        var n = sayLines.size() - first;
        if (n > per) { n = per; }
        var named = who >= 0 && portrait < 0;
        var rows = n + (named ? 1 : 0);
        var boxY = 76;
        var boxH = 20 + fh * rows;
        panel(dc, boxX, boxY, boxW, boxH);
        var y = boxY + 9;
        if (named) {
            dc.setColor(GD.SPK_COLOR[who], Graphics.COLOR_TRANSPARENT);
            dc.drawText(CX, y, fBold, GD.S[GD.SPK_NAME[who]], Graphics.TEXT_JUSTIFY_CENTER);
            y += fh;
        }
        dc.setColor(who >= 0 ? GD.SPK_COLOR[who] : 0xD8D0C0, Graphics.COLOR_TRANSPARENT);
        for (var i = 0; i < n; i++) {
            dc.drawText(CX, y + i * fh, f, sayLines[first + i], Graphics.TEXT_JUSTIFY_CENTER);
        }
        if (portrait >= 0) { medallion(dc, CX, 44, 30, portrait); }
        if ((now / 400) % 2 == 0) {
            dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
            var ay = boxY + boxH + 6;
            var tri = sayPage + 1 < pages() ? [[CX - 8, ay], [CX + 8, ay], [CX, ay + 8]] : [[CX - 6, ay], [CX + 6, ay], [CX + 6, ay + 8], [CX - 6, ay + 8]];
            dc.fillPolygon(tri);
        }
    }

    function drawChoices(dc) {
        var f = fText;
        var fh = dc.getFontHeight(f) - 2;
        var n = g.choices.size();
        var rows = [];
        var total = 0;
        for (var i = 0; i < n; i++) {
            var ls = wrap(dc, GD.S[g.choices[i][0]], f, W - 150);
            if (ls.size() > 2) { ls = ls.slice(0, 2); }
            rows.add(ls);
            total += ls.size() * fh + 14;
        }
        var y = CY - total / 2 + 10;
        panel(dc, 54, y - 10, W - 108, total + 20);
        medallion(dc, CX, y - 44, 24, GD.IMG_MOUTH);
        choiceRects = [];
        for (var i = 0; i < n; i++) {
            var h = rows[i].size() * fh + 14;
            choiceRects.add([y, y + h]);
            if (i == menuSel) {
                dc.setColor(0x3A2A14, Graphics.COLOR_TRANSPARENT);
                dc.fillRoundedRectangle(64, y + 2, W - 128, h - 4, 8);
            }
            dc.setColor(i == menuSel ? 0xFFD27A : 0xEDE3CF, Graphics.COLOR_TRANSPARENT);
            for (var k = 0; k < rows[i].size(); k++) {
                dc.drawText(CX, y + 6 + k * fh, f, rows[i][k], Graphics.TEXT_JUSTIFY_CENTER);
            }
            y += h;
        }
    }

    function drawCard(dc) {
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();
        var lines = wrap(dc, g.cardText, fSerifBig, W - 110);
        var fh = dc.getFontHeight(fSerifBig);
        var y = CY - lines.size() * fh / 2;
        dc.setColor(0xE8C47A, Graphics.COLOR_TRANSPARENT);
        for (var i = 0; i < lines.size(); i++) {
            dc.drawText(CX, y + i * fh, fSerifBig, lines[i], Graphics.TEXT_JUSTIFY_CENTER);
        }
        dc.setPenWidth(1);
        dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
        dc.drawLine(CX - 90, y - 22, CX + 90, y - 22);
        dc.drawLine(CX - 90, y + lines.size() * fh + 14, CX + 90, y + lines.size() * fh + 14);
        dc.fillCircle(CX, y - 22, 3);
        dc.fillCircle(CX, y + lines.size() * fh + 14, 3);
    }

    function drawEnd(dc) {
        dc.drawScaledBitmap(0, 0, W, H, img(GD.IMG_DIM));
        dc.setColor(0xF2CF7A, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX, 120, fSerifBig, "THE DROWNED", Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(CX, 156, fTitle, "MERIDIAN", Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(0xDCE6EA, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX, 236, fItalic, "The End", Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(0xA89880, Graphics.COLOR_TRANSPARENT);
        var n = clipList().size();
        dc.drawText(CX, 282, fText, "Clippings found: " + n + " / " + GD.CLIP_TITLE.size(), Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(CX, 316, fItalic, "Read the scrapbook", Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(CX, 352, fItalic, "Tap: back to the title", Graphics.TEXT_JUSTIFY_CENTER);
    }

    function drawIris(dc) {
        var t = (now - fadeT0).toFloat() / FADE_MS;
        if (t > 1) { t = 1.0; }
        var open = fading == 1 ? 1.0 - t : t;
        var r = (open * 340).toNumber();
        if (r <= 2) {
            dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
            dc.clear();
            return;
        }
        var pen = 340 - r + 4;
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(pen);
        dc.drawCircle(CX, CY, r + pen / 2);
    }

    function drawInv(dc) {
        dc.drawScaledBitmap(0, 0, W, H, img(GD.IMG_DIM));
        var n = g.inv.size();
        var heldName = g.held >= 0 ? GD.S[GD.IT_NAME[g.held]] : "";
        if (heldName.length() > 16) { heldName = heldName.substring(0, 15) + "."; }
        drawLabel(dc, g.held >= 0 ? "With: " + heldName : "Satchel", 30);
        for (var i = 0; i < n; i++) {
            var p = invPos(i, n);
            var it = g.inv[i];
            dc.setColor(it == selItem ? 0x4A3418 : 0x1A140E, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(p[0], p[1], 36);
            dc.setPenWidth(2);
            dc.setColor(it == g.held || it == selItem ? 0xFFD27A : 0x8A6A3A, Graphics.COLOR_TRANSPARENT);
            dc.drawCircle(p[0], p[1], 36);
            var b = img(GD.IT_ICON[it]);
            dc.drawBitmap(p[0] - b.getWidth() / 2, p[1] - b.getHeight() / 2, b);
        }
        if (selItem >= 0) {
            var lines = wrap(dc, GD.S[GD.IT_NAME[selItem]], fBold, 170);
            dc.setColor(0xFFE2A8, Graphics.COLOR_TRANSPARENT);
            var fh = dc.getFontHeight(fBold);
            for (var k = 0; k < lines.size(); k++) {
                dc.drawText(CX, CY - 32 - lines.size() * fh + k * fh, fBold, lines[k], Graphics.TEXT_JUSTIFY_CENTER);
            }
            drawButton(dc, CX - 52, CY + 22, GD.IMG_EYE, -1);
            drawButton(dc, CX + 52, CY + 22, GD.IMG_HAND, g.held >= 0 && g.held != selItem ? g.held : -1);
            dc.setColor(0xA89880, Graphics.COLOR_TRANSPARENT);
            var verb = g.held == selItem ? "put away" : (g.held >= 0 ? "combine" : "hold");
            dc.drawText(CX + 52, CY + 66, fItalic, verb, Graphics.TEXT_JUSTIFY_CENTER);
            dc.drawText(CX - 52, CY + 66, fItalic, "look", Graphics.TEXT_JUSTIFY_CENTER);
        } else if (n > 0) {
            dc.setColor(0xA89880, Graphics.COLOR_TRANSPARENT);
            dc.drawText(CX, CY - 4, fItalic, "Tap an item", Graphics.TEXT_JUSTIFY_CENTER);
        }
        if (selItem < 0) {
            dc.setColor(0x1A120A, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(CX, H - 40, 26);
            dc.setPenWidth(3);
            dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
            dc.drawCircle(CX, H - 40, 26);
            dc.drawLine(CX - 9, H - 49, CX + 9, H - 31);
            dc.drawLine(CX + 9, H - 49, CX - 9, H - 31);
        }
    }

    function drawMenu(dc) {
        dc.drawScaledBitmap(0, 0, W, H, img(GD.IMG_DIM));
        var n = menuItems.size();
        var top = menuTop();
        drawLabel(dc, "Paused", top - 42);
        for (var i = 0; i < n; i++) {
            var y = top + i * MENU_ROW;
            if (i == menuSel) {
                panel(dc, CX - 130, y + 2, 260, MENU_ROW - 4);
            }
            var c = i == menuSel ? 0xFFD27A : 0xEDE3CF;
            if (menuItems[i] == 1 && !canSave()) { c = 0x8A8070; }
            dc.setColor(c, Graphics.COLOR_TRANSPARENT);
            dc.drawText(CX, y + 6, fMenu, menuLabel(menuItems[i]), Graphics.TEXT_JUSTIFY_CENTER);
        }
    }

    function drawScrap(dc) {
        dc.setColor(0xE9DDBF, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(CX, CY, CX);
        dc.setPenWidth(8);
        dc.setColor(0x5B3A1E, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(CX, CY, CX - 4);
        var list = clipList();
        var f = fSerif;
        var fh = dc.getFontHeight(f) - 1;
        if (list.size() == 0) {
            dc.setColor(0x3A2A1A, Graphics.COLOR_TRANSPARENT);
            dc.drawText(CX, CY - fh, f, "Grandad's scrapbook.\nNothing pasted in yet.", Graphics.TEXT_JUSTIFY_CENTER);
            return;
        }
        if (scrapPage >= list.size()) { scrapPage = 0; }
        var c = list[scrapPage];
        var y = 48;
        dc.setColor(0x7A1E12, Graphics.COLOR_TRANSPARENT);
        var tl = wrapRound(dc, GD.S[GD.CLIP_TITLE[c]], fBold, y, dc.getFontHeight(fBold) - 2, 34);
        for (var i = 0; i < tl.size(); i++) { dc.drawText(CX, y, fBold, tl[i], Graphics.TEXT_JUSTIFY_CENTER); y += dc.getFontHeight(fBold) - 2; }
        y += 2;
        dc.setPenWidth(1);
        dc.drawLine(CX - 120, y, CX + 120, y);
        y += 5;
        dc.setColor(0x2A2018, Graphics.COLOR_TRANSPARENT);
        var body = wrapRound(dc, GD.S[GD.CLIP_TEXT[c]], f, y, fh, 30);
        for (var i = 0; i < body.size() && y < H - 150; i++) {
            dc.drawText(CX, y, f, body[i], Graphics.TEXT_JUSTIFY_CENTER);
            y += fh;
        }
        var note = GD.S[GD.CLIP_NOTE[c]];
        if (note.length() > 0) {
            y += 4;
            dc.setColor(0x1F4A8A, Graphics.COLOR_TRANSPARENT);
            var nl = wrap(dc, note, fItalic, 280);
            for (var i = 0; i < nl.size() && y < H - 110; i++) { dc.drawText(CX, y, fItalic, nl[i], Graphics.TEXT_JUSTIFY_CENTER); y += dc.getFontHeight(fItalic); }
        }
        dc.setColor(0x6B4A2A, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX - 64, H - 56, fBold, "<", Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(CX + 64, H - 56, fBold, ">", Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(CX, H - 94, fItalic, (scrapPage + 1) + " / " + list.size(), Graphics.TEXT_JUSTIFY_CENTER);
        dc.setPenWidth(3);
        dc.drawCircle(CX, H - 40, 22);
        dc.drawLine(CX - 8, H - 48, CX + 8, H - 32);
        dc.drawLine(CX + 8, H - 48, CX - 8, H - 32);
    }

    function drawMorse(dc) {
        dc.drawScaledBitmap(0, 0, W, H, img(GD.IMG_DIM));
        drawLabel(dc, "Send in Morse", 36);
        var n = morse.length();
        var cw = 28;
        var x0 = CX - n * cw / 2 + cw / 2;
        for (var i = 0; i < n; i++) {
            var ch = morse.substring(i, i + 1);
            dc.setColor(i < morseLetter ? 0x8FD48A : (i == morseLetter ? 0xFFD27A : 0x8A7A66), Graphics.COLOR_TRANSPARENT);
            dc.drawText(x0 + i * cw, 92, fBold, ch, Graphics.TEXT_JUSTIFY_CENTER);
        }
        if (morseLetter < n) {
            var ch2 = morse.substring(morseLetter, morseLetter + 1);
            var code = codeOf(ch2);
            dc.setColor(now < morseBad ? 0xFF5040 : 0xFFE2A8, Graphics.COLOR_TRANSPARENT);
            dc.drawText(CX, 128, fTitle, ch2, Graphics.TEXT_JUSTIFY_CENTER);
            var sy = 214;
            var sx = CX - code.length() * 22 + 22;
            for (var s = 0; s < code.length(); s++) {
                dc.setColor(s < morseSym ? 0x8FD48A : 0xD8C8A8, Graphics.COLOR_TRANSPARENT);
                var x = sx + s * 44;
                if (code.substring(s, s + 1).equals("-")) { dc.fillRoundedRectangle(x - 16, sy - 5, 32, 10, 5); }
                else { dc.fillCircle(x, sy, 7); }
            }
        }
        var lit = now < morseFlash;
        dc.setColor(lit ? 0xFFF1B0 : 0x5A4020, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(CX, 262, lit ? 20 : 14);
        drawKeyButton(dc, CX - 90, H - 132, false);
        drawKeyButton(dc, CX + 90, H - 132, true);
        dc.setColor(0xA89880, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX, H - 66, fItalic, "UP dot · DOWN dash", Graphics.TEXT_JUSTIFY_CENTER);
    }

    function drawKeyButton(dc, x, y, dash) {
        dc.setColor(0x2A1E10, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x, y, 50);
        dc.setPenWidth(3);
        dc.setColor(GOLD, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(x, y, 50);
        dc.setColor(0xFFE2A8, Graphics.COLOR_TRANSPARENT);
        if (dash) { dc.fillRoundedRectangle(x - 22, y - 6, 44, 12, 6); }
        else { dc.fillCircle(x, y, 9); }
    }

    function drawListen(dc) {
        var lit = now < morseFlash;
        var shown = morse.substring(0, morseLetter + 1);
        drawLabel(dc, shown, 48);
        dc.setColor(0xA89880, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX, H - 70, fItalic, "tap to skip", Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(lit ? 0xFFF1B0 : 0x5A4020, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(CX, 112, lit ? 9 : 5);
    }

    function drawTitle(dc) {
        dc.drawBitmap(0, 0, img(GD.IMG_TITLE));
        Fx.draw(self, dc, GD.TITLE_FX, 0, 0);
        var y1 = 96;
        var y2 = 126;
        dc.setColor(0x05080C, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX + 2, y1 + 2, fSerifBig, "THE DROWNED", Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(CX + 3, y2 + 3, fTitle, "MERIDIAN", Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(0xF2CF7A, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX, y1, fSerifBig, "THE DROWNED", Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(CX, y2, fTitle, "MERIDIAN", Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(0xB9D7E0, Graphics.COLOR_TRANSPARENT);
        dc.drawText(CX, 192, fItalic, "a Nell Tregarthen adventure", Graphics.TEXT_JUSTIFY_CENTER);
        var n = titleItems.size();
        for (var i = 0; i < n; i++) {
            var y = 300 + i * 46;
            if (i == menuSel) { panel(dc, CX - 110, y, 220, 42); }
            dc.setColor(i == menuSel ? 0xFFD27A : 0xDCE6EA, Graphics.COLOR_TRANSPARENT);
            dc.drawText(CX, y + 4, fMenu, titleLabel(titleItems[i]), Graphics.TEXT_JUSTIFY_CENTER);
        }
    }
}

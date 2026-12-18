import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;

enum {
    FX_GLOW = 1,
    FX_SHIMMER = 2,
    FX_MOTES = 3,
    FX_TAPE = 4,
    FX_GULL = 5,
    FX_CANDLE = 6,
    FX_PULSE = 7,
    FX_STARS = 8
}

const FX_STRIDE = 6;

// Ambient scene effects, from records of [type, a, b, c, d, e] in GD.SC_FX.
module Fx {
    function hash(n) {
        n = (n * 1103515245 + 12345) & 0x7FFFFFFF;
        return (n >> 8) & 0xFFFF;
    }

    function draw(v, dc, list, ox, oy) {
        var now = v.now;
        for (var i = 0; i + FX_STRIDE - 1 < list.size(); i += FX_STRIDE) {
            var t = list[i];
            var a = list[i + 1] + ox;
            var b = list[i + 2] + oy;
            var c = list[i + 3];
            var d = list[i + 4];
            var e = list[i + 5];
            if (t == FX_GLOW) { glow(v, dc, a, b, c, d, e, now, i); }
            else if (t == FX_SHIMMER) { shimmer(v, dc, a, b, c, d, e, now); }
            else if (t == FX_MOTES) { motes(v, dc, a, b, c, d, e, now); }
            else if (t == FX_TAPE) { tape(dc, a, b, c, d, now); }
            else if (t == FX_GULL) { gull(dc, a, b, c, d, now); }
            else if (t == FX_CANDLE) { candle(v, dc, a, b, c, now, i); }
            else if (t == FX_PULSE) { pulse(dc, a, b, c, d, e, now); }
            else if (t == FX_STARS) { stars(dc, a, b, c, d, e, now); }
        }
    }

    // Glow sets come in three brightnesses (img, img+1, img+2); flicker picks one per frame.
    function glow(v, dc, x, y, imgBase, flicker, unused, now, salt) {
        var k = 1;
        if (flicker > 0) {
            var r = hash(now / 90 + salt * 31) % 100;
            k = r < flicker ? 0 : (r > 100 - flicker / 2 ? 2 : 1);
        }
        var b = v.img(imgBase + k);
        dc.setBlendMode(Graphics.BLEND_MODE_ADDITIVE);
        dc.drawBitmap(x - b.getWidth() / 2, y - b.getHeight() / 2, b);
        dc.setBlendMode(Graphics.BLEND_MODE_DEFAULT);
    }

    function shimmer(v, dc, x0, y0, w, h, n, now) {
        var b = v.img(GD.IMG_GLINT);
        dc.setBlendMode(Graphics.BLEND_MODE_ADDITIVE);
        for (var i = 0; i < n; i++) {
            var life = 1400 + hash(i * 7) % 1200;
            var tt = (now + hash(i * 13) % life) % life;
            if (tt > life / 2) { continue; }
            var cycle = (now + hash(i * 13) % life) / life;
            var px = x0 + (hash(i * 17 + cycle * 3) % w) + tt * 12 / 1000;
            var py = y0 + (hash(i * 23 + cycle * 5) % h);
            dc.drawBitmap(px, py, b);
        }
        dc.setBlendMode(Graphics.BLEND_MODE_DEFAULT);
    }

    function motes(v, dc, x0, y0, w, h, n, now) {
        dc.setColor(0xE8D7A8, Graphics.COLOR_TRANSPARENT);
        for (var i = 0; i < n; i++) {
            var sp = 6 + hash(i * 3) % 10;
            var px = x0 + (hash(i * 11) % w + now * sp / 4000) % w;
            var py = y0 + (hash(i * 19) % h + (Math.sin((now / 1000.0) + i) * 8).toNumber() + h) % h;
            if ((now / 300 + i) % 5 == 0) { continue; }
            dc.fillRectangle(px, py, 2, 2);
        }
    }

    // The siphon recorder's ink line: a wandering trace scrolling left along the tape.
    function tape(dc, x, y, w, amp, now) {
        dc.setColor(0x1B2A5A, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        var step = 5;
        var px = x;
        var py = y;
        var off = now / 25;
        for (var i = 0; i <= w; i += step) {
            var k = (i + off) / step;
            var hb = hash(k / 4);
            var yy = y;
            if (hb % 3 != 0) { yy = y + ((hash(k) % (amp * 2 + 1)) - amp); }
            if (i > 0) { dc.drawLine(px, py, x + i, yy); }
            px = x + i;
            py = yy;
        }
    }

    function gull(dc, y, w, speed, salt, now) {
        var span = w + 80;
        var px = ((now * speed / 1000 + salt * 97) % span) - 40;
        var py = y + (Math.sin(now / 700.0 + salt) * 10).toNumber();
        var flap = (now / 160 + salt) % 2 == 0 ? 5 : -2;
        dc.setColor(0xF2EEE6, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        dc.drawLine(px - 8, py - flap, px, py);
        dc.drawLine(px, py, px + 8, py - flap);
    }

    function candle(v, dc, x, y, imgBase, now, salt) {
        var r = hash(now / 70 + salt * 13) % 3;
        var b = v.img(imgBase + r);
        dc.setBlendMode(Graphics.BLEND_MODE_ADDITIVE);
        dc.drawBitmap(x - b.getWidth() / 2, y - b.getHeight() / 2, b);
        dc.setBlendMode(Graphics.BLEND_MODE_DEFAULT);
        dc.setColor(0xFFF4C0, Graphics.COLOR_TRANSPARENT);
        dc.fillEllipse(x, y - 1 - r, 2, 4 + r);
    }

    // Light pulses travelling down a polyline (the title's cable): [x0,y0,x1,y1] in a, b, c, d; e = period.
    function pulse(dc, x0, y0, x1, y1, period, now) {
        for (var k = 0; k < 3; k++) {
            var t = ((now + k * period / 3) % period).toFloat() / period;
            var px = x0 + (x1 - x0) * t;
            var py = y0 + (y1 - y0) * t;
            dc.setColor(0x7FE8FF, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(px, py, 3);
            dc.setColor(0xFFFFFF, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(px, py, 1);
        }
    }

    function stars(dc, x0, y0, w, h, n, now) {
        for (var i = 0; i < n; i++) {
            var tw = (now / 200 + hash(i * 5) % 17) % 17;
            if (tw > 2) { continue; }
            dc.setColor(tw == 1 ? 0xFFFFFF : 0x9FB8D8, Graphics.COLOR_TRANSPARENT);
            dc.fillRectangle(x0 + hash(i * 29) % w, y0 + hash(i * 37) % h, 2, 2);
        }
    }
}

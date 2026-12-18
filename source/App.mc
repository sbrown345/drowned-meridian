import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

class DmApp extends Application.AppBase {
    var view;

    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() {
        view = new DmView();
        return [view, new DmInput(view)];
    }

    function onStop(state) {
        if (view != null) { view.onHide(); }
    }
}

class DmInput extends WatchUi.BehaviorDelegate {
    var v;
    var startDown = false;

    function initialize(view) {
        BehaviorDelegate.initialize();
        v = view;
    }

    // On the fenix 9 Pro a tap arrives as onSelect first, and onTap only follows when onSelect returns false
    // (mj sim.ts, MJ Input bench), so START is told apart from a tap by its key press.
    function onKeyPressed(e) {
        if (e.getKey() == WatchUi.KEY_ENTER) { startDown = true; }
        return false;
    }

    function onSelect() {
        if (startDown) {
            startDown = false;
            return v.key(:start);
        }
        return false;
    }

    function onTap(e) {
        var c = e.getCoordinates();
        v.tap(c[0], c[1]);
        return true;
    }

    function onPreviousPage() { return v.key(:up); }
    function onNextPage() { return v.key(:down); }
    function onBack() { return v.key(:back); }
    function onMenu() { return v.key(:menu); }

    function onSwipe(e) {
        var d = e.getDirection();
        if (v.mode == M_SCRAP) {
            v.scrapTurn(d == WatchUi.SWIPE_LEFT ? 1 : -1);
            return true;
        }
        return false;
    }
}

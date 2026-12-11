// Top bar: title, the shown space's tabs as switch plates, the emergency hex
// when an agent needs you, agent counts, clock.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, panes, run, openOverlay, window } from "herdr";
import { C, F, telop, mono, kanji, state, blink, pad2, hex, sfx } from "./kit.js";

const stop = (_e, cx) => cx.stop_propagation();

export default class Bar {
  init(_p, cx) {
    this.now = new Date();
    // The clock shows minutes, so a 15 s timer is enough.
    cx.timer.every(15000, (cx) => {
      const n = new Date();
      if (n.getMinutes() !== this.now.getMinutes()) { this.now = n; cx.notify(); }
    });
  }

  // A tab nobody named shows what runs in it (the agent first).
  label(c) {
    if (c.named) return String(c.name);
    const lead = panes().find((p) => p.tab === c.id && p.program?.agent) ?? panes().find((p) => p.tab === c.id);
    return lead?.name || lead?.program?.name || "Terminal";
  }

  tab(c, i, space) {
    const on = c.active;
    const st = c.status ? state(c.status) : null;
    return h_flex().id(`eva-tab-${c.id}`).h(22).px(8).gap(6).flex_none().items_center()
      .border(1).border_color(on ? C.amber : C.soft).bg(on ? C.amber : C.surf)
      .hover((s) => s.border_color(C.amber))
      .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); if (e.click_count === 2) run("tab.rename", { id: c.id }); })
      .on_click(() => { if (!on) sfx("select"); run("tab.select", { id: c.id }); })
      // Right-click: the same tab menu as the default tab bar (rename, close, ...).
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        sfx("click");
        openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space?.id } } });
      })
      .child(mono(pad2(i + 1), 11, on ? C.bg : C.amber))
      .child(div().max_w(160).truncate().font_family(F.telop).font_semibold().text_size(13)
        .text_color(on ? C.bg : C.ink).child(this.label(c).toUpperCase()))
      .when(Boolean(st) && c.status !== "idle", (el) => {
        const dot = div().size(6).bg(on ? C.bg : st.color);
        return el.child(c.status === "blocked" ? blink(dot) : dot);
      })
      // The active tab gets a close button, as in the default tab bar.
      .when(on, (el) => el.child(div().id(`eva-tab-x-${c.id}`).pl(2).on_mouse_down("left", stop)
        .on_click((_e, cx) => { cx.stop_propagation(); sfx("cut"); run("tab.close", { id: c.id }); })
        .child(mono("×", 13, C.bg))));
  }

  // Emergency hex (警告板 + 警報閃光): a red warning plate that flashes on the
  // kit's beat while any agent needs you. Click to acknowledge: it jumps to the
  // first agent that needs you, with the kit's acknowledge cue.
  emergency(waiting) {
    const n = waiting.length;
    return blink(h_flex().id("eva-emergency").flex_none().h(28).pl(4).pr(10).gap(6).items_center()
      .bg(C.red).border(1).border_color(C.ink)
      .on_mouse_down("left", stop)
      .on_click(() => { sfx("confirm"); run("agent.focus", { terminal: waiting[0].address }); })
      .child(hex("warn", 20, C.bg))
      .child(div().flex().flex_col()
        .child(kanji("警告", 10, C.bg))
        .child(telop("Emergency", 9, C.bg)))
      .child(div().w(1).h(18).bg(C.bg))
      .child(div().font_family(F.display).text_size(22).line_height("22px").text_color(C.bg).child(pad2(n)))
      .child(telop(n === 1 ? "Agent needs you" : "Agents need you", 11, C.bg)));
  }

  render() {
    const w = window();
    const lights = w?.platform === "macos" && !w.fullscreen;
    const space = spaces().find((p) => p.active);
    const tabs = space?.tabs ?? [];
    const all = agents();
    const count = (s) => all.filter((a) => a.status === s).length;
    const waiting = all.filter((a) => a.status === "blocked");

    const readout = (s, n) => h_flex().gap(4).items_center()
      .child(div().size(7).bg(n ? state(s).color : C.dim))
      .child(mono(pad2(n), 13, n ? state(s).color : C.dim));

    return h_flex().size_full().pl(lights ? 80 : 12).pr(10).gap(10).items_center()
      .bg(C.bg).border_b(1).border_color(C.line)
      // Title block.
      .child(h_flex().flex_none().gap(6).items_center()
        .child(div().font_family(F.display).text_size(24).line_height("24px").text_color(C.amber).child("HERDR"))
        .child(div().flex().flex_col()
          .child(kanji("指揮系統", 10))
          .child(mono("COMMAND", 8, C.muted))))
      .child(div().w(1).h(20).bg(C.soft))
      // Tabs of the shown space.
      .child(h_flex().id("eva-tabs").flex_1().min_w(0).h_full().gap(4).items_center().overflow_x_scrollbar()
        .children(tabs.map((c, i) => this.tab(c, i, space)))
        .child(div().id("eva-tab-new").h(22).w(22).flex_none().flex().items_center().justify_center()
          .border(1).border_color(C.soft).text_color(C.amber).hover((s) => s.border_color(C.amber))
          .on_mouse_down("left", stop)
          .on_click(() => { sfx("click"); openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 }); })
          .child(mono("+", 14, C.amber))))
      .when(waiting.length > 0, (el) => el.child(this.emergency(waiting)))
      // Counts and clock.
      .child(h_flex().flex_none().gap(10).items_center()
        .child(readout("working", count("working")))
        .child(readout("blocked", waiting.length))
        .child(readout("done", count("done")))
        .child(div().w(1).h(20).bg(C.soft))
        .child(mono(`${pad2(this.now.getHours())}:${pad2(this.now.getMinutes())}`, 16, C.amber)))
      .when(w?.buttons, (el) => el
        .child(div().id("eva-min").px(4).on_mouse_down("left", stop).on_click(() => run("window.minimize")).child(mono("_", 13, C.amber)))
        .child(div().id("eva-max").px(4).on_mouse_down("left", stop).on_click(() => run("window.maximize")).child(mono("□", 13, C.amber)))
        .child(div().id("eva-close").px(4).on_mouse_down("left", stop).on_click(() => run("window.close")).child(mono("×", 13, C.red))));
  }
}

// A pane's header: status stripe, name, folder, the countdown readout while an
// agent works, state tag; split/zoom/close on hover.
// Props from the app: { pane, terminal }.

import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, agents, props, run, home } from "herdr";
import { C, F, telop, mono, kanji, state, blink, pad2, sfx } from "./kit.js";

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

// Elapsed time split for the big readout: MM:SS under an hour, then HH:MM.
function clock(since, now) {
  const s = Math.max(0, Math.floor((now - since) / 1000));
  return s < 3600
    ? { big: `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`, unit: "MIN:SEC" }
    : { big: `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor((s % 3600) / 60))}`, unit: "HRS:MIN" };
}

export default class PaneHead {
  init(_p, cx) {
    this.hovered = false;
    // The countdown counts seconds; redraw only while this pane's agent runs.
    cx.timer.every(1000, (cx) => {
      if (this.running()) cx.notify();
    });
  }

  agent() {
    const t = panes().find((x) => x.pane === props()?.pane)?.terminal;
    return t ? agents().find((a) => a.address === t) : null;
  }

  running() {
    const s = this.agent()?.status;
    return s === "working" || s === "blocked";
  }

  button(id, icon, command, args, color = C.amber, cue = "click") {
    return div().id(id).p(3).text_color(color).hover((s) => s.bg(C.wash))
      .on_click((_e, cx) => { cx.stop_propagation(); sfx(cue); run(command, args); })
      .child(svg(`mods/pane/${icon}.svg`).size(13));
  }

  // Countdown readout (活動限界): the kit's big activity clock, here how long
  // the agent has been working (or waiting on you), in League Gothic digits.
  countdown(a, color) {
    const c = clock(a.since, Date.now());
    return h_flex().flex_none().h_full().gap(5).items_center().px(6).border_l(1).border_color(C.soft)
      .child(div().flex().flex_col()
        .child(kanji("活動限界", 8, color))
        .child(mono(c.unit, 7, C.dim)))
      .child(div().font_family(F.display).text_size(21).line_height("21px").text_color(color).child(c.big));
  }

  render() {
    const p = panes().find((x) => x.pane === props()?.pane);
    if (!p) return div();
    const pane = p.pane;
    const name = p.name || ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const st = p.status ? state(p.status) : null;
    const loud = p.status === "blocked";
    const a = this.agent();
    const timed = a?.since && (a.status === "working" || a.status === "blocked");
    const tag = st && p.status !== "idle"
      ? h_flex().flex_none().h(16).px(6).gap(4).items_center().bg(st.color)
        .child(kanji(st.jp, 9, C.bg)).child(telop(st.en, 10, C.bg))
      : null;
    return h_flex().id(`eva-ph-${pane}`).size_full().pr(6).gap(8).items_center()
      .bg(p.focused ? C.surf2 : C.bg).border_b(1).border_color(p.focused ? C.line : C.soft)
      .on_hover((h, cx) => { this.hovered = h; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .child(div().w(4).h_full().bg(st && p.status !== "idle" ? st.color : (p.focused ? C.amber : C.soft)))
      .child(div().flex_none().max_w(260).truncate().font_family(F.telop).font_semibold().text_size(13)
        .text_color(p.focused ? C.ink : C.muted).child(String(name).toUpperCase()))
      .child(div().flex_1().min_w(0).truncate().child(mono(folder(p.cwd), 10, C.dim)))
      .when(Boolean(p.branch), (el) => el.child(mono(`⎇ ${p.branch}`, 10, C.muted).flex_none()))
      .when(Boolean(timed), (el) => el.child(loud ? blink(this.countdown(a, st.color)) : this.countdown(a, st.color)))
      .when(Boolean(tag), (el) => el.child(loud ? blink(tag) : tag))
      .when(this.hovered, (el) => el
        .child(this.button(`eva-ph-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
        .child(this.button(`eva-ph-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
        .child(this.button(`eva-ph-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }, C.amber, "cut"))
        .child(this.button(`eva-ph-x-${pane}`, "close", "pane.close", { pane }, C.red, "cut")));
  }
}

// Bottom strip: sync ratio (share of agents working or done) and a level bar per state.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agents, spaces, focused, run } from "herdr";
import { C, telop, mono, kanji, state } from "./kit.js";

const SEGMENTS = 12;

export default class Foot {
  // Segmented level bar, like the kit's Level Bars: n of total lit in a colour.
  level(s, n, total) {
    const lit = total ? Math.round((n / total) * SEGMENTS) : 0;
    const col = state(s).color;
    return h_flex().gap(6).items_center()
      .child(telop(state(s).en, 10, n ? col : C.dim).w(64))
      .child(h_flex().gap(1).children(Array.from({ length: SEGMENTS }, (_, i) =>
        div().w(4).h(9).bg(i < lit ? col : C.surf2))))
      .child(mono(String(n).padStart(2, "0"), 11, n ? col : C.dim));
  }

  render() {
    const all = agents();
    const total = all.length;
    const n = (s) => all.filter((a) => a.status === s).length;
    const sync = total ? ((n("working") + n("done")) / total) * 100 : 0;
    const f = focused();
    const space = spaces().find((p) => p.active);
    return h_flex().size_full().px(10).gap(16).items_center().bg(C.bg).border_t(1).border_color(C.line)
      .child(h_flex().flex_none().gap(6).items_center()
        .child(kanji("同期率", 10))
        .child(telop("Sync ratio", 10, C.muted))
        .child(mono(`${sync.toFixed(1)}%`, 13, total ? C.amber : C.dim)))
      .child(div().w(1).h(12).bg(C.soft))
      .child(this.level("working", n("working"), total))
      .child(this.level("blocked", n("blocked"), total))
      .child(this.level("done", n("done"), total))
      .child(this.level("idle", n("idle"), total))
      .child(div().flex_1())
      .child(mono(`${space?.name ?? "—"} / ${f?.terminal ?? "—"}`, 10, C.dim).truncate())
      .child(div().id("eva-switch").px(6).border(1).border_color(C.soft).hover((s) => s.border_color(C.amber))
        .on_click(() => run("layout.switch", {}))
        .child(telop("Layout ⇆", 10, C.amber)));
  }
}

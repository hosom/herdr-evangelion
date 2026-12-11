// Bottom strip: the sync-ratio meter (share of agents working or done), a
// vertical level column per agent state, the SFX switch and the layout switch.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, spaces, focused, run } from "herdr";
import { C, F, telop, mono, kanji, state, pad2, sfx, sfxOn, setSfx } from "./kit.js";

const METER = 40;   // segments in the sync-ratio meter
const LEVELS = 8;   // segments in each level column

export default class Foot {
  // Meter (計器): a segmented bar that fills with the sync ratio, with ticks
  // every quarter and the reading in League Gothic.
  meter(sync, any) {
    const lit = Math.round((sync / 100) * METER);
    return h_flex().flex_none().gap(8).items_center()
      .child(div().flex().flex_col()
        .child(kanji("同期率", 10))
        .child(telop("Sync ratio", 9, C.muted)))
      .child(div().font_family(F.display).text_size(28).line_height("28px").w(64)
        .text_color(any ? C.amber : C.dim).child(`${sync.toFixed(1)}%`))
      .child(v_flex().gap(2)
        .child(h_flex().gap(1).children(Array.from({ length: METER }, (_, i) =>
          div().w(3).h(12).bg(i < lit ? C.amber : C.surf2))))
        .child(h_flex().w(METER * 4 - 1).justify_between().children(
          [0, 25, 50, 75, 100].map((t) => mono(String(t), 7, C.dim)))));
  }

  // Level bars (水位柱): one vertical column per state, filled from the
  // bottom with that state's share of the agents.
  level(s, n, total) {
    const lit = total ? Math.ceil((n / total) * LEVELS) : 0;
    const col = state(s).color;
    return h_flex().flex_none().gap(6).items_center()
      .child(v_flex().gap(1).children(Array.from({ length: LEVELS }, (_, i) =>
        div().w(12).h(3).bg(LEVELS - 1 - i < lit ? col : C.surf2))))
      .child(v_flex()
        .child(div().font_family(F.display).text_size(20).line_height("20px").text_color(n ? col : C.dim).child(pad2(n)))
        .child(telop(state(s).en, 9, n ? col : C.dim)));
  }

  render(cx) {
    const all = agents();
    const total = all.length;
    const n = (s) => all.filter((a) => a.status === s).length;
    const sync = total ? ((n("working") + n("done")) / total) * 100 : 0;
    const f = focused();
    const space = spaces().find((p) => p.active);
    const on = sfxOn();
    return h_flex().size_full().px(10).gap(16).items_center().bg(C.bg).border_t(1).border_color(C.line)
      .child(this.meter(sync, total > 0))
      .child(div().w(1).h(28).bg(C.soft))
      .child(this.level("working", n("working"), total))
      .child(this.level("blocked", n("blocked"), total))
      .child(this.level("done", n("done"), total))
      .child(this.level("idle", n("idle"), total))
      .child(div().flex_1())
      .child(mono(`${space?.name ?? "—"} / ${f?.terminal ?? "—"}`, 10, C.dim).truncate())
      // SFX switch: the kit's sound cues, on or off for every Evangelion view.
      .child(div().id("eva-sfx").px(6).border(1).border_color(on ? C.amber : C.soft)
        .bg(on ? C.wash : C.bg).hover((s) => s.border_color(C.amber))
        .on_click((_e, cx) => { setSfx(!on); if (!on) sfx("confirm"); cx.notify(); })
        .child(telop(on ? "SFX ON" : "SFX OFF", 10, on ? C.amber : C.dim)))
      .child(div().id("eva-switch").px(6).border(1).border_color(C.soft).hover((s) => s.border_color(C.amber))
        .on_click(() => { sfx("click"); run("layout.switch", {}); })
        .child(telop("Layout ⇆", 10, C.amber)));
  }
}

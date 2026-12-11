// Sidebar: spaces as boxed plates, the hex field (one hexagon per agent), then
// agents as status plates.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, agents, run, openOverlay } from "herdr";
import { C, F, telop, mono, kanji, heading, state, blink, pad2, elapsed, clean, hex, sfx } from "./kit.js";

const ORDER = { blocked: 0, done: 1, working: 2, idle: 3 };
const HEX = 22;      // hexagon width, px
const PER_ROW = 8;   // hexagons per honeycomb row

export default class Side {
  init(_p, cx) {
    // Agent timers count seconds; redraw only while something is running.
    cx.timer.every(1000, (cx) => {
      if (agents().some((a) => a.status === "working" || a.status === "blocked")) cx.notify();
    });
  }

  space(p) {
    const st = p.status ? state(p.status) : null;
    return h_flex().id(`eva-sp-${p.id}`).mx(8).h(30).gap(0).items_center()
      .border(1).border_color(p.active ? C.amber : C.soft).bg(p.active ? C.wash : C.surf)
      .hover((s) => s.border_color(C.line))
      .on_click(() => { if (!p.active) sfx("select"); run("space.select", { id: p.id }); })
      .on_mouse_down("right", (e, cx) => {
        cx.stop_propagation();
        sfx("click");
        openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "space", target: { id: p.id } } });
      })
      // Status stripe on the left edge.
      .child(st && p.status !== "idle"
        ? (p.status === "blocked" ? blink(div().w(4).h_full().bg(st.color)) : div().w(4).h_full().bg(st.color))
        : div().w(4).h_full().bg(p.active ? C.amber : "#00000000"))
      .child(mono(pad2(p.index), 11, p.active ? C.amber : C.dim).px(7))
      .child(div().flex_1().min_w(0).truncate().font_family(F.telop).font_semibold().text_size(14)
        .text_color(p.active ? C.ink : C.muted).child(String(p.name).toUpperCase()))
      .when(Boolean(p.branch), (el) => el.child(mono(p.branch, 10, C.dim).max_w(80).truncate().pr(8)));
  }

  // Hex field (六角場): a honeycomb, one cell per agent in the sidebar's order.
  // Filled in the state's colour while active, needing you or done; an outline
  // while on standby. The focused agent's cell is ringed in ink. Cells that
  // need you flash. Click a cell to jump to that agent.
  hexField(ag) {
    const cell = (a) => {
      const st = state(a.status);
      const quiet = a.status === "idle" || a.status === "unknown";
      const shape = quiet ? hex("line", HEX, a.focused ? C.ink : C.dim) : hex("", HEX, st.color);
      const el = div().id(`eva-hx-${a.address}`).relative().w(HEX).h(Math.round(HEX * 25 / 24))
        .hover((s) => s.opacity(0.75))
        .on_click(() => { sfx("click"); run("agent.focus", { terminal: a.address }); })
        .child(shape)
        .when(a.focused && !quiet, (e) => e.child(div().absolute().top(0).left(0).child(hex("line", HEX, C.ink))));
      return a.status === "blocked" ? blink(el) : el;
    };
    const rows = [];
    for (let i = 0; i < ag.length; i += PER_ROW) rows.push(ag.slice(i, i + PER_ROW));
    return v_flex().mx(10).gap(1)
      .when(ag.length === 0, (el) => el.child(h_flex().gap(3).children(
        Array.from({ length: PER_ROW }, (_, i) => hex("line", HEX, C.soft)))))
      .children(rows.map((r, i) => h_flex().gap(3).pl(i % 2 ? Math.round(HEX / 2) + 1 : 0).children(r.map(cell))));
  }

  agent(a, now) {
    const st = state(a.status);
    const loud = a.status === "blocked";
    const name = a.pane_name || clean(a.title) || a.program?.name || a.address;
    const plate = v_flex().id(`eva-ag-${a.address}`).mx(8).gap(2).p(0)
      .border(1).border_color(a.focused ? st.color : (a.status === "idle" ? C.soft : st.color + "99"))
      .bg(loud ? C.redLift : C.surf)
      .hover((s) => s.bg(C.surf2))
      .on_click(() => { sfx("click"); run("agent.focus", { terminal: a.address }); })
      // Header strip: the state, in the state's colour.
      .child(h_flex().h(18).px(6).gap(6).items_center().bg(a.status === "idle" ? C.surf2 : st.color)
        .when(loud, (el) => el.child(hex("warn", 13, C.bg)))
        .child(kanji(st.jp, 10, a.status === "idle" ? C.muted : C.bg))
        .child(telop(st.en, 11, a.status === "idle" ? C.muted : C.bg))
        .child(div().flex_1())
        .child(mono(a.status === "working" || loud ? elapsed(a.since, now) : a.address, 10, a.status === "idle" ? C.dim : C.bg)))
      // Body: what it is and where.
      .child(div().px(6).pt(2).truncate().font_family(F.telop).font_semibold().text_size(14).text_color(C.ink)
        .child(name.toUpperCase()))
      .child(h_flex().px(6).pb(4).gap(6).items_center()
        .child(mono(a.program?.name ?? a.app ?? "agent", 10, C.muted))
        .child(mono("//", 10, C.dim))
        .child(div().flex_1().min_w(0).truncate().child(mono(`${a.space_name} ${pad2(a.tab_index)}`, 10, C.muted))));
    return loud ? blink(plate) : plate;
  }

  render() {
    const now = Date.now();
    const sp = spaces();
    const ag = [...agents()].sort((x, y) => (ORDER[x.status] ?? 4) - (ORDER[y.status] ?? 4));
    const live = ag.filter((a) => a.status === "working" || a.status === "blocked").length;
    return v_flex().size_full().bg(C.bg).border_r(1).border_color(C.line)
      .child(heading("作戦区画", "Spaces", pad2(sp.length)))
      .child(v_flex().gap(4).children(sp.map((p) => this.space(p))))
      .child(h_flex().id("eva-sp-new").mx(8).mt(4).h(24).items_center().justify_center()
        .border(1).border_dashed().border_color(C.soft).hover((s) => s.border_color(C.amber))
        .on_click(() => { sfx("click"); run("space.new", {}); })
        .child(telop("+ New space", 11, C.amber)))
      .child(heading("六角場", "Hex field", `${pad2(live)}/${pad2(ag.length)}`))
      .child(this.hexField(ag))
      .child(heading("神経接続", "Agents", pad2(ag.length)))
      .child(v_flex().id("eva-agents").flex_1().min_h(0).gap(6).pb(10).overflow_y_scrollbar()
        .when(ag.length === 0, (el) => el.child(div().mx(8).p(10).border(1).border_color(C.soft)
          .child(telop("No agents connected", 12, C.dim))))
        .children(ag.map((a) => this.agent(a, now))));
  }
}

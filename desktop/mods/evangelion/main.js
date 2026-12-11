// Evangelion: a command-console layout for Herdr, styled after Evangelion UI
// (https://www.ff.bio/ui/evangelion, MIT). One mod, in roles; the layout gives
// each copy props { role }:
//   bar   top bar: title, the shown space's tabs, agent counts, clock
//   side  sidebar: spaces as plates, agents as status plates
//   pane  a pane's header (the layout's pane header)
//   foot  bottom strip: sync ratio and level bars for agent states

import { View, div } from "gpui-kit";
import { props } from "herdr";
import Bar from "./bar.js";
import Side from "./side.js";
import PaneHead from "./pane.js";
import Foot from "./foot.js";

const ROLES = { bar: Bar, side: Side, pane: PaneHead, foot: Foot };

export default class Evangelion extends View {
  init(p, cx) {
    const pr = props() ?? p ?? {};
    const R = ROLES[pr.role];
    this.role = R ? new R() : null;
    this.role?.init?.(pr, cx);
  }

  render(cx) {
    if (!this.role) return div().child(`evangelion: no role "${props()?.role}"`);
    return this.role.render(cx);
  }
}

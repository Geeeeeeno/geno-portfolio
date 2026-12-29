(() => {
  const list = document.getElementById("soft-list");
  if (!list || !window.GENO_SOFTWARE) return;
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const time = (m) => (m >= 60 ? `${Math.floor(m / 60)}時間` : "") + (m % 60 ? `${m % 60}分` : "");

  window.GENO_SOFTWARE.forEach((s) => {
    const card = el("article", "soft-card aside-block");
    const body = el("div", "soft-body");
    body.append(el("h2", "soft-name", s.name), el("p", "soft-lead", s.lead));
    const ul = el("ul", "soft-features");
    s.features.forEach((f) => ul.append(el("li", "", f)));
    body.append(ul);
    if (s.price) body.append(el("p", "soft-price", s.price));
    const act = el("div", "soft-actions");
    if (s.links.length) {
      s.links.forEach((l, i) => {
        const a = el("a", "btn " + (i ? "btn-outline" : "btn-primary"), l.label);
        a.href = l.url; a.target = "_blank"; a.rel = "noopener";
        act.append(a);
      });
    } else act.append(el("span", "soft-status", "発売前"));
    body.append(act);
    if (s.note) body.append(el("p", "soft-note", s.note));
    card.append(body);

    if (s.sample) {
      const fig = el("figure", "soft-sample");
      const max = Math.max(...s.sample.map((r) => r[1]));
      fig.append(el("p", "soft-sample-title", "今日の合計"));
      s.sample.forEach(([n, m]) => {
        const row = el("div", "soft-row"), bar = el("i");
        bar.style.width = (m / max) * 100 + "%";
        row.append(el("span", "", n), el("span", "soft-min", time(m)), bar);
        fig.append(row);
      });
      fig.append(el("figcaption", "", "画面のイメージ"));
      card.append(fig);
    }
    list.append(card);
  });
})();

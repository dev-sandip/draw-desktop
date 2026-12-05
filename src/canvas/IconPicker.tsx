// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Search and pagination for the diagram icon sidebar

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  architectureIcons, iconCategories, iconImage, insertDiagramIcon,
  loadOnlineIcons, loadTechnologyIcons, type DiagramIcon, type IconCategory,
} from "./diagramIcons";

const PAGE_SIZE = 30;

export function IconPicker({ editor }: { editor: ExcalidrawImperativeAPI }) {
  const [catalog, setCatalog] = useState<DiagramIcon[]>(architectureIcons);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | IconCategory>("All");
  const [limits, setLimits] = useState<Partial<Record<IconCategory, number>>>({});

  useEffect(() => {
    let active = true;
    const requests = [loadTechnologyIcons(), loadOnlineIcons("Devicon"), loadOnlineIcons("Lucide")];
    // Show each catalog as soon as it loads so a slow request leaves other icons usable
    void Promise.allSettled(requests.map((request) => request.then((icons) => {
      if (active) setCatalog((current) => [...current, ...icons]);
    }))).then(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const categories = iconCategories.filter((name) => category === "All" || category === name);
  const tokens = query.trim().toLowerCase().split(/[\s-]+/);
  const matches = catalog.filter(({ name, category: pack }) => categories.includes(pack) &&
    tokens.every((token) => `${name} ${pack}`.toLowerCase().includes(token)),
  );

  return (
    <div className="draw-asset-content">
      <label className="draw-asset-search"><Search size={16} /><input value={query} onChange={(event) => {
        setQuery(event.target.value);
        setLimits({});
      }} placeholder="Search icons" aria-label="Search icons" /></label>
      <select className="draw-icon-filter" aria-label="Icon catalog" value={category} onChange={(event) => {
        const next = iconCategories.find((name) => name === event.target.value);
        setCategory(next ?? "All");
        setLimits({});
      }}>
        <option value="All">All icon catalogs</option>
        {iconCategories.filter((name) => catalog.some((icon) => icon.category === name)).map((name) =>
          <option key={name} value={name}>{name}</option>,
        )}
      </select>
      {!matches.length && <p className="draw-muted" role="status">{loading ? "Loading icons…" : "No matching icons."}</p>}
      {categories.map((name) => {
        const icons = matches.filter((icon) => icon.category === name);
        const limit = limits[name] ?? PAGE_SIZE;
        return icons.length ? (
          <section key={name}>
            <h3>{name}</h3>
            <div className="draw-icon-grid">
              {icons.slice(0, limit).map((icon) => (
                <button type="button" key={icon.name} title={icon.name} onClick={() => {
                  void insertDiagramIcon(editor, icon).catch(() => editor.setToast({ message: "Could not place the icon." }));
                }}>
                  <img src={iconImage(icon.svg)} alt="" /><span>{icon.name.replace(/-/g, " ")}</span>
                </button>
              ))}
            </div>
            {icons.length > limit && (
              <button className="draw-icon-more" type="button" onClick={() => setLimits((current) => ({
                ...current, [name]: limit + PAGE_SIZE,
              }))}>Show more {name} icons</button>
            )}
          </section>
        ) : null;
      })}
    </div>
  );
}

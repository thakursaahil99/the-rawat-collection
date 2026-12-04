"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { useCatalog } from "@/components/catalog-provider";
import { ProductImage } from "@/components/product-image";
import { site } from "@/lib/products";
import { SHEETS, type Box, type Look, type Sheet } from "@/lib/runway-looks";
import { startRunway } from "./engine";
import "./runway.css";

const pad = (n: number) => String(n).padStart(2, "0");
const arrowL = <svg viewBox="0 0 12 12"><path d="M7.5 2.5 4 6l3.5 3.5" /></svg>;
const arrowR = <svg viewBox="0 0 12 12"><path d="M4.5 2.5 8 6 4.5 9.5" /></svg>;

// Shows one box of a sprite sheet. The inner svg clips to the box, so nothing outside it can show.
function SheetCrop({ sheet, box }: { sheet: Sheet; box: Box }) {
  const [x, y, w, h] = box;
  const view = `${x} ${y} ${w} ${h}`;
  return (
    <svg viewBox={view} aria-hidden="true">
      <svg x={x} y={y} width={w} height={h} viewBox={view}>
        <image href={sheet.src} width={sheet.width} height={sheet.height} />
      </svg>
    </svg>
  );
}

export function RunwayLookbook({ looks }: { looks: Look[] }) {
  const stage = useRef<HTMLElement>(null);
  const rail = useRef<HTMLElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const roll = useRef<HTMLSpanElement>(null);
  const wait = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<Set<number>>(() => new Set());
  const [front, setFront] = useState(0);
  const catalog = useCatalog();
  const pieces = looks.flatMap((look, l) => look.pieces.map((piece, k) => ({ ...piece, look: l, k })));
  const look = looks[front] ?? looks[0]!;

  // Similar pieces from our own rail for the look in front: one from each piece's category.
  const similar = look.pieces
    .flatMap((piece) => catalog.products.filter((product) => product.category === piece.shop).slice(0, 2))
    .filter((product, i, list) => list.findIndex((item) => item.slug === product.slug) === i)
    .slice(0, 3);

  useEffect(() => {
    if (!stage.current || !rail.current || !ring.current || !roll.current || !wait.current) return;
    return startRunway(
      { stage: stage.current, rail: rail.current, ring: ring.current, roll: roll.current, wait: wait.current },
      {
        ratio: (i) => looks[i]!.box[2] / looks[i]!.box[3],
        onLook: setFront,
        ready: Promise.all(
          [SHEETS.models.src, SHEETS.pieces.src].map((src) => {
            const img = new Image();
            img.src = src;
            return img.decode().catch(() => {});
          }),
        ),
      },
    );
  }, [looks]);

  const toggle = (i: number) =>
    setSaved((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="olv-main">
      <section ref={stage} className="olv-stage" aria-label="Runway looks. Drag, scroll or use the arrow keys to change look." tabIndex={0}>
        <div className="olv-line">
          {looks.map((item, i) => (
            <div className="olv-m" data-i={i} key={item.name} role="img" aria-label={item.alt}>
              <SheetCrop sheet={SHEETS.models} box={item.box} />
            </div>
          ))}
        </div>
        <div className="olv-intro">
          <div className="olv-eyebrow olv-cap">Runway 04 · Spring/Summer 2027</div>
          <h1 className="olv-wide">
            Soft tailoring,
            <br />
            <em>quietly worn.</em>
          </h1>
          <p>Six looks in linen, satin and brushed wool, cut for women and men alike and coloured like late afternoon light.</p>
        </div>
        <div className="olv-tag">
          <p className="olv-cap">Lookbook by {site.creator} · {looks.length} looks</p>
          <div className="olv-look" aria-live="polite">
            <span className="olv-win">
              <span ref={roll} className="olv-roll">
                {[...looks, looks[0]!].map((item, i) => (
                  <b key={i}>
                    <i>{pad((i % looks.length) + 1)}</i>
                    <small>{item.name}</small>
                  </b>
                ))}
              </span>
            </span>
          </div>
          {similar.length > 0 && (
            <div className="olv-similar" aria-label="Similar on our rail">
              <span className="olv-cap">Similar on our rail</span>
              <div>
                {similar.map((product) => (
                  <Link key={product.slug} href={`/product/${product.slug}`} title={product.name} aria-label={`${product.name}, similar piece`}>
                    <ProductImage product={product} color={product.colors[0]} sizes="64px" />
                  </Link>
                ))}
              </div>
            </div>
          )}
          <Link className="olv-shop" href={`/shop/${look.pieces[0].shop}`}>
            Shop this look
            <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </Link>
        </div>
        <p className="olv-hint olv-cap">Drag or scroll to walk the line</p>
        <div ref={ring} className="olv-ring" aria-hidden="true">
          <span className="olv-idle">{arrowL}{arrowR}</span>
          <span className="olv-go">{arrowL}{arrowR}</span>
        </div>
      </section>
      <aside ref={rail} className="olv-rail" aria-label="Pieces in this look">
        {pieces.map((piece, i) => (
          <article className={"olv-card" + (i % 2 ? " alt" : "")} key={piece.name}>
            <div className="olv-ctop">
              <span className="olv-kick">Look {pad(piece.look + 1)} · {piece.k + 1}/2</span>
              <button type="button" className="olv-fav" aria-pressed={saved.has(i)} aria-label={`Save ${piece.name}`} onClick={() => toggle(i)}>
                <svg viewBox="0 0 24 24"><path d="M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.5 9C20.5 15 12 20 12 20Z" /></svg>
              </button>
            </div>
            <span className="olv-shot"><SheetCrop sheet={SHEETS.pieces} box={piece.box} /></span>
            <div className="olv-meta">
              <h3>{piece.name}</h3>
              <span>{piece.price}</span>
              <Link className="olv-add" href={`/shop/${piece.shop}`} aria-label={`Shop pieces like the ${piece.name}`} title="Shop similar" />
            </div>
          </article>
        ))}
      </aside>
      <div ref={wait} className="olv-wait" />
    </div>
  );
}

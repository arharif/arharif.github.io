import * as T from "three";
import {
  cardName,
  frenchRank,
  frenchSuits,
  spanishSuits,
  type Card,
} from "./cardRules";
import { type World, v, smooth } from "./world";

export function panel(
  world: World,
  title: string,
  width: number,
  height: number,
  color: string,
  background: string,
  parent?: T.Object3D,
) {
  const texture = world.illustrated(512, 128, (ctx) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 492, 108);
    ctx.fillStyle = color;
    ctx.font = "800 38px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, 65, 455);
  });
  const art = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }),
  );
  (parent ?? world.scene).add(art);
  return art;
}

export type TablePalette = {
  sky: string;
  felt: string;
  accent: string;
  wood: string;
};
export function cardSalon(world: World, title: string, palette: TablePalette) {
  const { sky, felt, accent, wood } = palette;
  world.light(sky, "#1b102b", "#ded1ff", 0.016, 1.8);
  world.box(0, -0.12, 0, 75, 0.22, 72, "#130f22");
  world.cylinder(0, 0.48, 0, 4.3, 0.95, wood);
  const top = world.cylinder(0, 1, 0, 6.2, 0.34, wood);
  top.scale.z *= 0.76;
  const cloth = world.cylinder(0, 1.18, 0, 5.96, 0.11, felt);
  cloth.scale.z *= 0.76;
  for (const [radius, glow] of [
    [6.15, accent],
    [5.7, "#d0aa71"],
    [4.7, "#5b5278"],
  ] as const) {
    const trim = world.ring(0, 1.247, 0, radius, glow);
    trim.rotation.x = -Math.PI / 2;
    trim.scale.y *= 0.76;
    trim.scale.z *= 0.22;
  }
  const sign = panel(world, title.toUpperCase(), 6.8, 1.38, accent, sky);
  sign.position.set(0, 2.55, -4.3);
  world.box(0, 3.3, -11, 37, 7.4, 0.6, sky);
  for (let i = -8; i <= 8; i++) {
    const x = i * 2.1;
    world.box(
      x,
      3.7,
      -10.55,
      0.2,
      7.7,
      0.16,
      i % 2 ? wood : accent,
      i % 2 ? 0 : 0.5,
    );
    world.box(x, 5.2, -10.58, 1.15, 0.045, 0.08, accent, 0.5);
  }
  if (title.includes("Ronda") || title === "Hez Jouj") {
    for (const x of [-7.9, 0, 7.9]) {
      const arch = new T.Mesh(
        new T.TorusGeometry(2.57, 0.11, 8, 36, Math.PI),
        world.material("#e4b971", 0.65),
      );
      arch.position.set(x, 2.31, -10.4);
      world.scene.add(arch);
      for (const edge of [-1, 1])
        world.box(
          x + edge * 2.53,
          1.4,
          -10.4,
          0.19,
          2.88,
          0.12,
          "#cd9c64",
          0.38,
        );
    }
    for (const x of [-7.2, 7.2])
      for (const z of [-5.3, -0.3, 4.7]) {
        for (let angle = 0; angle < 4; angle++) {
          const mosaic = world.box(
            x,
            0.012,
            z,
            0.89,
            0.03,
            0.89,
            angle % 2 ? "#7d4c73" : "#aa7869",
            0.15,
          );
          mosaic.rotation.y = (angle * Math.PI) / 4;
          mosaic.scale.x *= 1.7;
        }
      }
  } else if (title === "Poker Royale") {
    for (const x of [-7.8, 0, 7.8]) {
      world.box(x, 3.6, -10.4, 4.8, 3.9, 0.13, "#311943");
      const badge = world.ring(x, 3.77, -10.28, 1.42, accent);
      badge.scale.set(1.42, 1.05, 0.6);
      world.gem(x, 3.77, -10.18, 0.55, "#dc91e2");
    }
  } else {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        world.box(
          side * (4.35 + i * 0.66),
          4.27 + i * 0.34,
          -10.35,
          2.7,
          0.13,
          0.18,
          "#90dfb8",
          0.65,
        );
    }
  }
  for (const x of [-7.5, 7.5]) {
    const lamp = new T.PointLight(accent, 24, 17, 2);
    lamp.position.set(x, 4.4, -2);
    world.scene.add(lamp);
    world.cylinder(x, 2, -2.5, 0.2, 4.1, wood);
    world.ball(x, 4.25, -2.5, 0.28, accent, 1.1);
  }
  for (let i = 0; i < 15; i++) {
    const x = [-4.53, 4.46][i % 2] + (i % 3) * 0.14;
    const z = -0.8 + Math.floor(i / 6) * 0.65;
    world.cylinder(
      x,
      1.29 + (i % 3) * 0.045,
      z,
      0.16,
      0.052,
      i % 3 ? accent : "#f5ece1",
      0.16,
    );
  }
  world.view(v(0, 10.5, 12.9), v(0, 1, -0.4));
}

function spanishSymbol(ctx: CanvasRenderingContext2D, suit: number) {
  ctx.save();
  ctx.translate(128, 161);
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  const ink = ["#187356", "#a3294f", "#355b8e", "#b47121"][suit];
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.beginPath();
  if (suit === 0) {
    ctx.moveTo(-26, 50);
    ctx.bezierCurveTo(-38, 0, 24, -20, 18, -48);
    ctx.moveTo(-15, 11);
    ctx.lineTo(-41, -4);
    ctx.moveTo(6, -12);
    ctx.lineTo(35, -22);
  } else if (suit === 1) {
    ctx.ellipse(0, -10, 33, 34, 0, 0, Math.PI);
    ctx.moveTo(-37, -15);
    ctx.lineTo(37, -15);
    ctx.moveTo(0, 25);
    ctx.lineTo(0, 51);
    ctx.moveTo(-23, 51);
    ctx.lineTo(23, 51);
  } else if (suit === 2) {
    ctx.moveTo(-36, 43);
    ctx.lineTo(37, -49);
    ctx.lineTo(24, -14);
    ctx.lineTo(-19, 29);
    ctx.moveTo(-33, 14);
    ctx.lineTo(-4, 44);
  } else {
    ctx.arc(0, 0, 43, 0, Math.PI * 2);
    ctx.moveTo(0, -28);
    ctx.lineTo(25, 0);
    ctx.lineTo(0, 28);
    ctx.lineTo(-25, 0);
    ctx.closePath();
  }
  ctx.stroke();
  ctx.restore();
}

type Row = {
  cards: (Card | null)[];
  z: number;
  selected?: number;
  scale?: number;
  shift?: number;
};
const cardWidth = 0.98,
  cardLength = 1.37;
export function cardDisplay(world: World, accent: string, spanish = false) {
  const paper = new T.PlaneGeometry(cardWidth, cardLength);
  const back = world.illustrated(256, 352, (ctx) => {
    ctx.fillStyle = "#211533";
    ctx.fillRect(0, 0, 256, 352);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(13, 13, 230, 326);
    for (let i = 1; i <= 6; i++) {
      ctx.save();
      ctx.translate(128, 176);
      ctx.rotate((i * Math.PI) / 6);
      ctx.strokeRect(-49, -49, 98, 98);
      ctx.restore();
    }
    ctx.font = "700 33px system-ui";
    ctx.fillStyle = "#fff1e1";
    ctx.textAlign = "center";
    ctx.fillText("X1", 128, 187);
  });
  const faces = new Map<string, T.Texture>();
  function face(card: Card | null) {
    if (!card) return back;
    const key = cardName(card, spanish);
    if (!faces.has(key))
      faces.set(
        key,
        world.illustrated(256, 352, (ctx) => {
          const gradient = ctx.createLinearGradient(0, 0, 256, 352);
          gradient.addColorStop(0, "#fff8e3");
          gradient.addColorStop(1, "#dfd7d8");
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, 256, 352);
          const ink = spanish
            ? ["#187356", "#a3294f", "#355b8e", "#b47121"][card.suit]
            : card.suit % 2
              ? "#a91b3f"
              : "#231a35";
          ctx.strokeStyle = ink;
          ctx.lineWidth = 3;
          ctx.strokeRect(10, 10, 236, 332);
          const label = spanish ? String(card.rank) : frenchRank(card.rank);
          ctx.fillStyle = ink;
          ctx.textAlign = "center";
          ctx.font = "bold 45px Georgia";
          ctx.fillText(label, 39, 63);
          ctx.fillText(label, 217, 322);
          if (spanish) {
            spanishSymbol(ctx, card.suit);
            ctx.font = "750 23px system-ui";
            ctx.fillText(spanishSuits[card.suit].toUpperCase(), 128, 252);
          } else {
            ctx.font = "bold 120px Georgia";
            ctx.fillText(frenchSuits[card.suit], 128, 219);
          }
        }),
      );
    return faces.get(key)!;
  }

  const cards: {
    object: T.Group;
    image: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
    edge: T.Mesh;
    to: T.Vector3;
    label: string;
  }[] = [];
  function cardAt(index: number) {
    if (cards[index]) return cards[index];
    const object = world.group();
    const edge = world.box(
      0,
      0,
      0,
      cardWidth + 0.095,
      0.084,
      cardLength + 0.095,
      accent,
      0.52,
      object,
    );
    world.box(0, 0.02, 0, cardWidth, 0.079, cardLength, "#eee2ca", 0, object);
    const image = new T.Mesh(paper, new T.MeshBasicMaterial({ map: back }));
    image.position.y = 0.062;
    image.rotation.x = -Math.PI / 2;
    object.add(image);
    return (cards[index] = { object, image, edge, to: v(0, 0, 0), label: "" });
  }
  function layout(rows: Row[]) {
    let index = 0;
    for (const row of rows)
      row.cards.forEach((card, i) => {
        const view = cardAt(index++);
        const active = i === row.selected;
        const size = row.scale ?? 1;
        const x =
          (i - (row.cards.length - 1) / 2) *
            Math.min(1.22 * size, 8 / row.cards.length) +
          (row.shift ?? 0);
        view.to.set(x, active ? 1.4 : 1.29, row.z - (active ? 0.13 : 0));
        const label = card ? cardName(card, spanish) : "back";
        if (view.label !== label || !view.object.visible) {
          view.object.position.copy(
            world.reducedMotion ? view.to : v(4.65, 1.42, -2.3),
          );
          view.label = label;
        }
        view.edge.visible = active;
        view.image.material.map = face(card);
        view.object.visible = true;
        view.object.scale.setScalar(size);
      });
    for (const rest of cards.slice(index)) rest.object.visible = false;
  }
  function update(dt: number) {
    for (const card of cards)
      if (card.object.visible)
        card.object.position.lerp(card.to, smooth(dt, 15));
  }
  return { layout, update };
}

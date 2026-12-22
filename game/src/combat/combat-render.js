/* Combat : rendu dynamique à chaque image (surbrillances, décors, unités, effets, particules, ambiance). Le décor fixe est préparé par combat-scene.js. */
const eo = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3),
  ebk = (p) => {
    p = Math.min(1, Math.max(0, p));
    return 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2);
  };
function spr(e, sz, k) {
  const key = e + "|" + Math.round(sz) + "|" + (k || ""),
    S = CBT.spr;
  if (S[key]) return S[key];
  const d = CBT.d,
    n = Math.ceil(sz * 1.3 * d),
    c = document.createElement("canvas");
  c.width = c.height = n;
  const g = c.getContext("2d");
  if (!k) {
    g.font = Math.round(sz * d * 0.82) + "px serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(e, n / 2, n / 2 + n * 0.04);
  } else {
    g.drawImage(spr(e, sz), 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = k == "w" ? "#fff" : "rgba(8,4,8,.95)";
    g.fillRect(0, 0, n, n);
  }
  return (S[key] = c);
}
function rrect(z, x, y, w, h, r) {
  z.beginPath();
  z.moveTo(x + r, y);
  z.arcTo(x + w, y, x + w, y + h, r);
  z.arcTo(x + w, y + h, x, y + h, r);
  z.arcTo(x, y + h, x, y, r);
  z.arcTo(x, y, x + w, y, r);
  z.closePath();
}
const cshd = (z, a, c, w) => cel(z, a, c + 1, w, w * 0.34, "rgba(0,0,0,.34)");
const PRP = {
  f: [
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.75);
      z.fillStyle = "#2a1c12";
      z.fillRect(a - s * 0.1, c - s * 0.4, s * 0.2, s * 0.45);
      [
        [0.55, 2.7, 1.8],
        [0.78, 2.1, 1.1],
        [1, 1.5, 0.4],
      ].forEach(([w, ap, ba], j) => {
        cpoly(
          z,
          [
            [a, c - s * ap],
            [a - s * w, c - s * ba],
            [a, c - s * ba],
          ],
          ["#2d6b3e", "#275c35", "#214e2d"][j],
        );
        cpoly(
          z,
          [
            [a, c - s * ap],
            [a + s * w, c - s * ba],
            [a, c - s * ba],
          ],
          ["#1f4a2c", "#1b4026", "#173621"][j],
        );
      });
    },
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.6);
      z.lineCap = "round";
      z.strokeStyle = "#3a2a1c";
      z.lineWidth = s * 0.26;
      z.beginPath();
      z.moveTo(a, c);
      z.quadraticCurveTo(a - s * 0.15, c - s * 0.8, a + s * 0.05, c - s * 1.7);
      z.stroke();
      z.lineWidth = s * 0.12;
      z.beginPath();
      z.moveTo(a, c - s);
      z.quadraticCurveTo(a - s * 0.5, c - s * 1.2, a - s * 0.75, c - s * 1.7);
      z.moveTo(a + s * 0.03, c - s * 1.35);
      z.quadraticCurveTo(a + s * 0.4, c - s * 1.5, a + s * 0.6, c - s * 2);
      z.moveTo(a, c - s * 0.6);
      z.lineTo(a + s * 0.5, c - s * 0.95);
      z.stroke();
      z.strokeStyle = "#5a4630";
      z.lineWidth = s * 0.05;
      z.beginPath();
      z.moveTo(a - s * 0.03, c);
      z.quadraticCurveTo(a - s * 0.18, c - s * 0.8, a, c - s * 1.6);
      z.stroke();
    },
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.85);
      cpoly(
        z,
        [
          [a - s * 0.8, c],
          [a - s * 0.7, c - s * 0.55],
          [a - s * 0.2, c - s * 0.95],
          [a + s * 0.4, c - s * 0.85],
          [a + s * 0.8, c - s * 0.4],
          [a + s * 0.75, c],
        ],
        "#4c514d",
      );
      cpoly(
        z,
        [
          [a - s * 0.7, c - s * 0.55],
          [a - s * 0.2, c - s * 0.95],
          [a + s * 0.1, c - s * 0.5],
          [a - s * 0.35, c - s * 0.15],
        ],
        "#6d756e",
      );
      cpoly(
        z,
        [
          [a - s * 0.2, c - s * 0.95],
          [a + s * 0.4, c - s * 0.85],
          [a + s * 0.8, c - s * 0.4],
          [a + s * 0.3, c - s * 0.55],
          [a + s * 0.1, c - s * 0.5],
        ],
        "#3a3f3c",
      );
      cel(z, a - s * 0.2, c - s * 0.8, s * 0.4, s * 0.16, "#436b3a", -0.2);
    },
  ],
  m: [
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.9);
      const h = s * 2.3,
        w = s * 0.85;
      cpoly(
        z,
        [
          [a, c - h],
          [a - w * 0.55, c - h * 0.55],
          [a - w, c],
          [a + w, c],
          [a + w * 0.5, c - h * 0.58],
        ],
        "#45454f",
      );
      cpoly(
        z,
        [
          [a, c - h],
          [a - w * 0.55, c - h * 0.55],
          [a - w, c],
          [a + w * 0.1, c],
        ],
        "#7a7a8e",
      );
      cpoly(
        z,
        [
          [a, c - h],
          [a + w * 0.5, c - h * 0.58],
          [a + w, c],
          [a + w * 0.1, c],
        ],
        "#2f2f3a",
      );
      cpoly(
        z,
        [
          [a, c - h],
          [a - w * 0.3, c - h * 0.72],
          [a - w * 0.1, c - h * 0.78],
          [a, c - h * 0.64],
          [a + w * 0.15, c - h * 0.76],
          [a + w * 0.28, c - h * 0.7],
        ],
        "#eef1f7",
      );
    },
    (z, a, c, s) => {
      cshd(z, a, c, s);
      [
        [-0.35, 0, 0.7],
        [0.45, 0.1, 0.5],
      ].forEach(([dx, dy, k]) => {
        const x = a + dx * s,
          y = c + dy * s;
        cpoly(
          z,
          [
            [x - s * k, y],
            [x - s * k * 0.8, y - s * k * 0.8],
            [x, y - s * k * 1.15],
            [x + s * k * 0.9, y - s * k * 0.7],
            [x + s * k, y],
          ],
          "#555563",
        );
        cpoly(
          z,
          [
            [x - s * k * 0.8, y - s * k * 0.8],
            [x, y - s * k * 1.15],
            [x + s * k * 0.1, y - s * k * 0.55],
            [x - s * k * 0.4, y - s * k * 0.2],
          ],
          "#80808f",
        );
        cel(
          z,
          x,
          y - s * k * 0.95,
          s * k * 0.4,
          s * k * 0.15,
          "rgba(235,242,255,.85)",
        );
      });
    },
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.8);
      [
        [-0.5, 0.1, 1.5, 0.28],
        [0.1, 0, 2.1, 0.34],
        [0.55, 0.12, 1.2, 0.24],
      ].forEach(([dx, dy, h, w]) => {
        const x = a + dx * s,
          y = c + dy * s;
        cpoly(
          z,
          [
            [x, y - s * h],
            [x - s * w, y - s * h * 0.7],
            [x - s * w, y],
            [x, y + s * 0.08],
          ],
          "rgba(150,200,240,.9)",
        );
        cpoly(
          z,
          [
            [x, y - s * h],
            [x + s * w, y - s * h * 0.7],
            [x + s * w, y],
            [x, y + s * 0.08],
          ],
          "rgba(80,130,190,.95)",
        );
        z.strokeStyle = "rgba(235,247,255,.8)";
        z.lineWidth = 1;
        z.beginPath();
        z.moveTo(x, y - s * h);
        z.lineTo(x, y + s * 0.08);
        z.stroke();
      });
    },
  ],
  v: [
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.7);
      const w = s * 0.5,
        h = s * 0.95;
      cel(z, a, c, w, w * 0.38, "#5a3c20");
      z.fillStyle = "#6b4a2a";
      z.fillRect(a - w, c - h, w * 2, h);
      z.fillStyle = "rgba(0,0,0,.28)";
      z.fillRect(a + w * 0.25, c - h, w * 0.75, h);
      z.fillStyle = "#2a2220";
      z.fillRect(a - w, c - h * 0.78, w * 2, s * 0.1);
      z.fillRect(a - w, c - h * 0.28, w * 2, s * 0.1);
      cel(z, a, c - h, w, w * 0.38, "#8a6338");
      cel(z, a, c - h, w * 0.78, w * 0.28, "#6b4a2a");
    },
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.9);
      const bx = (x, y, w, h, col) => {
        cpoly(
          z,
          [
            [x, y - h],
            [x + w, y - h - w * 0.5],
            [x, y - h - w],
            [x - w, y - h - w * 0.5],
          ],
          mixc(col, "#ffffff", 0.18),
        );
        cpoly(
          z,
          [
            [x - w, y - h - w * 0.5],
            [x, y - h],
            [x, y],
            [x - w, y - w * 0.5],
          ],
          col,
        );
        cpoly(
          z,
          [
            [x, y - h],
            [x + w, y - h - w * 0.5],
            [x + w, y - w * 0.5],
            [x, y],
          ],
          mixc(col, "#000000", 0.3),
        );
        z.strokeStyle = "rgba(30,16,6,.5)";
        z.lineWidth = 1;
        z.beginPath();
        z.moveTo(x - w, y - h * 0.5 - w * 0.5);
        z.lineTo(x, y - h * 0.5);
        z.lineTo(x + w, y - h * 0.5 - w * 0.5);
        z.stroke();
      };
      bx(a - s * 0.1, c, s * 0.55, s * 0.6, "#8a6a3e");
      bx(a + s * 0.15, c - s * 0.88, s * 0.42, s * 0.5, "#7a5a32");
    },
    (z, a, c, s, ts) => {
      cshd(z, a, c, s * 0.5);
      z.fillStyle = "#3a3430";
      z.fillRect(a - s * 0.3, c - s * 0.25, s * 0.6, s * 0.25);
      z.fillRect(a - s * 0.06, c - s * 1.9, s * 0.12, s * 1.7);
      z.fillRect(a - s * 0.28, c - s * 2.15, s * 0.56, s * 0.08);
      const fl = 0.8 + 0.2 * Math.sin(ts / 130 + a),
        g = z.createRadialGradient(
          a,
          c - s * 1.85,
          0,
          a,
          c - s * 1.85,
          s * 1.5,
        );
      g.addColorStop(0, "rgba(255,196,110," + 0.6 * fl + ")");
      g.addColorStop(1, "rgba(255,160,70,0)");
      z.fillStyle = g;
      z.beginPath();
      z.arc(a, c - s * 1.85, s * 1.5, 0, 7);
      z.fill();
      z.fillStyle = "#ffd48a";
      z.fillRect(a - s * 0.14, c - s * 2, s * 0.28, s * 0.3);
      z.strokeStyle = "#2a2420";
      z.lineWidth = 1.2;
      z.strokeRect(a - s * 0.16, c - s * 2.02, s * 0.32, s * 0.34);
    },
  ],
  c: [
    (z, a, c, s) => {
      cshd(z, a, c, s);
      const w = s * 0.8,
        h = s * 1.05;
      cel(z, a, c, w, w * 0.36, "#8a6c20");
      z.fillStyle = "#c9a93d";
      z.fillRect(a - w, c - h, w * 2, h);
      z.fillStyle = "rgba(60,40,0,.3)";
      z.fillRect(a + w * 0.3, c - h, w * 0.7, h);
      z.strokeStyle = "rgba(120,90,20,.55)";
      z.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        z.beginPath();
        z.moveTo(a - w, c - (h * i) / 4);
        z.lineTo(a + w, c - (h * i) / 4);
        z.stroke();
      }
      z.fillStyle = "rgba(70,48,10,.7)";
      z.fillRect(a - w * 0.3, c - h, w * 0.1, h);
      z.fillRect(a + w * 0.2, c - h, w * 0.1, h);
      cel(z, a, c - h, w, w * 0.36, "#dcc060");
      z.strokeStyle = "rgba(150,110,30,.6)";
      for (let k = 1; k < 4; k++) {
        z.beginPath();
        z.ellipse(a, c - h, (w * k) / 4.2, (w * 0.36 * k) / 4.2, 0, 0, 7);
        z.stroke();
      }
    },
    (z, a, c, s) => {
      const r = th / tw,
        p1 = [a - s * 0.85, c - s * 0.85 * r],
        p2 = [a + s * 0.85, c + s * 0.85 * r];
      cshd(z, a, c, s * 0.9);
      z.lineCap = "round";
      [p1, p2].forEach(([x, y]) => {
        z.fillStyle = "#6b4f30";
        z.fillRect(x - s * 0.09, y - s * 1.1, s * 0.18, s * 1.1);
        z.fillStyle = "#a07c4c";
        z.fillRect(x - s * 0.09, y - s * 1.1, s * 0.07, s * 1.1);
      });
      [0.4, 0.8].forEach((h) => {
        z.strokeStyle = "#7e5e3a";
        z.lineWidth = s * 0.13;
        z.beginPath();
        z.moveTo(p1[0], p1[1] - s * h);
        z.lineTo(p2[0], p2[1] - s * h);
        z.stroke();
        z.strokeStyle = "rgba(230,190,130,.5)";
        z.lineWidth = 1;
        z.beginPath();
        z.moveTo(p1[0], p1[1] - s * h - 2);
        z.lineTo(p2[0], p2[1] - s * h - 2);
        z.stroke();
      });
    },
    (z, a, c, s) => {
      cshd(z, a, c, s * 0.85);
      [
        [-0.38, 0.08, -0.22],
        [0.38, 0.08, 0.22],
        [0, -0.12, 0],
      ].forEach(([dx, dy, lean], i) => {
        const x = a + dx * s,
          y = c + dy * s,
          tx = x + lean * s * 0.7,
          ty = y - s * 1.15;
        z.fillStyle = ["#b89232", "#c9a43c", "#d6b248"][i];
        z.beginPath();
        z.moveTo(x - s * 0.1, y);
        z.lineTo(tx - s * 0.3, ty + s * 0.12);
        z.lineTo(tx + s * 0.3, ty + s * 0.12);
        z.lineTo(x + s * 0.1, y);
        z.closePath();
        z.fill();
        z.strokeStyle = "rgba(240,214,110,.6)";
        z.lineWidth = 1;
        for (let k = -2; k <= 2; k++) {
          z.beginPath();
          z.moveTo(x + k * s * 0.03, y);
          z.lineTo(tx + k * s * 0.12, ty + s * 0.12);
          z.stroke();
        }
        for (let k = -2; k <= 2; k++)
          cel(
            z,
            tx + k * s * 0.12,
            ty + s * 0.1 - Math.abs(k) * 1.2,
            1.6,
            3,
            "#e8cc60",
            k * 0.15,
          );
        z.strokeStyle = "#4a3a1a";
        z.lineWidth = 1.6;
        z.beginPath();
        z.moveTo(x - s * 0.1 + lean * s * 0.28 - s * 0.03, y - s * 0.45);
        z.lineTo(x + s * 0.1 + lean * s * 0.28 + s * 0.03, y - s * 0.45);
        z.stroke();
      });
    },
  ],
};
const PH = {
  f: [2.8, 2.3, 1],
  m: [2.4, 1.2, 2.1],
  v: [1, 1.7, 2.3],
  c: [1.1, 1.1, 1.3],
};
PRP.d = [PRP.v[1], PRP.v[0], PRP.c[0]];
PH.d = [1.7, 1, 1.1];
function cprop(z, e, ts, dt) {
  const [a, b] = pj(e.x, e.y),
    c = b + th * 0.5,
    s = tw * 0.5,
    hh = PH[C.b][e.v] * s;
  let t = 1;
  for (const u of [C.pl, ...C.en, ...(C.ally || [])]) {
    if (u.hp <= 0 && !(u.dt && ts - u.dt < 700)) continue;
    if (u.vx + u.vy >= e.x + e.y) continue;
    const [ua, ub] = pj(u.vx, u.vy),
      ug = ub + th * 0.5,
      sz = tw * 0.95 * (u.s || 1);
    if (
      Math.abs(ua - a) < s * 0.9 + sz * 0.4 &&
      ug > c - hh &&
      ug - sz * 1.05 < c + 2
    ) {
      t = 0.3;
      break;
    }
  }
  let al = C.oa.has(e.k) ? C.oa.get(e.k) : 1;
  al += (t - al) * Math.min(1, dt * 12);
  C.oa.set(e.k, al);
  z.globalAlpha = al;
  PRP[C.b][e.v](z, a, c, s, ts);
  z.globalAlpha = 1;
  z.strokeStyle = "rgba(12,8,9,.92)";
  z.lineWidth = Math.max(2, tw * 0.035);
  z.lineJoin = "round";
  z.beginPath();
  z.moveTo(a, b);
  z.lineTo(a + tw * 0.5, b + th * 0.5);
  z.lineTo(a, b + th);
  z.lineTo(a - tw * 0.5, b + th * 0.5);
  z.closePath();
  z.stroke();
  z.strokeStyle = "rgba(218,180,112,.35)";
  z.lineWidth = 1;
  z.stroke();
}
function cmv(u, dt) {
  const sp = u.wp && u.wp.length,
    tx = sp ? u.wp[0][0] : u.x,
    ty = sp ? u.wp[0][1] : u.y,
    dx = tx - u.vx,
    dy = ty - u.vy,
    d = Math.hypot(dx, dy);
  if (sp) {
    const s = 6.5 * dt;
    if (d <= s) {
      u.vx = tx;
      u.vy = ty;
      u.wp.shift();
    } else {
      u.vx += (dx / d) * s;
      u.vy += (dy / d) * s;
    }
  } else {
    const k = 1 - Math.exp(-dt * 16);
    u.vx += dx * k;
    u.vy += dy * k;
    if (d < 0.01) {
      u.vx = u.x;
      u.vy = u.y;
    }
  }
  u.mv = Math.min(1, d);
}
function cwisp(z, x, y, sz, ts, bo) {
  const f = 1 + 0.08 * Math.sin(ts / 90) + 0.05 * Math.sin(ts / 37),
    r = sz * 0.62 * f * bo,
    g = z.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "rgba(225,255,250,.95)");
  g.addColorStop(0.22, "rgba(106,232,216,.7)");
  g.addColorStop(1, "rgba(40,130,160,0)");
  z.fillStyle = g;
  z.beginPath();
  z.arc(x, y, r, 0, 7);
  z.fill();
  z.fillStyle = "rgba(215,255,250,.92)";
  z.beginPath();
  z.moveTo(x - sz * 0.13, y + sz * 0.04);
  z.quadraticCurveTo(
    x - sz * 0.02,
    y - sz * (0.55 + 0.08 * Math.sin(ts / 70)),
    x,
    y - sz * (0.62 + 0.1 * Math.sin(ts / 55)),
  );
  z.quadraticCurveTo(x + sz * 0.04, y - sz * 0.3, x + sz * 0.13, y + sz * 0.04);
  z.quadraticCurveTo(x, y + sz * 0.2, x - sz * 0.13, y + sz * 0.04);
  z.fill();
  cel(z, x - sz * 0.05, y, 1.6, 2.3, "#0a3a40");
  cel(z, x + sz * 0.05, y, 1.6, 2.3, "#0a3a40");
}
function cscare(z, x, y, sz, ts, bo) {
  const f = Math.sin(ts / 90),
    g = z.createRadialGradient(
      x,
      y - sz * 0.55,
      0,
      x,
      y - sz * 0.55,
      sz * 0.85,
    );
  g.addColorStop(0, "rgba(255,140,40," + 0.3 * bo + ")");
  g.addColorStop(1, "rgba(255,100,20,0)");
  z.fillStyle = g;
  z.beginPath();
  z.arc(x, y - sz * 0.55, sz * 0.85, 0, 7);
  z.fill();
  z.lineCap = "round";
  z.strokeStyle = "#6a4a2a";
  z.lineWidth = sz * 0.09;
  z.beginPath();
  z.moveTo(x, y + sz * 0.02);
  z.lineTo(x, y - sz * 0.92);
  z.stroke();
  z.lineWidth = sz * 0.07;
  z.beginPath();
  z.moveTo(x - sz * 0.5, y - sz * 0.6);
  z.lineTo(x + sz * 0.5, y - sz * 0.64);
  z.stroke();
  cpoly(
    z,
    [
      [x - sz * 0.28, y - sz * 0.62],
      [x + sz * 0.28, y - sz * 0.64],
      [x + sz * 0.2, y - sz * 0.18],
      [x - sz * 0.2, y - sz * 0.2],
    ],
    "#7a6040",
  );
  cpoly(
    z,
    [
      [x - sz * 0.2, y - sz * 0.2],
      [x - sz * 0.12, y - sz * 0.02],
      [x, y - sz * 0.16],
      [x + sz * 0.1, y - sz * 0.03],
      [x + sz * 0.2, y - sz * 0.18],
    ],
    "#5a4630",
  );
  cel(z, x, y - sz * 0.8, sz * 0.17, sz * 0.18, "#cdb98c");
  cpoly(
    z,
    [
      [x - sz * 0.26, y - sz * 0.9],
      [x, y - sz * 1.12],
      [x + sz * 0.26, y - sz * 0.9],
    ],
    "#2d2418",
  );
  cel(z, x, y - sz * 0.9, sz * 0.34, sz * 0.055, "#2d2418");
  cel(z, x - sz * 0.06, y - sz * 0.8, sz * 0.03, sz * 0.04, "#ffa030");
  cel(z, x + sz * 0.06, y - sz * 0.8, sz * 0.03, sz * 0.04, "#ffa030");
  z.strokeStyle = "#3a2a18";
  z.lineWidth = 1;
  z.beginPath();
  z.moveTo(x - sz * 0.07, y - sz * 0.72);
  z.lineTo(x + sz * 0.07, y - sz * 0.72);
  z.stroke();
  [
    [-0.5, -0.62],
    [0.5, -0.66],
    [0, -1.1],
  ].forEach(([dx, dy], i) => {
    const fx = x + dx * sz,
      fy = y + dy * sz,
      h = sz * (0.22 + 0.06 * Math.sin(ts / 80 + i * 2)),
      w = sz * 0.07,
      gg = z.createLinearGradient(0, fy - h, 0, fy);
    gg.addColorStop(0, "rgba(255,230,120,.95)");
    gg.addColorStop(0.5, "rgba(255,140,40,.9)");
    gg.addColorStop(1, "rgba(200,50,20,0)");
    z.fillStyle = gg;
    z.beginPath();
    z.moveTo(fx - w, fy);
    z.quadraticCurveTo(fx - w * 0.6, fy - h * 0.6, fx + f * sz * 0.02, fy - h);
    z.quadraticCurveTo(fx + w * 0.6, fy - h * 0.5, fx + w, fy);
    z.closePath();
    z.fill();
  });
}
function chpb(z, u, x, y, dt, al) {
  const w = tw * (u.bs ? 1.1 : 0.64),
    h = u.bs ? 8 : 6,
    f = Math.max(0, u.hp / u.hpm);
  u.gh =
    u.gh == null
      ? u.hp
      : u.gh > u.hp
        ? Math.max(u.hp, u.gh - u.hpm * 0.55 * dt)
        : u.hp;
  const g = Math.max(0, u.gh / u.hpm);
  z.save();
  z.globalAlpha = al;
  rrect(z, x - w / 2, y, w, h, 3);
  z.fillStyle = "rgba(8,5,9,.88)";
  z.fill();
  if (g > f) {
    rrect(z, x - w / 2 + 1, y + 1, (w - 2) * g, h - 2, 2);
    z.fillStyle = "rgba(255,236,200,.85)";
    z.fill();
  }
  rrect(z, x - w / 2 + 1, y + 1, Math.max(0, (w - 2) * f), h - 2, 2);
  z.fillStyle = u.p
    ? f > 0.5
      ? "#6fae4a"
      : f > 0.25
        ? "#d9a441"
        : "#c0392b"
    : "#c0392b";
  z.fill();
  z.lineWidth = 1;
  rrect(z, x - w / 2, y, w, h, 3);
  z.strokeStyle = "rgba(255,255,255,.22)";
  z.stroke();
  const bx = x - w / 2 - 1,
    by = y + h / 2,
    hi = !u.p && u.lv - P.lv >= 5;
  z.beginPath();
  z.arc(bx, by, 8, 0, 7);
  z.fillStyle = hi ? "#2a0f3a" : "#1a1013";
  z.fill();
  z.lineWidth = 1.5;
  z.strokeStyle = u.p ? "#d9b46a" : hi ? "#d070ff" : "#c0392b";
  z.stroke();
  z.fillStyle = hi ? "#f0d8ff" : "#f3e3c3";
  z.font = "700 9px Cinzel,Georgia,serif";
  z.textAlign = "center";
  z.textBaseline = "middle";
  z.fillText(u.lv, bx, by + 0.5);
  if (u.bs) {
    z.font = "700 10px Cinzel,Georgia,serif";
    z.lineWidth = 3;
    z.strokeStyle = "rgba(0,0,0,.85)";
    z.strokeText(u.n, x, y - 8);
    z.fillStyle = "#ffd890";
    z.fillText(u.n, x, y - 8);
  }
  z.restore();
}
function cunit(z, u, ts, dt) {
  const hero = !!u.p,
    sz = tw * 0.95 * (u.s || 1),
    [a, b] = pj(u.vx, u.vy),
    gy = b + th * 0.5;
  let al = 1,
    sc = 1,
    ox2 = 0,
    oy2 = 0;
  if (u.sp) {
    const p = (ts - u.sp) / 430;
    if (p < 0) return;
    if (!u.sf) {
      u.sf = 1;
      cdust(a, gy, "#a89c84", 9);
      C.fx.push({
        k: "ring",
        t: ts,
        d: 520,
        x: a,
        y: gy,
        col: hero ? "#d9b46a" : u.au,
      });
    }
    sc = Math.max(0.01, ebk(p));
    al = Math.min(1, p * 2.5);
  }
  if (u.dt) {
    const p = (ts - u.dt) / 650;
    al *= Math.max(0, 1 - p);
    sc *= 1 - 0.22 * p;
    oy2 += 9 * p;
  }
  if (u.lg) {
    const p = (ts - u.lg.t) / u.lg.d;
    if (p >= 1) u.lg = null;
    else {
      const k = Math.sin(Math.PI * p);
      ox2 += u.lg.dx * k;
      oy2 += u.lg.dy * k;
    }
  }
  if (u.kb) {
    const p = (ts - u.kb.t) / 280;
    if (p >= 1) u.kb = null;
    else {
      const k = Math.sin(Math.PI * Math.min(1, p * 1.5)) * (1 - p * 0.4);
      ox2 += u.kb.dx * k;
      oy2 += u.kb.dy * k;
    }
  }
  const ph = u.vx * 1.7 + u.vy * 1.1,
    bob = Math.sin(ts / 360 + ph) * 0.028,
    hop = u.mv > 0.04 ? -Math.abs(Math.sin(ts / 62)) * tw * 0.1 : 0,
    lift = u.fl ? tw * 0.2 + Math.sin(ts / 240 + ph) * tw * 0.035 : 0,
    x0 = a + ox2,
    y0 = gy + oy2,
    sp = C.sel != null ? heroSpells()[C.sel] : null,
    tg = !hero && sp && u.hp > 0 && inRng(sp, u),
    pu = 0.5 + 0.5 * Math.sin(ts / 200);
  z.save();
  z.globalAlpha = al;
  const k0 = 1 - (lift / tw) * 0.5;
  z.fillStyle = "rgba(0,0,0,.4)";
  z.beginPath();
  z.ellipse(a, gy + 1, tw * 0.3 * sc * k0, th * 0.3 * sc * k0, 0, 0, 7);
  z.fill();
  if (u.st && u.st.length) {
    const pu = 0.5 + 0.5 * Math.sin(ts / 180),
      ice = u.st.some((v) =>
        ["slow", "root", "stun", "arm", "frost", "freeze"].includes(v.k),
      ),
      fire = u.st.some((v) => ["brn", "fireskin", "berserk"].includes(v.k)),
      light = u.st.some((v) => ["shield", "sanctuary", "warcry"].includes(v.k)),
      red = u.st.some((v) => v.k == "berserk");
    z.save();
    z.translate(x0, y0 - lift + hop);
    z.globalAlpha = al * (0.45 + 0.2 * pu);
    z.lineWidth = Math.max(1.2, tw * 0.025);
    z.strokeStyle = ice
      ? "#a9ecff"
      : fire
        ? "#ff7a32"
        : light
          ? "#ffe89a"
          : red
            ? "#d34a42"
            : "#d9b46a";
    z.beginPath();
    z.ellipse(0, -tw * 0.55, tw * (0.46 + 0.05 * pu), tw * 0.68, 0, 0, 7);
    z.stroke();
    z.globalAlpha = al * 0.22;
    z.fillStyle = ice
      ? "#a9ecff"
      : fire
        ? "#ff7a32"
        : light
          ? "#ffe89a"
          : "#d34a42";
    z.beginPath();
    z.ellipse(0, -tw * 0.45, tw * 0.5, tw * 0.65, 0, 0, 7);
    z.fill();
    z.restore();
  }
  const rc = hero ? "#d9b46a" : u.ally ? u.au : tg ? "#ff5a46" : u.au,
    rx = tw * (0.36 + (tg ? 0.04 * pu : 0)) * sc,
    ry = th * (0.36 + (tg ? 0.04 * pu : 0)) * sc,
    g = z.createRadialGradient(a, gy, rx * 0.2, a, gy, rx);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, rc);
  z.globalAlpha = al * (tg ? 0.55 : 0.28);
  z.fillStyle = g;
  z.beginPath();
  z.ellipse(a, gy, rx, ry, 0, 0, 7);
  z.fill();
  z.globalAlpha = al * (C.act == u || tg ? 1 : 0.75);
  z.strokeStyle = rc;
  z.lineWidth = C.act == u || tg ? 2.4 : 1.5;
  z.beginPath();
  z.ellipse(a, gy, rx, ry, 0, 0, 7);
  z.stroke();
  z.globalAlpha = al;
  z.translate(x0, y0 - lift + hop);
  z.scale(sc * (1 - bob), sc * (1 + bob * 1.5));
  u.tp = artUnit(z, u, sz, ts, ph);
  if (u.tp) {
  } else if (u.dr == "wisp")
    cwisp(
      z,
      0,
      -sz * 0.45,
      sz,
      ts,
      u.ht && ts - u.ht < 220 ? 1 + (1 - (ts - u.ht) / 220) : 1,
    );
  else if (u.dr == "scare")
    cscare(
      z,
      0,
      0,
      sz,
      ts,
      u.ht && ts - u.ht < 220 ? 1 + (1 - (ts - u.ht) / 220) : 1,
    );
  else {
    const S = spr(u.e, sz),
      s2 = S.width / CBT.d,
      yy = -sz * 0.42 - s2 / 2,
      K = spr(u.e, sz, "k");
    for (const [a_, b_] of [
      [-1.5, 0],
      [1.5, 0],
      [0, -1.5],
      [0, 1.5],
    ])
      z.drawImage(K, -s2 / 2 + a_, yy + b_, s2, s2);
    z.drawImage(S, -s2 / 2, yy, s2, s2);
    if (u.ht) {
      const f = 1 - (ts - u.ht) / 220;
      if (f > 0) {
        z.globalAlpha = al * Math.min(1, f) * 0.85;
        z.drawImage(spr(u.e, sz, "w"), -s2 / 2, yy, s2, s2);
      }
    }
  }
  z.restore();
  if (u.hp > 0) {
    const by = y0 - lift + hop - (u.tp || sz * 0.98) - 6;
    chpb(z, u, x0, by, dt, al);
    cstat(z, u, x0, by, al);
  }
}
function cstat(z, u, x, y, al) {
  const L = (u.st || []).slice(0, 4);
  if (!L.length) return;
  z.save();
  z.globalAlpha = al;
  z.font = "11px serif";
  z.textAlign = "center";
  z.textBaseline = "middle";
  L.forEach((v, i) =>
    z.fillText(STX[v.k][0], x - (L.length - 1) * 7 + i * 14, y + 16),
  );
  z.restore();
}
function lunge(a, b, d) {
  const [ax, ay] = pj(a.vx, a.vy),
    [bx, by] = pj(b.vx, b.vy),
    vx = bx - ax,
    vy = by - ay,
    n = Math.hypot(vx, vy) || 1,
    m = Math.min(tw * 0.5, n * 0.6);
  a.lg = { t: performance.now(), d, dx: (vx / n) * m, dy: (vy / n) * m };
}
function shoot(a, b, kind, col) {
  const [ax, ay] = pj(a.vx, a.vy),
    [bx, by] = pj(b.vx, b.vy),
    d = Math.min(560, 170 + 48 * dm(a, b)),
    now = performance.now(),
    vx = bx - ax,
    vy = by - ay,
    n = Math.hypot(vx, vy) || 1;
  C.fx.push({
    k: "proj",
    t: now,
    d: kind == "vine" ? d * 1.7 : d,
    x0: ax,
    y0: ay + th * 0.5 - cbody(a),
    x1: bx,
    y1: by + th * 0.5 - cbody(b),
    kind,
    col,
  });
  a.lg = {
    t: now,
    d: 240,
    dx: (-vx / n) * tw * 0.12,
    dy: (-vy / n) * tw * 0.12,
  };
  return kind == "vine" ? d * 0.85 : d;
}
/* Effets visuels des spécialisations. Cette fonction ne calcule ni dégâts, ni PA, ni statuts :
   elle transforme uniquement l'identifiant d'une capacité déjà jouée en une séquence Canvas. */
function fxAbility(s, from, to) {
  if (!C || !s) return;
  const point = (u) => pj(u.vx != null ? u.vx : u.x, u.vy != null ? u.vy : u.y),
    now = performance.now(),
    pa = from ? point(from) : pj(C.pl.vx, C.pl.vy),
    ta = to ? point(to) : pa;
  const id = s.id,
    fx = (k, d, extra = {}) =>
      C.fx.push({
        k,
        t: now,
        d,
        x: ta[0],
        y: ta[1] + th * 0.5 - cbody(to || C.pl),
        ...extra,
      });
  if (
    id == "frost_arrow" ||
    id == "fire_arrow" ||
    id == "explosive_arrow" ||
    id == "holy_strike" ||
    id == "brutal_strike" ||
    id == "guard_break" ||
    id == "chain_strike"
  ) {
    const cold = id == "frost_arrow",
      fire = id == "fire_arrow" || id == "explosive_arrow",
      holy = id == "holy_strike";
    const kind = cold
      ? "ice_arrow"
      : fire
        ? id == "explosive_arrow"
          ? "fire_burst_arrow"
          : "fire_arrow"
        : holy
          ? "holy_arrow"
          : id == "chain_strike"
            ? "chain_slash"
            : "weapon";
    const col = cold
      ? "#a9ecff"
      : fire
        ? "#ff9a45"
        : holy
          ? "#ffe89a"
          : "#d9b46a";
    C.fx.push({
      k: "proj",
      t: now,
      d: id == "explosive_arrow" ? 520 : 380,
      x0: pa[0],
      y0: pa[1] + th * 0.5 - cbody(from || C.pl),
      x1: ta[0],
      y1: ta[1] + th * 0.5 - cbody(to || C.pl),
      kind,
      col,
    });
    if (id == "chain_strike") {
      for (let i = 0; i < 2; i++)
        C.fx.push({
          k: "slash",
          t: now + i * 100,
          d: 300 - i * 40,
          x: ta[0],
          y: ta[1] + th * 0.5 - cbody(to || C.pl),
          col: "#d9b46a",
          a: Math.PI * (0.15 + i * 0.35),
        });
    }
    if (fire || cold || holy)
      fx(
        fire ? "fireburst" : cold ? "iceburst" : holy ? "holyburst" : "burst",
        fire && id == "explosive_arrow" ? 650 : 520,
        {
          r: tw * (id == "explosive_arrow" ? 0.9 : 0.55),
          ps: Array.from(
            { length: fire || cold ? 18 : 12 },
            () => Math.random() * 6.283,
          ),
          col,
        },
      );
  }
  if (id == "glacial_bind" || id == "crystal_prison") {
    fx(
      id == "crystal_prison" ? "crystal" : "freeze",
      id == "crystal_prison" ? 1100 : 850,
      { r: tw * 0.62, col: "#bcecff" },
    );
  }
  if (P.cls == "m" && spellTarget(s) == "enemy") {
    const palette = { ice: "#a9ecff", fire: "#ff9a45", poison: "#9cdc63", holy: "#ffe89a", steel: "#d9b46a", arcane: "#b99cff" }, col = palette[s.element] || "#b99cff";
    C.fx.push({ k: "proj", t: now, d: 340, x0: pa[0], y0: pa[1] + th * 0.5 - cbody(from || C.pl), x1: ta[0], y1: ta[1] + th * 0.5 - cbody(to || C.pl), kind: s.element == "ice" ? "ice_arrow" : s.element == "fire" ? "fire_arrow" : "orb", col });
    fx(s.element == "ice" ? "iceburst" : s.element == "fire" ? "fireburst" : "burst", 420, { r: tw * 0.42, col, ps: Array.from({ length: 10 }, () => Math.random() * 6.283) });
  }
  if (["binding_glyph", "confinement_circle", "cinder_rift"].includes(id)) {
    const fire = id == "cinder_rift";
    fx(fire ? "embers" : id == "binding_glyph" ? "freeze" : "sanctuary", 1200, {
      r: tw * (fire ? 0.65 : 0.82),
      col: fire ? "#ff7a32" : id == "binding_glyph" ? "#b99cff" : "#d8b8ff",
    });
  }
  if (id == "ice_wall") {
    fx("crystal", 900, { r: tw * 0.78, col: "#bcecff" });
  }
  if (
    id == "snow_storm" ||
    id == "meteor_rain" ||
    id == "fire_burst" ||
    id == "dazzle" ||
    id == "whirlwind" ||
    id == "warcry" ||
    id == "berserker_rage" ||
    id == "sanctuary" ||
    id == "restoring_light" ||
    id == "light_shield" ||
    id == "frost_armor" ||
    id == "fire_skin" ||
    id == "celestial_judgment" ||
    id == "burning_embers"
  ) {
    const spec = {
      snow_storm: ["snowzone", 1300, "#dcecff"],
      meteor_rain: ["meteorzone", 1500, "#ff9145"],
      fire_burst: ["firezone", 850, "#ff7a32"],
      dazzle: ["flash", 650, "#fff1ae"],
      whirlwind: ["shock", 650, "#d9b46a"],
      warcry: ["shock", 850, "#e8b56a"],
      berserker_rage: ["aura", 2200, "#d34a42"],
      berserk: ["aura", 2200, "#d34a42"],
      sanctuary: ["sanctuary", 2200, "#f7df78"],
      restoring_light: ["heal", 1100, "#ffe08a"],
      light_shield: ["aura", 2200, "#f7e58a"],
      frost_armor: ["aura", 2200, "#bcecff"],
      fire_skin: ["aura", 2200, "#ff6a32"],
      celestial_judgment: ["beam", 900, "#fff1ae"],
      burning_embers: ["embers", 1600, "#ff7a32"],
    }[id];
    if (spec)
      fx(spec[0], spec[1], {
        r: tw * (id == "meteor_rain" || id == "fire_burst" ? 1.25 : 0.75),
        col: spec[2],
      });
  }
  if (C.pt.length < 170) {
    const cold = [
      "frost_arrow",
      "glacial_bind",
      "snow_storm",
      "crystal_prison",
      "frost_armor",
      "ice_wall",
    ].includes(id);
    const fire = [
      "fire_arrow",
      "explosive_arrow",
      "fire_burst",
      "burning_embers",
      "fire_skin",
      "meteor_rain",
    ].includes(id);
    const light = [
      "holy_strike",
      "restoring_light",
      "dazzle",
      "light_shield",
      "celestial_judgment",
      "sanctuary",
    ].includes(id);
    for (let i = 0; i < (C.td ? 18 : 14); i++) {
      const an = Math.random() * 6.283,
        dist = Math.random() * tw * 0.55;
      C.pt.push({
        x: ta[0] + Math.cos(an) * dist,
        y: ta[1] + th * 0.5 - cbody(to || C.pl) + Math.sin(an) * dist * 0.45,
        vx: (Math.random() - 0.5) * 28,
        vy: fire ? -45 - Math.random() * 25 : -20 - Math.random() * 18,
        g: fire ? -3 : 24,
        l: 0,
        L: 0.7 + Math.random() * 0.6,
        r: 1.5 + Math.random() * 2.8,
        c: cold ? "#bfefff" : fire ? "#ff9a45" : light ? "#ffe89a" : "#d9b46a",
      });
    }
  }
}
function fxHit(u, cr, col, from) {
  const [a, b] = pj(u.vx, u.vy),
    y = b + th * 0.5 - cbody(u),
    n = cr ? 14 : 8,
    now = performance.now();
  let an = Math.random() * 6.283;
  if (from) {
    const [fx, fy] = pj(from.vx, from.vy);
    an = Math.atan2(b - fy, a - fx);
    u.kb = {
      t: now,
      dx: Math.cos(an) * tw * 0.16,
      dy: Math.sin(an) * tw * 0.1,
    };
  }
  C.fx.push({
    k: "burst",
    t: now,
    d: cr ? 520 : 380,
    x: a,
    y,
    col,
    ps: Array.from({ length: n }, () => Math.random() * 6.283),
    r: tw * (cr ? 0.75 : 0.52),
  });
  C.fx.push({ k: "slash", t: now, d: 300, x: a, y, col, a: an + Math.PI });
}
function cdust(x, y, col, n) {
  if (C.pt.length > 180) return;
  for (let i = 0; i < n; i++)
    C.pt.push({
      x: x + (Math.random() - 0.5) * tw * 0.4,
      y: y + (Math.random() - 0.5) * th * 0.3,
      vx: (Math.random() - 0.5) * 40,
      vy: -10 - Math.random() * 26,
      g: 30,
      l: 0,
      L: 0.5 + Math.random() * 0.4,
      r: 2 + Math.random() * 3,
      c: col,
    });
}
function fxDie(u) {
  const [a, b] = pj(u.vx, u.vy),
    gy = b + th * 0.5;
  cdust(a, gy, u.au, 10);
  cdust(a, gy - tw * 0.3, "#8a8478", 8);
  for (let i = 0; i < 8; i++)
    C.pt.push({
      x: a + (Math.random() - 0.5) * tw * 0.4,
      y: gy - tw * 0.3,
      vx: (Math.random() - 0.5) * 20,
      vy: -30 - Math.random() * 30,
      g: -6,
      l: 0,
      L: 0.9 + Math.random() * 0.5,
      r: 2 + Math.random() * 2,
      c: "rgba(240,235,220,.9)",
    });
}
function fxLevel() {
  const [a, b] = pj(C.pl.vx, C.pl.vy),
    gy = b + th * 0.5,
    now = performance.now();
  for (let i = 0; i < 46; i++)
    C.pt.push({
      x: a + (Math.random() - 0.5) * tw * 0.7,
      y: gy - Math.random() * tw * 0.5,
      vx: (Math.random() - 0.5) * 50,
      vy: -50 - Math.random() * 70,
      g: 30,
      l: 0,
      L: 1 + Math.random() * 0.8,
      r: 2 + Math.random() * 2.4,
      c: i % 3 ? "#ffe08a" : "#fff3c0",
    });
  C.fx.push({ k: "ring", t: now, d: 900, x: a, y: gy, col: "#ffe08a" });
  C.bn = { t: now + 150, x: "Niveau supérieur !", c: "#ffe08a" };
}
const shake = (m) => {
  C.shk = { t: performance.now(), m };
};
function ctl(z, x, y, f, l) {
  dia(z, x, y, 0.92);
  z.fillStyle = f;
  z.fill();
  if (l) {
    z.strokeStyle = l;
    z.lineWidth = 1.4;
    z.stroke();
  }
}
function chll(z, ts) {
  const pu = 0.5 + 0.5 * Math.sin(ts / 280),
    pl = C.pl;
  if (C.tele && C.tele.e.hp > 0) {
    const e = C.tele.e,
      r = C.tele.r;
    for (let y = 0; y < G; y++)
      for (let x = 0; x < G; x++)
        if (
          Math.abs(x - e.x) + Math.abs(y - e.y) <= r &&
          !C.ob.has(x + "," + y)
        )
          ctl(
            z,
            x,
            y,
            "rgba(255,70,30," + (0.2 + 0.14 * pu) + ")",
            "rgba(255,170,90,.85)",
          );
  }
  if (C.thr)
    for (const k of C.thr.keys()) {
      const [x, y] = k.split(",").map(Number);
      ctl(z, x, y, "rgba(235,150,50,.2)", "rgba(255,196,110,.5)");
    }
  if (C.rch)
    for (const [k, dv] of C.rch)
      if (dv > 0) {
        const [x, y] = k.split(",").map(Number);
        ctl(
          z,
          x,
          y,
          "rgba(80,150,240," + (0.22 + 0.07 * pu) + ")",
          "rgba(150,200,255,.62)",
        );
        dia(z, x, y, 0.62);
        z.fillStyle = "rgba(170,215,255,.13)";
        z.fill();
      }
  if (C.sel != null) {
    const s = heroSpells()[C.sel];
    if (spellTarget(s) != "self")
      for (let y = 0; y < G; y++)
        for (let x = 0; x < G; x++) {
          if (spellCellOk(s,x,y))
            ctl(
              z,
              x,
              y,
              "rgba(210,60,55," + (0.17 + 0.05 * pu) + ")",
              "rgba(255,120,105,.45)",
            );
        }
  }
}
function cchips(z) {
  if (C.sel == null) return;
  const s = heroSpells()[C.sel],
    r = dmgR(s),
    tx = r[0] + "–" + r[1];
  if (spellTarget(s) == "self" || spellTarget(s) == "selfarea" || spellTarget(s) == "cell" || spellTarget(s) == "empty" || s.k == "heal") return;
  C.en.forEach((u) => {
    if (u.hp <= 0 || !inRng(s, u)) return;
    const [a, b] = pj(u.vx, u.vy),
      y = b + th * 0.5 - (u.tp || tw * 0.95 * (u.s || 1)) - 28;
    z.save();
    z.font = "700 11px Cinzel,Georgia,serif";
    const w = z.measureText(tx).width + 14;
    rrect(z, a - w / 2, y - 9, w, 18, 9);
    z.fillStyle = "rgba(30,10,12,.92)";
    z.fill();
    z.strokeStyle = "#e0604f";
    z.lineWidth = 1;
    z.stroke();
    z.fillStyle = "#ffe0d0";
    z.textAlign = "center";
    z.textBaseline = "middle";
    z.fillText(tx, a, y + 0.5);
    z.restore();
  });
}
function cfxl(z, ts) {
  C.fx = C.fx.filter((f) => ts - f.t < f.d);
  if (C.wall)
    C.wall.forEach((n, k) => {
      const [x, y] = k.split(",").map(Number),
        [a, b] = pj(x, y),
        q = 0.5 + 0.5 * Math.sin(ts / 180 + x);
      z.save();
      z.globalAlpha = 0.82;
      z.fillStyle = "rgba(150,225,255,.78)";
      cpoly(
        z,
        [
          [a - tw * 0.32, b + th * 0.32],
          [a, b + th * 0.1],
          [a + tw * 0.32, b + th * 0.32],
          [a + tw * 0.28, b - th * 0.26],
          [a, b - th * 0.48],
          [a - tw * 0.28, b - th * 0.26],
        ],
        "#86d5ef",
      );
      z.strokeStyle = "rgba(230,250,255,.95)";
      z.lineWidth = 1.5;
      z.beginPath();
      z.moveTo(a, b - th * 0.48);
      z.lineTo(a, b + th * 0.1);
      z.moveTo(a - tw * 0.28, b - th * 0.26);
      z.lineTo(a, b - th * 0.48);
      z.lineTo(a + tw * 0.28, b - th * 0.26);
      z.stroke();
      z.globalAlpha = 0.25 + 0.25 * q;
      z.fillStyle = "#fff";
      z.beginPath();
      z.arc(a - tw * 0.08, b - th * 0.12, tw * 0.06, 0, 7);
      z.fill();
      z.restore();
    });
  if (!C.td && C.ground)
    C.ground.forEach((n, k) => {
      const [x, y] = k.split(",").map(Number),
        [a, b] = C.td ? tdCenter(x, y) : pj(x, y);
      z.save();
      z.globalAlpha = 0.72;
      z.fillStyle = "rgba(120,56,30,.24)";
      z.beginPath();
      z.ellipse(a, b + th * 0.05, tw * 0.42, th * 0.28, 0, 0, 7);
      z.fill();
      for (let i = 0; i < 4; i++) {
        const xx = a + (i - 1.5) * tw * 0.18,
          yy = b + th * 0.06,
          h = tw * (0.12 + 0.1 * Math.sin(ts / 90 + i));
        z.fillStyle = "rgba(255," + (i % 2 ? 120 : 90) + ",40,.75)";
        z.beginPath();
        z.moveTo(xx - tw * 0.06, yy);
        z.quadraticCurveTo(xx - tw * 0.04, yy - h * 0.6, xx, yy - h);
        z.quadraticCurveTo(xx + tw * 0.05, yy - h * 0.5, xx + tw * 0.06, yy);
        z.fill();
      }
      z.restore();
    });
  if (!C.td && C.fields) C.fields.forEach((f, k) => {
    const [x, y] = k.split(',').map(Number), [a, b] = C.td ? tdCenter(x, y) : pj(x, y),
      col = f.element == 'fire' ? '#ff7838' : f.element == 'ice' ? '#9feaff' : f.element == 'poison' ? '#9cdc63' : f.kind == 'sanctuary' ? '#ffe58c' : '#b99cff';
    z.save(); z.globalAlpha = 0.22 + 0.08 * Math.sin(ts / 240 + x + y); z.fillStyle = col;
    z.beginPath(); z.ellipse(a, b + th * 0.05, tw * 0.4, th * 0.25, 0, 0, 7); z.fill();
    z.globalAlpha = 0.65; z.strokeStyle = col; z.lineWidth = 1.5; z.beginPath(); z.ellipse(a, b + th * 0.05, tw * 0.32, th * 0.2, 0, 0, 7); z.stroke(); z.restore();
  });
  C.fx.forEach((f) => {
    const p = (ts - f.t) / f.d;
    if (f.k == "burst") {
      z.strokeStyle = f.col;
      z.lineWidth = 2;
      z.lineCap = "round";
      z.globalAlpha = 1 - p;
      f.ps.forEach((an) => {
        const r0 = f.r * 0.25 * eo(p),
          r1 = f.r * eo(p);
        z.beginPath();
        z.moveTo(
          f.x + Math.cos(an) * r0,
          f.y + Math.sin(an) * r0 * (C.td ? 1 : 0.7),
        );
        z.lineTo(
          f.x + Math.cos(an) * r1,
          f.y + Math.sin(an) * r1 * (C.td ? 1 : 0.7),
        );
        z.stroke();
      });
      const g = z.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 0.8);
      g.addColorStop(0, "rgba(255,255,255," + 0.6 * (1 - p) + ")");
      g.addColorStop(1, "rgba(255,255,255,0)");
      z.globalAlpha = 1;
      z.fillStyle = g;
      z.beginPath();
      z.arc(f.x, f.y, f.r * 0.8, 0, 7);
      z.fill();
    } else if (f.k == "slash") {
      const q = eo(Math.min(1, p * 2.2));
      z.globalAlpha = 1 - p * p;
      z.lineCap = "round";
      [
        [tw * 0.4, 5, "#fff"],
        [tw * 0.34, 3, f.col],
      ].forEach(([r, w, c]) => {
        z.strokeStyle = c;
        z.lineWidth = w * (1 - p * 0.6);
        z.beginPath();
        z.ellipse(
          f.x,
          f.y,
          r,
          r * (C.td ? 1 : 0.8),
          0,
          f.a - 1.1,
          f.a - 1.1 + 2.2 * q,
        );
        z.stroke();
      });
    } else if (f.k == "ring") {
      z.globalAlpha = (1 - p) * 0.8;
      z.strokeStyle = f.col;
      z.lineWidth = 2;
      z.beginPath();
      z.ellipse(
        f.x,
        f.y,
        tw * (0.2 + 0.6 * eo(p)),
        th * (0.2 + 0.6 * eo(p)),
        0,
        0,
        7,
      );
      z.stroke();
    } else if (
      f.k == "iceburst" ||
      f.k == "fireburst" ||
      f.k == "holyburst" ||
      f.k == "freeze" ||
      f.k == "crystal" ||
      f.k == "flash" ||
      f.k == "shock" ||
      f.k == "aura" ||
      f.k == "heal" ||
      f.k == "beam" ||
      f.k == "sanctuary" ||
      f.k == "snowzone" ||
      f.k == "meteorzone" ||
      f.k == "firezone" ||
      f.k == "embers"
    ) {
      z.save();
      z.globalAlpha = 1 - p;
      const r = f.r || tw * 0.65,
        q = eo(p);
      if (f.k == "freeze" || f.k == "crystal") {
        z.strokeStyle = f.col || "#bcecff";
        z.fillStyle = "rgba(170,230,255," + 0.25 * (1 - p) + ")";
        z.lineWidth = Math.max(1.2, tw * 0.018);
        for (let i = 0; i < 8; i++) {
          const an = (i / 8) * 7,
            rr = r * (0.55 + 0.28 * Math.sin(i * 2.1 + p * 5));
          const x = f.x + Math.cos(an) * rr * 0.62,
            y = f.y + Math.sin(an) * rr * 0.42 - th * 0.28 * (0.2 + q * 0.8);
          z.beginPath();
          z.moveTo(x, y - r * 0.18 * q);
          z.lineTo(x + r * 0.1, y + r * 0.1);
          z.lineTo(x - r * 0.1, y + r * 0.1);
          z.closePath();
          z.fill();
          z.stroke();
        }
        if (f.k == "crystal")
          z.strokeRect(f.x - r * 0.42, f.y - r * 0.38, r * 0.84, r * 0.76);
      } else if (
        f.k == "snowzone" ||
        f.k == "firezone" ||
        f.k == "meteorzone" ||
        f.k == "embers"
      ) {
        z.strokeStyle = f.col || "#fff";
        z.lineWidth = Math.max(1, tw * 0.018);
        z.beginPath();
        z.ellipse(
          f.x,
          f.y,
          r * (0.8 + 0.15 * q),
          r * (0.35 + 0.08 * q),
          0,
          0,
          7,
        );
        z.stroke();
        for (let i = 0; i < 18; i++) {
          const an = i * 2.399 + p * 2.1,
            dist = r * (0.12 + 0.75 * (((i * 37) % 100) / 100));
          const x = f.x + Math.cos(an) * dist,
            y = f.y + Math.sin(an) * dist * 0.42;
          if (f.k == "snowzone" || f.k == "meteorzone")
            cel(
              z,
              x,
              y,
              1.8 + 2 * (1 - p),
              1.8 + 2 * (1 - p),
              f.k == "snowzone" ? "#eaf7ff" : "#ffad4a",
            );
          else {
            const h = tw * (0.12 + 0.18 * (1 - p));
            z.fillStyle =
              "rgba(255," +
              (f.k == "embers" ? 90 : 140) +
              ",40," +
              0.55 * (1 - p) +
              ")";
            z.beginPath();
            z.moveTo(x, y);
            z.quadraticCurveTo(
              x - tw * 0.08,
              y - h * 0.5,
              x + Math.sin(an * 3) * tw * 0.04,
              y - h,
            );
            z.quadraticCurveTo(x + tw * 0.08, y - h * 0.5, x, y);
            z.fill();
          }
        }
      } else if (f.k == "flash") {
        z.fillStyle = "rgba(255,246,188," + 0.7 * (1 - p) + ")";
        z.beginPath();
        z.arc(f.x, f.y, r * (0.3 + q * 1.2), 0, 7);
        z.fill();
        z.strokeStyle = "#fff7b7";
        z.lineWidth = 5 * (1 - p);
        z.beginPath();
        z.arc(f.x, f.y, r * (0.45 + q * 0.7), 0, 7);
        z.stroke();
      } else if (f.k == "beam") {
        z.fillStyle = "rgba(255,241,174," + 0.28 * (1 - p) + ")";
        z.fillRect(f.x - r * 0.18, f.y - r * 1.8, r * 0.36, r * 2.2);
        z.strokeStyle = "#fff0a0";
        z.lineWidth = 3 * (1 - p);
        z.beginPath();
        z.moveTo(f.x - r * 0.12, f.y - r * 1.8);
        z.lineTo(f.x - r * 0.36, f.y);
        z.moveTo(f.x + r * 0.12, f.y - r * 1.8);
        z.lineTo(f.x + r * 0.36, f.y);
        z.stroke();
      } else if (f.k == "sanctuary") {
        z.strokeStyle = "rgba(255,226,122," + 0.8 * (1 - p) + ")";
        z.lineWidth = 2;
        for (let i = 0; i < 2; i++) {
          z.beginPath();
          z.ellipse(
            f.x,
            f.y,
            r * (0.8 + i * 0.12),
            r * 0.38 * (0.8 + i * 0.12),
            p * 6.28 + i * 0.4,
            0,
            7,
          );
          z.stroke();
        }
        for (let i = 0; i < 8; i++) {
          const an = (i / 8) * 7 + p * 2.4,
            x = f.x + Math.cos(an) * r * 0.68,
            y = f.y + Math.sin(an) * r * 0.32;
          cel(z, x, y, 2.2, 2.2, "#ffe58a");
        }
      } else if (
        f.k == "shock" ||
        f.k == "aura" ||
        f.k == "heal" ||
        f.k == "iceburst" ||
        f.k == "fireburst" ||
        f.k == "holyburst"
      ) {
        const cold = f.k == "iceburst",
          fire = f.k == "fireburst",
          holy = f.k == "holyburst";
        z.strokeStyle = f.col || "#fff";
        z.lineWidth = Math.max(1.2, tw * 0.018);
        z.beginPath();
        z.ellipse(
          f.x,
          f.y,
          r * (0.25 + 0.75 * q),
          r * (0.15 + 0.42 * q),
          0,
          0,
          7,
        );
        z.stroke();
        for (let i = 0; i < (fire || cold ? 14 : 10); i++) {
          const an = (i / 10) * 7 + p * 3,
            dist = r * (0.25 + 0.65 * q);
          const x = f.x + Math.cos(an) * dist,
            y = f.y + Math.sin(an) * dist * 0.55;
          if (fire || cold || holy) cel(z, x, y, 2.2, 2.2, f.col);
        }
      }
      z.restore();
    } else if (f.k == "proj") {
      z.globalAlpha = 1;
      const q = Math.min(1, p),
        x = f.x0 + (f.x1 - f.x0) * q,
        y =
          f.y0 +
          (f.y1 - f.y0) * q -
          Math.sin(Math.PI * q) * tw * (f.kind == "arrow" ? 0.45 : 0.25);
  if (
        f.kind == "ice_arrow" ||
        f.kind == "fire_arrow" ||
        f.kind == "fire_burst_arrow" ||
        f.kind == "holy_arrow" ||
        f.kind == "weapon" ||
        f.kind == "chain_slash" ||
        f.kind == "arrow"
      ) {
        const magic =
            f.kind != "arrow" && f.kind != "weapon" && f.kind != "chain_slash",
          fire = f.kind == "fire_arrow" || f.kind == "fire_burst_arrow",
          cold = f.kind == "ice_arrow",
          q2 = Math.max(0, q - 0.06),
          x2 = f.x0 + (f.x1 - f.x0) * q2,
          y2 = f.y0 + (f.y1 - f.y0) * q2 - Math.sin(Math.PI * q2) * tw * 0.45,
          an = Math.atan2(y - y2, x - x2);
        z.globalAlpha = fire ? 0.52 : cold ? 0.58 : 0.38;
        z.strokeStyle = fire ? "#ff9a45" : cold ? "#a9ecff" : f.col;
        z.lineWidth = fire || cold ? 4 : 2;
        z.beginPath();
        z.moveTo(x, y);
        z.lineTo(x - (x - x2) * 7, y - (y - y2) * 7);
        z.stroke();
        z.globalAlpha = 1;
        z.save();
        z.translate(x, y);
        z.rotate(an);
        z.strokeStyle = f.col;
        z.lineWidth = fire || cold ? 3 : 2;
        z.beginPath();
        z.moveTo(-16, 0);
        z.lineTo(5, 0);
        z.stroke();
        cpoly(
          z,
          [
            [9, 0],
            [3, -3],
            [3, 3],
          ],
          fire ? "#ffb15f" : cold ? "#d9f7ff" : f.col,
        );
        if (fire || cold || magic) {
          for (let i = 0; i < 5; i++) {
            cel(
              z,
              -12 - i * 5,
              Math.sin(ts / 55 + i) * 4,
              i < 2 ? 2.4 : 1.6,
              1.7,
              fire ? "#ff7a32" : cold ? "#a9ecff" : "#ffe89a",
            );
          }
        }
        z.restore();
      } else if (f.kind == "seed") {
        for (let i = 0; i < 3; i++) {
          const qq = Math.max(0, q - i * 0.07);
          cel(
            z,
            f.x0 + (f.x1 - f.x0) * qq,
            f.y0 + (f.y1 - f.y0) * qq - Math.sin(Math.PI * qq) * tw * 0.3,
            3.4 - i * 0.6,
            2.4 - i * 0.4,
            i ? "#8a6a1a" : "#f0c030",
          );
        }
      } else if (f.kind == "vine") {
        const k = q < 0.5 ? q * 2 : 2 - q * 2,
          vx = f.x0 + (f.x1 - f.x0) * k,
          vy = f.y0 + (f.y1 - f.y0) * k;
        z.strokeStyle = "#4a7a30";
        z.lineWidth = 3.5;
        z.lineCap = "round";
        z.beginPath();
        z.moveTo(f.x0, f.y0);
        z.quadraticCurveTo(
          (f.x0 + vx) / 2 + Math.sin(ts / 40) * 6,
          (f.y0 + vy) / 2 - tw * 0.3,
          vx,
          vy,
        );
        z.stroke();
        cel(z, vx, vy, 4, 3, "#a0d070");
      } else {
        const g = z.createRadialGradient(x, y, 0, x, y, tw * 0.3);
        g.addColorStop(0, "rgba(255,255,255,.95)");
        g.addColorStop(0.35, f.col);
        g.addColorStop(1, "rgba(0,0,0,0)");
        z.fillStyle = g;
        z.beginPath();
        z.arc(x, y, tw * 0.3, 0, 7);
        z.fill();
      }
    }
  });
  z.globalAlpha = 1;
}
function cptl(z, dt) {
  C.pt = C.pt.filter((p) => (p.l += dt) < p.L);
  C.pt.forEach((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.g * dt;
    const k = 1 - p.l / p.L;
    z.globalAlpha = k * 0.8;
    z.fillStyle = p.c;
    z.beginPath();
    z.arc(p.x, p.y, p.r * (0.5 + k * 0.5), 0, 7);
    z.fill();
  });
  z.globalAlpha = 1;
}
function caml(z, ts, dt) {
  const W = CBT.W,
    H = CBT.H,
    t = CBP[C.b].amb;
  CBT.am.forEach((p) => {
    if (t == "snow") {
      p.y += (16 + 16 * p.v) * dt;
      p.x += Math.sin(ts / 900 + p.ph) * 12 * dt;
      if (p.y > H) {
        p.y = -4;
        p.x = Math.random() * W;
      }
      z.fillStyle = "rgba(235,242,255," + (0.35 + (0.3 * p.v) / 1.5) + ")";
      z.beginPath();
      z.arc(p.x, p.y, p.r * 0.8, 0, 7);
      z.fill();
    } else if (t == "ash" || (t == "chaff" && p.ph < 3.14)) {
      p.y += (6 + 7 * p.v) * dt;
      p.x += (10 + 8 * p.v) * dt * Math.sin(ts / 1500 + p.ph) + 6 * dt;
      if (p.y > H) {
        p.y = -4;
        p.x = Math.random() * W;
      }
      if (p.x > W) p.x = 0;
      z.fillStyle = "rgba(196,190,170,.32)";
      z.fillRect(p.x, p.y, p.r * 1.3, p.r * 0.9);
    } else if (t == "chaff") {
      p.y -= (3 + 5 * p.v) * dt;
      p.x += (8 + 6 * p.v) * dt + Math.sin(ts / 900 + p.ph) * 6 * dt;
      if (p.y < -4) {
        p.y = H + 4;
        p.x = Math.random() * W;
      }
      if (p.x > W) p.x = 0;
      const f = 0.5 + 0.5 * Math.sin(ts / 400 + p.ph * 3);
      z.globalCompositeOperation = "lighter";
      z.fillStyle = "rgba(255,214,120," + 0.5 * f + ")";
      z.beginPath();
      z.arc(p.x, p.y, p.r * 0.8, 0, 7);
      z.fill();
      z.globalCompositeOperation = "source-over";
    } else if (t == "ember") {
      p.y -= (10 + 12 * p.v) * dt;
      p.x += Math.sin(ts / 700 + p.ph) * 9 * dt;
      if (p.y < -4) {
        p.y = H + 4;
        p.x = Math.random() * W;
      }
      const f = 0.55 + 0.45 * Math.sin(ts / 130 + p.ph * 3);
      z.globalCompositeOperation = "lighter";
      z.fillStyle = "rgba(255,140,60," + 0.55 * f + ")";
      z.beginPath();
      z.arc(p.x, p.y, p.r * 0.9, 0, 7);
      z.fill();
      z.globalCompositeOperation = "source-over";
    } else {
      p.x += Math.cos(ts / 1300 + p.ph) * 13 * dt;
      p.y += Math.sin(ts / 1700 + p.ph * 2) * 9 * dt;
      if (p.x < -10) p.x = W + 10;
      if (p.x > W + 10) p.x = -10;
      if (p.y < 0) p.y = H;
      if (p.y > H) p.y = 0;
      const f = Math.max(0, Math.sin(ts / 600 + p.ph * 2)),
        g = z.createRadialGradient(p.x, p.y, 0, p.x, p.y, 7);
      g.addColorStop(0, "rgba(210,255,150," + 0.8 * f + ")");
      g.addColorStop(1, "rgba(210,255,150,0)");
      z.globalCompositeOperation = "lighter";
      z.fillStyle = g;
      z.beginPath();
      z.arc(p.x, p.y, 7, 0, 7);
      z.fill();
      z.globalCompositeOperation = "source-over";
    }
  });
}
function cftx(z, ts) {
  const displayText = (value) => {
    if (typeof value === "number") return Number.isFinite(value) ? String(Math.round(value)) : String(value);
    return String(value).replace(/(^|[^\d.])(-?\d+\.\d+)(?=$|[^\d.])/g, (_, before, number) => before + Math.round(Number(number)));
  };
  C.fl = C.fl.filter((f) => ts - f.t < 1100);
  C.fl.forEach((f) => {
    const p = (ts - f.t) / 1100,
      [a, b] = pj(f.u.vx, f.u.vy),
      sz = f.o.cr ? tw * 0.62 : tw * 0.48,
      sc = p < 0.14 ? 1 + 0.5 * (1 - p / 0.14) : 1,
      y =
        b +
        th * 0.5 -
        (f.u.tp || tw * 0.95 * (f.u.s || 1)) -
        14 -
        eo(p) * tw * 0.7;
    z.save();
    z.globalAlpha = p > 0.65 ? Math.max(0, 1 - (p - 0.65) / 0.35) : 1;
    z.translate(a, y);
    z.scale(sc, sc);
    z.font = "700 " + Math.round(sz) + "px Cinzel,Georgia,serif";
    z.textAlign = "center";
    z.textBaseline = "middle";
    z.lineWidth = 4;
    z.lineJoin = "round";
    z.strokeStyle = "rgba(10,4,6,.9)";
    const text = displayText(f.x);
    z.strokeText(text, 0, 0);
    z.fillStyle = f.c;
    z.fillText(text, 0, 0);
    if (f.o.cr) {
      z.font = "700 " + Math.round(tw * 0.26) + "px Cinzel,Georgia,serif";
      z.lineWidth = 3;
      z.strokeText("Critique !", 0, -sz * 0.72);
      z.fillStyle = "#fff3c0";
      z.fillText("Critique !", 0, -sz * 0.72);
    }
    z.restore();
  });
}
function cban(z, ts) {
  const b = C.bn;
  if (!b) return;
  const p = (ts - b.t) / 1400;
  if (p < 0) return;
  if (p > 1) {
    C.bn = null;
    return;
  }
  if (b.foes) {
    const W = CBT.W,
      x = Math.max(12, (W - Math.min(W - 24, 340)) / 2),
      w = Math.min(W - 24, 340),
      y = CBT.H * 0.42,
      h = 66,
      a = Math.min(1, Math.sin(Math.PI * p) * 1.4),
      danger = !!b.danger,
      g = z.createLinearGradient(0, y - h / 2, 0, y + h / 2),
      gold = danger ? "#8f392d" : "#765528";
    g.addColorStop(0, "rgba(244,229,193,.98)");
    g.addColorStop(1, "rgba(211,188,144,.98)");
    z.save();
    z.globalAlpha = a;
    z.shadowColor = "rgba(45,29,14,.48)";
    z.shadowBlur = 12;
    z.fillStyle = g;
    z.fillRect(x, y - h / 2, w, h);
    z.shadowBlur = 0;
    z.lineWidth = 1.5;
    z.strokeStyle = gold;
    z.strokeRect(x + 0.5, y - h / 2 + 0.5, w - 1, h - 1);
    z.strokeStyle = "rgba(111,79,41,.48)";
    z.strokeRect(x + 4, y - h / 2 + 4, w - 8, h - 8);
    z.fillStyle = gold;
    z.fillRect(x + 13, y - h / 2 + 9, 16, 1);
    z.fillRect(x + w - 29, y - h / 2 + 9, 16, 1);
    z.textAlign = "center";
    z.textBaseline = "middle";
    z.font = "700 10px Cinzel,Georgia,serif";
    z.fillText(
      b.encounter
        ? danger
          ? "RENCONTRE DANGEREUSE"
          : "RENCONTRE"
        : danger
          ? "MENACE DANGEREUSE"
          : b.x.toLocaleUpperCase(),
      W / 2,
      y - 19,
    );
    const max = w - 24,
      names = b.foes,
      lines = [];
    let line = "";
    z.font = "700 13px Georgia,serif";
    for (const name of names) {
      const next = line ? line + " · " + name : name;
      if (line && z.measureText(next).width > max) {
        lines.push(line);
        line = name;
      } else line = next;
    }
    if (line) lines.push(line);
    const shown = lines.slice(0, 2),
      lh = 14,
      start = y + 7 - ((shown.length - 1) * lh) / 2;
    z.font = "700 13px Georgia,serif";
    z.lineWidth = 2;
    z.strokeStyle = "rgba(255,244,218,.9)";
    z.fillStyle = "#382819";
    shown.forEach((s, i) => {
      const yy = start + i * lh;
      z.strokeText(s, W / 2, yy, max);
      z.fillText(s, W / 2, yy, max);
    });
    z.restore();
    return;
  }
  const W = CBT.W,
    y = CBT.H * 0.42,
    w = W * (0.55 + 0.45 * eo(p * 3));
  z.save();
  z.globalAlpha = Math.min(1, Math.sin(Math.PI * p) * 1.4);
  z.fillStyle = "rgba(8,5,9,.7)";
  z.fillRect(W / 2 - w / 2, y - 24, w, 48);
  z.fillStyle = b.c;
  z.fillRect(W / 2 - w / 2, y - 24, w, 1.5);
  z.fillRect(W / 2 - w / 2, y + 22.5, w, 1.5);
  z.font = "700 26px Cinzel,Georgia,serif";
  z.textAlign = "center";
  z.textBaseline = "middle";
  z.lineWidth = 4;
  z.strokeStyle = "rgba(0,0,0,.8)";
  z.strokeText(b.x, W / 2, y + 1);
  z.fillStyle = b.c;
  z.fillText(b.x, W / 2, y + 1);
  z.restore();
}
function cdraw(ts) {
  if (!C || !C.bg) return;
  if (C.td) return tdDraw(ts);
  const z = cz,
    W = CBT.W,
    H = CBT.H,
    dt = Math.min(0.05, (ts - (CBT.lt || ts)) / 1000);
  CBT.lt = ts;
  let sx = 0,
    sy = 0;
  if (C.shk) {
    const k = 1 - (ts - C.shk.t) / 300;
    if (k > 0) {
      sx = (Math.random() - 0.5) * C.shk.m * k;
      sy = (Math.random() - 0.5) * C.shk.m * k;
    } else C.shk = null;
  }
  z.save();
  z.clearRect(0, 0, W, H);
  z.translate(sx, sy);
  z.drawImage(C.bg, 0, 0, W, H);
  chll(z, ts);
  const E = [];
  C.ob.forEach((v, k) => {
    const [x, y] = k.split(",").map(Number);
    E.push({ o: 1, x, y, v, k, d: x + y });
  });
  [C.pl, ...C.en, ...(C.ally || [])].forEach((u) => {
    if (u.hp > 0 || (u.dt && ts - u.dt < 700)) {
      cmv(u, dt);
      E.push({ u, d: u.vx + u.vy + 0.01 });
    }
  });
  E.sort((p, q) => p.d - q.d).forEach((e) =>
    e.o ? cprop(z, e, ts, dt) : cunit(z, e.u, ts, dt),
  );
  cchips(z);
  cfxl(z, ts);
  cptl(z, dt);
  caml(z, ts, dt);
  cftx(z, ts);
  z.restore();
  z.drawImage(C.vg, 0, 0, W, H);
  if (C.hf) {
    const a = 1 - (ts - C.hf) / 480;
    if (a > 0) {
      const g = z.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(W, H) * 0.25,
        W / 2,
        H / 2,
        Math.max(W, H) * 0.7,
      );
      g.addColorStop(0, "rgba(190,20,20,0)");
      g.addColorStop(1, "rgba(190,20,20," + 0.6 * a + ")");
      z.fillStyle = g;
      z.fillRect(0, 0, W, H);
    } else C.hf = 0;
  }
  cban(z, ts);
}
/* Décors en images (data/sprites.js, ARTD) : dessinés par-dessus l'emplacement d'origine ; tant que l'image n'est pas prête, le dessin d'origine est refait. Les hauteurs PH servent au fondu quand une unité passe derrière. */
/* La cloche est unique dans l'histoire, donc dans l'arène : seule la première case de variante 0 la porte, les autres gardent le tonneau d'origine. */
const artFirst = (a, c, v) => {
  for (const [k, w] of C.ob)
    if (w == v) {
      const [x, y] = k.split(",").map(Number),
        [px, py] = pj(x, y);
      return Math.abs(px - a) < 0.5 && Math.abs(py + th * 0.5 - c) < 0.5;
    }
  return true;
};
[
  ["f", 1, "tree_dead_a", 2.5],
  ["f", 2, "menhir", 1.9],
  ["v", 0, "cloche", 1.2, 1],
  ["v", 1, "ruine", 1.7],
].forEach(([b, i, id, h, uq]) => {
  const old = PRP[b][i];
  PRP[b][i] = (z, a, c, s, ts) => {
    if ((!uq || artFirst(a, c, i)) && artProp(z, id, a, c, s)) return;
    old(z, a, c, s, ts);
  };
  PH[b][i] = h;
});

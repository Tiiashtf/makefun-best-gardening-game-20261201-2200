// crops.js — one job: draw each crop so it is recognisable at every
// growth stage, using canvas paths only (no image files, all original).

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, yBase, height, color, width = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, yBase);
  ctx.quadraticCurveTo(x + 3, yBase - height * 0.6, x, yBase - height);
  ctx.stroke();
}

// Draw one plant. (x, y) is the soil line under the plant, size ~ plot.
// stage: 0 seed, 1 sprout, 2 leafy, 3 mature. t: seconds, for a gentle sway.
export function drawCrop(ctx, crop, stage, x, y, size, t) {
  const sway = Math.sin(t * 1.4 + x * 0.05) * 2;
  if (stage === 0) {
    // A fresh mound with two seed leaves.
    ctx.fillStyle = "#5d4126";
    ctx.beginPath();
    ctx.ellipse(x, y - 2, size * 0.16, size * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, x - 3, y - 4, size * 0.12, -0.7, "#8fbf6a");
    leaf(ctx, x + 3, y - 4, size * 0.12, 0.7, "#8fbf6a");
    return;
  }
  if (stage === 1) {
    stem(ctx, x, y, size * 0.28, "#4d8a3d");
    leaf(ctx, x, y - size * 0.2, size * 0.22, -0.8, crop.leaf);
    leaf(ctx, x, y - size * 0.24, size * 0.22, 0.8, crop.leaf);
    ellipse(ctx, x, y - size * 0.3, size * 0.05, size * 0.05, "#7ed957");
    return;
  }
  if (stage === 2) {
    const h = crop.id === "sunflower" ? size * 0.52 : size * 0.36;
    stem(ctx, x + sway * 0.4, y, h, "#3f7a33", 4);
    for (let i = 0; i < 5; i++) {
      const a = -1.2 + i * 0.6;
      leaf(ctx, x + sway * 0.4, y - h * (0.35 + (i % 3) * 0.22), size * 0.24, a, crop.leaf);
    }
    return;
  }
  // Mature: full plant plus its fruit, drawn by shape.
  const h = crop.id === "sunflower" ? size * 0.62 : crop.id === "pumpkin" ? size * 0.3 : size * 0.42;
  stem(ctx, x + sway * 0.5, y, h, "#2f6b28", 4);
  for (let i = 0; i < 6; i++) {
    const a = -1.3 + i * 0.52;
    leaf(ctx, x + sway * 0.5, y - h * (0.3 + (i % 3) * 0.25), size * 0.26, a, crop.leaf);
  }
  const cx = x + sway * 0.5;
  if (crop.fruitShape === "root") {
    // The root itself pokes out of the soil, ringed by leaves.
    ellipse(ctx, cx - size * 0.12, y - size * 0.06, size * 0.13, size * 0.1, crop.fruit);
    ellipse(ctx, cx + size * 0.12, y - size * 0.05, size * 0.11, size * 0.09, crop.fruit);
    ellipse(ctx, cx, y - size * 0.1, size * 0.14, size * 0.11, crop.fruit);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.ellipse(cx, y - size * 0.08, size * 0.05, size * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.fruitShape === "flower") {
    const fy = y - h - size * 0.06;
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2;
      ellipse(ctx, cx + Math.cos(a) * size * 0.16, fy + Math.sin(a) * size * 0.16, size * 0.09, size * 0.06, crop.fruit);
    }
    ellipse(ctx, cx, fy, size * 0.13, size * 0.13, "#7a4a12");
    ctx.fillStyle = "#5d3608";
    for (let p = 0; p < 7; p++) {
      const a = (p / 7) * Math.PI * 2 + 0.4;
      ellipse(ctx, cx + Math.cos(a) * size * 0.06, fy + Math.sin(a) * size * 0.06, size * 0.018, size * 0.018, "#5d3608");
    }
  } else if (crop.fruitShape === "pod") {
    for (let i = 0; i < 3; i++) {
      const px = cx - size * 0.14 + i * size * 0.14;
      const py = y - h * (0.55 + (i % 2) * 0.25);
      ctx.strokeStyle = crop.fruit;
      ctx.lineWidth = size * 0.07;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px, py - size * 0.08);
      ctx.lineTo(px + size * 0.03, py + size * 0.08);
      ctx.stroke();
    }
  } else {
    // Round fruit and berries hang on the bush.
    const spots = crop.fruitShape === "berry"
      ? [[-0.16, 0.55], [0.14, 0.62], [0, 0.78], [-0.05, 0.45]]
      : [[-0.18, 0.6], [0.16, 0.68], [0.02, 0.82]];
    for (const [dx, dy] of spots) {
      ellipse(ctx, cx + dx * size, y - h * dy, size * 0.11, size * 0.11, crop.fruit);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(cx + dx * size - size * 0.03, y - h * dy - size * 0.03, size * 0.03, size * 0.02, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// A withered plant: grey, drooping, no fruit.
export function drawWithered(ctx, x, y, size, t) {
  ctx.strokeStyle = "#8a7a5a";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 4, y - size * 0.2, x - size * 0.12, y - size * 0.26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 5, y - size * 0.16, x + size * 0.1, y - size * 0.2);
  ctx.stroke();
  ellipse(ctx, x - size * 0.12, y - size * 0.28, size * 0.07, size * 0.04, "#a08a5e");
  ellipse(ctx, x + size * 0.1, y - size * 0.22, size * 0.06, size * 0.035, "#a08a5e");
}

// A snail camping on a plot.
export function drawSnail(ctx, x, y, size, t) {
  const bob = Math.sin(t * 2 + x) * 1.5;
  ctx.fillStyle = "#c9a86a";
  ctx.beginPath();
  ctx.ellipse(x, y - 4 + bob, size * 0.2, size * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#b5763f";
  ctx.beginPath();
  ctx.arc(x, y - size * 0.1 + bob, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#7a4a1e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - size * 0.1 + bob, size * 0.07, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.strokeStyle = "#c9a86a";
  ctx.beginPath();
  ctx.moveTo(x + size * 0.16, y - size * 0.08 + bob);
  ctx.lineTo(x + size * 0.22, y - size * 0.18 + bob);
  ctx.stroke();
}

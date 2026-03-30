/**
 * Avatar generation script using @napi-rs/canvas.
 * Run with: node generate_avatars.js
 * Produces 256×256 RGBA PNG files in assets/images/avatars/.
 */

const { createCanvas } = require("@napi-rs/canvas");
const fs = require("fs");
const path = require("path");

const OUT_DIR = path.join(__dirname, "assets/images/avatars");
const SIZE = 256;

/** Helpers */
function hsl(h, s, l) {
  return `hsl(${h},${s}%,${l}%)`;
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}

// ─── Drawing primitives ────────────────────────────────────────────────────

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fillCircle(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function strokeCircle(ctx, cx, cy, r, color, lw) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function fillEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGradientBg(ctx, topColor, bottomColor) {
  const grad = ctx.createLinearGradient(0, 0, 0, SIZE);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

function drawEye(ctx, cx, cy, r, pupilColor = "#1a1a2e") {
  // White sclera
  fillCircle(ctx, cx, cy, r, "#ffffff");
  // Iris
  fillCircle(ctx, cx, cy + r * 0.1, r * 0.65, pupilColor);
  // Pupil
  fillCircle(ctx, cx, cy + r * 0.1, r * 0.35, "#000");
  // Highlight
  fillCircle(ctx, cx + r * 0.3, cy - r * 0.2, r * 0.22, "rgba(255,255,255,0.9)");
  // Eyelid top
  ctx.strokeStyle = "#333";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI + 0.2, Math.PI * 2 - 0.2);
  ctx.stroke();
}

function drawSmile(ctx, cx, cy, w, h, color = "#333", lw = 3) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.quadraticCurveTo(cx, cy + h, cx + w / 2, cy);
  ctx.stroke();
}

// ─── Individual animals ────────────────────────────────────────────────────

function drawFox(canvas) {
  const ctx = canvas.getContext("2d");
  // Background — deep night gradient
  drawGradientBg(ctx, "#1a1035", "#2d1b69");

  const cx = 128, cy = 128;

  // Body shadow glow
  ctx.shadowColor = "#ff6b35";
  ctx.shadowBlur = 20;

  // Triangular ears (left & right)
  const earBaseY = 75;
  // Left ear — outer orange
  ctx.fillStyle = "#E05C12";
  ctx.beginPath();
  ctx.moveTo(cx - 55, earBaseY + 40);
  ctx.lineTo(cx - 28, earBaseY - 25);
  ctx.lineTo(cx - 5, earBaseY + 30);
  ctx.closePath();
  ctx.fill();
  // Left ear — inner cream
  ctx.fillStyle = "#f5c99b";
  ctx.beginPath();
  ctx.moveTo(cx - 50, earBaseY + 35);
  ctx.lineTo(cx - 29, earBaseY - 15);
  ctx.lineTo(cx - 10, earBaseY + 28);
  ctx.closePath();
  ctx.fill();

  // Right ear — outer
  ctx.fillStyle = "#E05C12";
  ctx.beginPath();
  ctx.moveTo(cx + 55, earBaseY + 40);
  ctx.lineTo(cx + 28, earBaseY - 25);
  ctx.lineTo(cx + 5, earBaseY + 30);
  ctx.closePath();
  ctx.fill();
  // Right ear — inner
  ctx.fillStyle = "#f5c99b";
  ctx.beginPath();
  ctx.moveTo(cx + 50, earBaseY + 35);
  ctx.lineTo(cx + 29, earBaseY - 15);
  ctx.lineTo(cx + 10, earBaseY + 28);
  ctx.closePath();
  ctx.fill();

  ctx.shadowBlur = 0;

  // Face — radial gradient
  const faceGrad = ctx.createRadialGradient(cx, cy - 5, 10, cx, cy, 72);
  faceGrad.addColorStop(0, "#F08030");
  faceGrad.addColorStop(1, "#C04010");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 72, 70, 0, 0, Math.PI * 2);
  ctx.fill();

  // White muzzle patch
  fillEllipse(ctx, cx, cy + 25, 32, 24, "#f5f0e8");

  // Nose — dark triangle
  ctx.fillStyle = "#1a1a2e";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx - 9, cy + 20);
  ctx.lineTo(cx + 9, cy + 20);
  ctx.closePath();
  ctx.fill();
  // Nose highlight
  fillCircle(ctx, cx - 2, cy + 15, 2.5, "rgba(255,255,255,0.5)");

  // Eyes
  drawEye(ctx, cx - 25, cy - 10, 16, "#4a2070");
  drawEye(ctx, cx + 25, cy - 10, 16, "#4a2070");

  // Eyebrows
  ctx.strokeStyle = "#7a3010";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const [sx, ex, bx] of [[cx - 40, cx - 12, cx - 26], [cx + 12, cx + 40, cx + 26]]) {
    ctx.beginPath();
    ctx.moveTo(sx, cy - 30);
    ctx.quadraticCurveTo(bx, cy - 36, ex, cy - 30);
    ctx.stroke();
  }

  // Smile
  drawSmile(ctx, cx, cy + 30, 22, 10, "#7a3010", 3);

  // Face outline
  ctx.strokeStyle = "#9b3000";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 72, 70, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.5;
  for (const [x1, y1, x2, y2] of [
    [cx - 65, cy + 20, cx - 35, cy + 22],
    [cx - 65, cy + 28, cx - 35, cy + 27],
    [cx + 35, cy + 22, cx + 65, cy + 20],
    [cx + 35, cy + 27, cx + 65, cy + 28],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

function drawKoala(canvas) {
  const ctx = canvas.getContext("2d");
  drawGradientBg(ctx, "#1b2838", "#2c3e50");

  const cx = 128, cy = 130;

  // Giant round ears
  for (const ex of [cx - 72, cx + 72]) {
    // Outer ear
    fillCircle(ctx, ex, cy - 55, 40, "#9aa5b1");
    // Inner ear fur
    fillCircle(ctx, ex, cy - 55, 28, "#c8d4dc");
    // Inner ear dark
    fillCircle(ctx, ex, cy - 55, 16, "#b0bec5");
  }

  // Face
  const faceGrad = ctx.createRadialGradient(cx, cy - 5, 5, cx, cy, 75);
  faceGrad.addColorStop(0, "#b0bec5");
  faceGrad.addColorStop(1, "#78909c");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 73, 72, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle — big wide oval (darker)
  fillEllipse(ctx, cx, cy + 22, 40, 28, "#8a9ba8");
  // Muzzle highlight
  fillEllipse(ctx, cx, cy + 18, 36, 22, "#a0b0bc");

  // Huge round koala nose
  fillEllipse(ctx, cx, cy + 8, 24, 18, "#2c3e50");
  // Nose sheen
  fillCircle(ctx, cx - 6, cy + 3, 5, "rgba(255,255,255,0.3)");

  // Eyes
  drawEye(ctx, cx - 24, cy - 18, 15, "#2c3e50");
  drawEye(ctx, cx + 24, cy - 18, 15, "#2c3e50");

  // Smile
  drawSmile(ctx, cx, cy + 34, 24, 10, "#2c3e50", 3);

  // Outline
  ctx.strokeStyle = "#607d8b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 73, 72, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawLion(canvas) {
  const ctx = canvas.getContext("2d");
  drawGradientBg(ctx, "#2d1700", "#4a2800");

  const cx = 128, cy = 128;

  // Mane — layered circles for fluffy effect
  for (let i = 8; i >= 0; i--) {
    const angle = (i / 8) * Math.PI * 2;
    const mx = cx + Math.cos(angle) * 72;
    const my = cy + Math.sin(angle) * 68;
    fillCircle(ctx, mx, my, 32, i % 2 === 0 ? "#8B4513" : "#A0522D");
  }
  // Mane base ring
  fillCircle(ctx, cx, cy, 78, "#C4722A");

  // Face
  const faceGrad = ctx.createRadialGradient(cx, cy - 5, 8, cx, cy, 58);
  faceGrad.addColorStop(0, "#E8A84A");
  faceGrad.addColorStop(1, "#C88030");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 57, 56, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle
  fillEllipse(ctx, cx, cy + 24, 30, 22, "#e8c080");

  // Nose
  ctx.fillStyle = "#c06030";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx - 10, cy + 21);
  ctx.lineTo(cx + 10, cy + 21);
  ctx.closePath();
  ctx.fill();
  fillCircle(ctx, cx - 3, cy + 15, 3, "rgba(255,200,150,0.5)");

  // Small round ears atop mane
  for (const ex of [cx - 40, cx + 40]) {
    fillCircle(ctx, ex, cy - 68, 18, "#C88030");
    fillCircle(ctx, ex, cy - 68, 10, "#E8A84A");
  }

  // Eyes
  drawEye(ctx, cx - 22, cy - 12, 15, "#7a4010");
  drawEye(ctx, cx + 22, cy - 12, 15, "#7a4010");

  // Smile
  drawSmile(ctx, cx, cy + 32, 22, 10, "#7a4010", 3);

  // Whiskers
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1.5;
  for (const [x1, y1, x2, y2] of [
    [cx - 55, cy + 22, cx - 30, cy + 24],
    [cx - 55, cy + 30, cx - 30, cy + 29],
    [cx + 30, cy + 24, cx + 55, cy + 22],
    [cx + 30, cy + 29, cx + 55, cy + 30],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
}

function drawBunny(canvas) {
  const ctx = canvas.getContext("2d");
  drawGradientBg(ctx, "#1a0a2e", "#2d0d4f");

  const cx = 128, cy = 140;

  // Long ears
  for (const [ex, tilt] of [[cx - 30, -0.12], [cx + 30, 0.12]]) {
    // Outer ear
    ctx.fillStyle = "#f0e0e8";
    ctx.beginPath();
    ctx.ellipse(ex, cy - 90, 18, 55, tilt, 0, Math.PI * 2);
    ctx.fill();
    // Inner ear (pink)
    ctx.fillStyle = "#f0a0b8";
    ctx.beginPath();
    ctx.ellipse(ex, cy - 90, 10, 42, tilt, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face
  const faceGrad = ctx.createRadialGradient(cx, cy - 5, 5, cx, cy, 65);
  faceGrad.addColorStop(0, "#f5f0f8");
  faceGrad.addColorStop(1, "#e0d0e8");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 62, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle
  fillEllipse(ctx, cx, cy + 22, 26, 18, "#f8e8f0");

  // Nose (round pink)
  fillCircle(ctx, cx, cy + 12, 8, "#f08090");
  fillCircle(ctx, cx - 2, cy + 10, 3, "rgba(255,255,255,0.4)");

  // Y-shaped mouth
  ctx.strokeStyle = "#c06080";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 20);
  ctx.lineTo(cx, cy + 28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy + 28);
  ctx.lineTo(cx - 10, cy + 36);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy + 28);
  ctx.lineTo(cx + 10, cy + 36);
  ctx.stroke();

  // Eyes (big sparkly)
  drawEye(ctx, cx - 20, cy - 15, 17, "#7040a0");
  drawEye(ctx, cx + 20, cy - 15, 17, "#7040a0");
  // Extra sparkle
  fillCircle(ctx, cx - 26, cy - 22, 4, "rgba(255,255,255,0.9)");
  fillCircle(ctx, cx + 14, cy - 22, 4, "rgba(255,255,255,0.9)");

  // Cheek blush
  fillEllipse(ctx, cx - 35, cy + 8, 18, 10, "rgba(255,150,180,0.3)");
  fillEllipse(ctx, cx + 35, cy + 8, 18, 10, "rgba(255,150,180,0.3)");

  // Outline
  ctx.strokeStyle = "#c0a0d0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 62, 62, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawOwl(canvas) {
  const ctx = canvas.getContext("2d");
  drawGradientBg(ctx, "#0a0a1a", "#1a1a35");

  const cx = 128, cy = 130;

  // Ear tufts
  for (const [ex, tilt] of [[cx - 28, -0.35], [cx + 28, 0.35]]) {
    ctx.fillStyle = "#5a3a00";
    ctx.beginPath();
    ctx.ellipse(ex, cy - 82, 14, 30, tilt, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5010";
    ctx.beginPath();
    ctx.ellipse(ex, cy - 82, 8, 22, tilt, 0, Math.PI * 2);
    ctx.fill();
  }

  // Body / face disk — feathered edge
  fillCircle(ctx, cx, cy, 76, "#8a6030");
  fillCircle(ctx, cx, cy, 70, "#b08040");
  // Facial disk
  fillCircle(ctx, cx, cy, 62, "#c09850");
  // White face
  fillCircle(ctx, cx, cy, 55, "#f0e8c8");

  // Big round eyes
  fillCircle(ctx, cx - 22, cy - 8, 22, "#f0e8c8");
  fillCircle(ctx, cx + 22, cy - 8, 22, "#f0e8c8");
  // Eye circles
  fillCircle(ctx, cx - 22, cy - 8, 20, "#f5c040");
  fillCircle(ctx, cx + 22, cy - 8, 20, "#f5c040");
  fillCircle(ctx, cx - 22, cy - 8, 14, "#c08020");
  fillCircle(ctx, cx + 22, cy - 8, 14, "#c08020");
  // Pupils
  fillCircle(ctx, cx - 22, cy - 8, 9, "#0a0a1a");
  fillCircle(ctx, cx + 22, cy - 8, 9, "#0a0a1a");
  // Highlights
  fillCircle(ctx, cx - 17, cy - 14, 4, "rgba(255,255,255,0.95)");
  fillCircle(ctx, cx + 27, cy - 14, 4, "rgba(255,255,255,0.95)");

  // Beak (triangle, hook)
  ctx.fillStyle = "#d4830a";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 8);
  ctx.lineTo(cx - 12, cy + 22);
  ctx.lineTo(cx + 12, cy + 22);
  ctx.closePath();
  ctx.fill();
  // Beak tip hook
  ctx.fillStyle = "#b06000";
  ctx.beginPath();
  ctx.moveTo(cx, cy + 18);
  ctx.lineTo(cx - 7, cy + 28);
  ctx.lineTo(cx + 7, cy + 22);
  ctx.closePath();
  ctx.fill();

  // Eyebrow feathers
  ctx.strokeStyle = "#5a3a00";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const [sx, ex] of [[cx - 38, cx - 8], [cx + 8, cx + 38]]) {
    ctx.beginPath();
    ctx.moveTo(sx, cy - 34);
    ctx.quadraticCurveTo((sx + ex) / 2, cy - 42, ex, cy - 34);
    ctx.stroke();
  }
}

function drawDolphin(canvas) {
  const ctx = canvas.getContext("2d");
  drawGradientBg(ctx, "#001530", "#003060");

  const cx = 128, cy = 128;

  // Bubbles in background
  ctx.globalAlpha = 0.3;
  for (const [bx, by, br] of [[60, 50, 6], [180, 40, 4], [40, 100, 3], [200, 90, 5], [90, 170, 4]]) {
    ctx.strokeStyle = "#7ec8e3";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Dorsal fin on top
  ctx.fillStyle = "#1a6080";
  ctx.beginPath();
  ctx.moveTo(cx - 5, cy - 62);
  ctx.lineTo(cx + 15, cy - 100);
  ctx.lineTo(cx + 25, cy - 60);
  ctx.closePath();
  ctx.fill();

  // Face — slightly elongated
  const faceGrad = ctx.createRadialGradient(cx, cy - 5, 8, cx, cy, 68);
  faceGrad.addColorStop(0, "#5bc0de");
  faceGrad.addColorStop(1, "#1a8099");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 66, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // White belly
  fillEllipse(ctx, cx, cy + 20, 40, 35, "#e8f5fb");

  // Snout / beak
  ctx.fillStyle = "#1a8099";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 28, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e8f5fb";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 30, 16, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dolphin smile (natural curve)
  ctx.strokeStyle = "#0a5070";
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy + 32);
  ctx.quadraticCurveTo(cx, cy + 42, cx + 16, cy + 32);
  ctx.stroke();

  // Nostril
  fillCircle(ctx, cx + 10, cy + 18, 4, "#0a5070");

  // Eye
  drawEye(ctx, cx - 20, cy - 15, 17, "#0a3050");
  // Outline
  ctx.strokeStyle = "#0a6080";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 66, 68, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawBear(canvas) {
  const ctx = canvas.getContext("2d");
  drawGradientBg(ctx, "#1a0a00", "#2d1500");

  const cx = 128, cy = 130;

  // Round ears
  for (const ex of [cx - 58, cx + 58]) {
    fillCircle(ctx, ex, cy - 62, 30, "#3d1a00");
    fillCircle(ctx, ex, cy - 62, 19, "#6b3010");
    fillCircle(ctx, ex, cy - 62, 11, "#4a2008");
  }

  // Face
  const faceGrad = ctx.createRadialGradient(cx, cy - 5, 8, cx, cy, 70);
  faceGrad.addColorStop(0, "#6b3010");
  faceGrad.addColorStop(1, "#3d1a00");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 70, 70, 0, 0, Math.PI * 2);
  ctx.fill();

  // Muzzle — big oval
  fillEllipse(ctx, cx, cy + 22, 34, 26, "#8b5030");

  // Nose
  fillEllipse(ctx, cx, cy + 10, 18, 12, "#1a0a00");
  fillCircle(ctx, cx - 5, cy + 7, 4, "rgba(255,200,150,0.35)");

  // Eyes
  drawEye(ctx, cx - 23, cy - 12, 16, "#2a0800");
  drawEye(ctx, cx + 23, cy - 12, 16, "#2a0800");

  // Smile
  drawSmile(ctx, cx, cy + 33, 22, 10, "#1a0a00", 3);

  // Outline
  ctx.strokeStyle = "#2a1000";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 70, 70, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawUnicorn(canvas) {
  const ctx = canvas.getContext("2d");
  // Magical gradient bg
  const bg = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  bg.addColorStop(0, "#0d0a2e");
  bg.addColorStop(0.5, "#1a0a4a");
  bg.addColorStop(1, "#0a1a3a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Star particles
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  for (const [sx, sy, sr] of [[30,30,2],[220,25,1.5],[50,200,1],[210,190,2],[140,20,1.5],[170,200,1]]) {
    fillCircle(ctx, sx, sy, sr, "rgba(255,255,255,0.8)");
  }

  const cx = 128, cy = 130;

  // Pointed ears
  for (const [ex, tilt] of [[cx - 38, -0.2], [cx + 38, 0.2]]) {
    ctx.fillStyle = "#c8a0e0";
    ctx.beginPath();
    ctx.ellipse(ex, cy - 80, 12, 28, tilt, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f0c0e8";
    ctx.beginPath();
    ctx.ellipse(ex, cy - 80, 6, 18, tilt, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horn — twisted spiral
  ctx.save();
  ctx.translate(cx + 5, cy - 78);
  ctx.rotate(-0.15);
  // Main horn
  const hornGrad = ctx.createLinearGradient(0, -60, 0, 0);
  hornGrad.addColorStop(0, "#ffe066");
  hornGrad.addColorStop(1, "#ffa500");
  ctx.fillStyle = hornGrad;
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.lineTo(0, -68);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();
  // Spiral lines on horn
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const hy = -i * 13;
    const hw = 5 - i * 0.8;
    ctx.beginPath();
    ctx.moveTo(-hw, hy);
    ctx.lineTo(hw, hy - 6);
    ctx.stroke();
  }
  ctx.restore();

  // Face
  const faceGrad = ctx.createRadialGradient(cx, cy - 5, 5, cx, cy, 68);
  faceGrad.addColorStop(0, "#e8d0f8");
  faceGrad.addColorStop(1, "#c0a0e0");
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 66, 66, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rainbow mane streaks (left side)
  const maneColors = ["#ff6b6b","#ffa07a","#ffd700","#98fb98","#87ceeb","#dda0dd"];
  for (let i = 0; i < maneColors.length; i++) {
    ctx.strokeStyle = maneColors[i];
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(cx - 55 + i * 3, cy - 55);
    ctx.quadraticCurveTo(cx - 80 + i * 2, cy, cx - 58 + i * 3, cy + 55);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Eyes (big, magical)
  drawEye(ctx, cx - 20, cy - 14, 18, "#6a20a0");
  drawEye(ctx, cx + 20, cy - 14, 18, "#6a20a0");
  // Star sparkles in eyes
  fillCircle(ctx, cx - 26, cy - 22, 5, "rgba(255,255,255,0.95)");
  fillCircle(ctx, cx + 14, cy - 22, 5, "rgba(255,255,255,0.95)");
  fillCircle(ctx, cx - 28, cy - 20, 2, "rgba(255,220,255,0.8)");
  fillCircle(ctx, cx + 12, cy - 20, 2, "rgba(255,220,255,0.8)");

  // Nose
  fillCircle(ctx, cx, cy + 12, 7, "#e080c0");
  fillCircle(ctx, cx - 2, cy + 10, 2.5, "rgba(255,255,255,0.5)");

  // Smile
  drawSmile(ctx, cx, cy + 26, 24, 10, "#9050c0", 3);

  // Cheek blush
  fillEllipse(ctx, cx - 38, cy + 6, 18, 10, "rgba(255,150,220,0.35)");
  fillEllipse(ctx, cx + 38, cy + 6, 18, 10, "rgba(255,150,220,0.35)");

  // Outline with glow
  ctx.shadowColor = "#c0a0ff";
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "#a080d0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, 66, 66, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Sparkle stars around
  function drawStar(sx, sy, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const x = sx + r * Math.cos(angle);
      const y = sy + r * Math.sin(angle);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  drawStar(50, 55, 7, "rgba(255,220,80,0.85)");
  drawStar(205, 65, 5, "rgba(255,180,255,0.8)");
  drawStar(45, 175, 4, "rgba(150,220,255,0.7)");
  drawStar(210, 170, 6, "rgba(255,220,80,0.7)");
}

// ─── Generate all ──────────────────────────────────────────────────────────

const animals = [
  { name: "fox",     fn: drawFox     },
  { name: "koala",   fn: drawKoala   },
  { name: "lion",    fn: drawLion    },
  { name: "bunny",   fn: drawBunny   },
  { name: "owl",     fn: drawOwl     },
  { name: "dolphin", fn: drawDolphin },
  { name: "bear",    fn: drawBear    },
  { name: "unicorn", fn: drawUnicorn },
];

for (const { name, fn } of animals) {
  const canvas = createCanvas(SIZE, SIZE);
  fn(canvas);
  const buf = canvas.toBuffer("image/png");
  const outPath = path.join(OUT_DIR, `${name}.png`);
  fs.writeFileSync(outPath, buf);
  console.log(`✓ ${name}.png (${buf.length} bytes)`);
}
console.log("\nAll 8 avatars generated!");

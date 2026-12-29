import { formatINR, formatReadableDate } from '../data/trainData';
import type { BookedTicket } from '../state/store';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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

export async function downloadTicketAsPng(
  ticket: BookedTicket,
  sceneSnapshotDataUrl: string | null
): Promise<void> {
  const W = 1720;
  const H = 760;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;

  // Pale warm paper background
  ctx.fillStyle = '#faf8f2';
  ctx.fillRect(0, 0, W, H);

  // Stub shaded paper panel
  const stubX = 1368;
  ctx.fillStyle = '#f2efe7';
  ctx.fillRect(stubX, 0, W - stubX, H);

  // Subtle wavy guilloche lines across paper
  ctx.save();
  ctx.strokeStyle = 'rgba(20, 42, 58, 0.055)';
  ctx.lineWidth = 1.6;
  for (let y = 0; y < H + 40; y += 22) {
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 28) {
      const wy = y + Math.sin(x * 0.016) * 8;
      if (x === -20) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Ticket cutout rounded window filled with live 3D WebGL frame (or fallback photo)
  const wx = 52;
  const wy = 56;
  const ww = 560;
  const wh = H - 112;

  ctx.save();
  roundRectPath(ctx, wx, wy, ww, wh, 30);
  ctx.clip();
  const img = await loadImage(sceneSnapshotDataUrl || 'screenshots/01-hero.jpg');
  if (img) {
    const scale = Math.max(ww / img.width, wh / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, wx + (ww - dw) / 2, wy + (wh - dh) / 2, dw, dh);
  } else {
    const grad = ctx.createLinearGradient(0, wy, 0, wy + wh);
    grad.addColorStop(0, '#5a94c8');
    grad.addColorStop(1, '#1b5575');
    ctx.fillStyle = grad;
    ctx.fillRect(wx, wy, ww, wh);
  }
  ctx.restore();

  roundRectPath(ctx, wx, wy, ww, wh, 30);
  ctx.strokeStyle = 'rgba(18, 33, 44, 0.16)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Main body typography
  const bx = 668;
  ctx.fillStyle = '#12212c';
  ctx.font = '700 68px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TIDELINE', bx, 118);

  ctx.font = '600 30px "IBM Plex Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`PNR ${ticket.pnr}`, stubX - 48, 112);

  // Horizontal rule
  ctx.fillRect(bx, 142, stubX - bx - 48, 3.5);

  // Route times
  ctx.textAlign = 'left';
  ctx.font = '700 54px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(ticket.departs, bx, 232);
  ctx.fillText(ticket.from, bx + 150, 232);

  ctx.fillText(`${ticket.arrives}${ticket.arrivesNextDay ? '+1' : ''}`, bx, 304);
  ctx.fillText(ticket.to, bx + 150, 304);

  // Date & train summary
  ctx.font = '500 30px "IBM Plex Sans", sans-serif';
  ctx.fillText(formatReadableDate(ticket.date), bx, 386);
  ctx.fillText(
    `${ticket.trainNumber} ${ticket.trainName}, ${ticket.className},`,
    bx,
    430
  );
  ctx.fillText(formatINR(ticket.totalFare), bx, 474);

  // Passenger list
  ctx.font = '600 30px "IBM Plex Sans", sans-serif';
  let py = 548;
  for (const p of ticket.passengers.slice(0, 4)) {
    ctx.textAlign = 'left';
    ctx.fillText(p.name, bx, py);
    ctx.textAlign = 'right';
    ctx.fillText(
      `${p.age} ${p.gender[0]}   ${ticket.coachId} ${p.berthNumber} ${p.shortCode}`,
      stubX - 48,
      py
    );
    py += 40;
  }

  // Disclaimer
  ctx.textAlign = 'left';
  ctx.fillStyle = '#516270';
  ctx.font = '400 24px "IBM Plex Sans", sans-serif';
  ctx.fillText('Sample ticket, not valid for travel.', bx, H - 62);

  // Dashed perforation seam
  ctx.save();
  ctx.setLineDash([10, 10]);
  ctx.strokeStyle = 'rgba(18, 33, 44, 0.36)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(stubX, 0);
  ctx.lineTo(stubX, H);
  ctx.stroke();
  ctx.restore();

  // Stub decorative wave emblem
  const scx = stubX + (W - stubX) / 2;
  ctx.save();
  ctx.strokeStyle = '#91b1c6';
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(scx - 62, 138);
  ctx.bezierCurveTo(scx - 36, 82, scx - 8, 82, scx + 8, 128);
  ctx.bezierCurveTo(scx + 24, 174, scx + 48, 174, scx + 66, 114);
  ctx.stroke();
  ctx.restore();

  // Stub big coach / berth
  ctx.textAlign = 'center';
  ctx.fillStyle = '#12212c';
  ctx.font = '700 96px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(ticket.coachId, scx, 344);

  const first = ticket.passengers[0];
  ctx.font = '700 62px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(String(first?.berthNumber ?? ''), scx, 422);

  ctx.fillStyle = '#516270';
  ctx.font = '600 28px "IBM Plex Sans", sans-serif';
  ctx.fillText(
    ticket.passengers.length > 1 ? `+${ticket.passengers.length - 1} more` : first?.kind ?? 'Berth',
    scx,
    468
  );

  ctx.fillStyle = '#12212c';
  ctx.font = '700 44px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.fillText(ticket.departs, scx, 524);

  ctx.font = '600 28px "IBM Plex Sans", sans-serif';
  ctx.fillText('Confirmed', scx, H - 64);

  // Subtle outer frame stroke
  ctx.strokeStyle = 'rgba(18, 33, 44, 0.14)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, W - 4, H - 4);

  // Trigger download
  const blobUrl = c.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `tideline-ticket-${ticket.pnr}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

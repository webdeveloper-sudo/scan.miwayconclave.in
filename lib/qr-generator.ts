import QRCode from 'qrcode';
import { ParticipantData } from './db';

export async function generateQrDataUrl(qrToken: string): Promise<string> {
  try {
    const url = await QRCode.toDataURL(qrToken, {
      width: 400,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'H',
    });
    return url;
  } catch (err) {
    console.error('Error generating QR code data URL:', err);
    throw err;
  }
}

export function formatDownloadFilename(name: string, mobile: string): string {
  const cleanName = (name || 'participant')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const cleanMobile = (mobile || '0000000000').replace(/[^0-9]/g, '');

  return `${cleanName}_${cleanMobile}.png`;
}

/**
 * Draws an official styled Event VIP QR Pass Badge on an HTML5 canvas for downloading
 */
export function drawPassCardOnCanvas(
  canvas: HTMLCanvasElement,
  participant: ParticipantData,
  qrDataUrl: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject('Canvas 2d context not available');

    const width = 600;
    const height = 850;

    canvas.width = width;
    canvas.height = height;

    // Background Gradient (Dark Modern Slate & Indigo)
    const bgGradient = ctx.createLinearGradient(0, 0, width, height);
    bgGradient.addColorStop(0, '#0f172a');
    bgGradient.addColorStop(0.5, '#1e1b4b');
    bgGradient.addColorStop(1, '#0f172a');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Decorative Header Accent Line
    const accentGrad = ctx.createLinearGradient(0, 0, width, 0);
    accentGrad.addColorStop(0, '#6366f1');
    accentGrad.addColorStop(0.5, '#a855f7');
    accentGrad.addColorStop(1, '#ec4899');
    ctx.fillStyle = accentGrad;
    ctx.fillRect(0, 0, width, 12);

    // Card Outer Border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    // Header Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OFFICIAL EVENT PASS', width / 2, 75);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.fillText('SCAN AT GATE ENTRANCE FOR ACCESS', width / 2, 102);

    // Divider
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.moveTo(60, 125);
    ctx.lineTo(width - 60, 125);
    ctx.stroke();

    // QR Image Card Container (White Box)
    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      const qrBoxSize = 320;
      const qrBoxX = (width - qrBoxSize) / 2;
      const qrBoxY = 150;

      // QR Box Shadow & Background
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 10;
      ctx.beginPath();
      ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20);
      ctx.fill();

      // Reset Shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Draw QR Image inside
      ctx.drawImage(qrImg, qrBoxX + 15, qrBoxY + 15, qrBoxSize - 30, qrBoxSize - 30);

      // Participant Details Section
      const detailsY = 520;

      // Name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(participant.name || 'Participant Name', width / 2, detailsY);

      // Mobile
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '20px sans-serif';
      ctx.fillText(`Mobile: ${participant.mobile || 'N/A'}`, width / 2, detailsY + 40);

      // Organization & Designation
      if (participant.organization || participant.designation) {
        ctx.fillStyle = '#818cf8';
        ctx.font = 'bold 18px sans-serif';
        const orgText = [participant.designation, participant.organization].filter(Boolean).join(' • ');
        ctx.fillText(orgText, width / 2, detailsY + 75);
      }

      // Email
      if (participant.email) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '16px sans-serif';
        ctx.fillText(participant.email, width / 2, detailsY + 110);
      }

      // Unique QR Token Footer Badge
      const footerY = 760;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(80, footerY - 25, width - 160, 45, 12);
      ctx.fill();

      ctx.fillStyle = '#a5b4fc';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`PASS ID: ${participant.qrToken || 'INVALID-PASS'}`, width / 2, footerY + 3);

      resolve();
    };

    qrImg.onerror = (e) => reject(e);
    qrImg.src = qrDataUrl;
  });
}

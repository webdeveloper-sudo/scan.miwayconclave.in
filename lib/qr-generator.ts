import QRCode from 'qrcode';
import { ParticipantData } from './db';

/**
 * Generates a high-resolution plain QR Code image data URL
 */
export async function generateQrDataUrl(qrToken: string): Promise<string> {
  try {
    const url = await QRCode.toDataURL(qrToken, {
      width: 600,
      margin: 2,
      color: {
        dark: '#000000',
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

/**
 * Formats the download filename as [name_org].png
 */
export function formatDownloadFilename(name?: string | null, organization?: string | null): string {
  const cleanName = (name || 'participant')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const cleanOrg = (organization || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  if (cleanOrg) {
    return `${cleanName}_${cleanOrg}.png`;
  }
  return `${cleanName}.png`;
}

/**
 * [COMMENTED OUT AS PER REQUIREMENT]
 * Previous official styled Event VIP QR Pass Badge Canvas Renderer.
 * Commented down in favor of direct plain QR image download ([name_org].png).
 */
/*
export function drawPassCardOnCanvas(
  canvas: HTMLCanvasElement,
  participant: ParticipantData,
  qrDataUrl: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject('Canvas 2d context not available');

    const width = 600;
    const height = 860;

    canvas.width = width;
    canvas.height = height;

    // Background Gradient (Deep Conclave Navy)
    const bgGradient = ctx.createLinearGradient(0, 0, width, height);
    bgGradient.addColorStop(0, '#050E1A');
    bgGradient.addColorStop(0.5, '#0A1929');
    bgGradient.addColorStop(1, '#050E1A');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    // Decorative Header Accent Line (Cobalt -> Sky -> Saffron)
    const accentGrad = ctx.createLinearGradient(0, 0, width, 0);
    accentGrad.addColorStop(0, '#1565C0');
    accentGrad.addColorStop(0.5, '#2196F3');
    accentGrad.addColorStop(1, '#E65100');
    ctx.fillStyle = accentGrad;
    ctx.fillRect(0, 0, width, 14);

    // Card Outer Border
    ctx.strokeStyle = 'rgba(144, 202, 249, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, width - 40, height - 40);

    // Header Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MIWAY CONCLAVE 2026', width / 2, 75);

    ctx.fillStyle = '#FF9800';
    ctx.font = 'bold 13px Poppins, sans-serif';
    ctx.fillText('OFFICIAL ATTENDANCE & ENTRY PASS', width / 2, 102);

    // Divider
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.moveTo(60, 122);
    ctx.lineTo(width - 60, 122);
    ctx.stroke();

    // QR Image Card Container (White Box)
    const qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      const qrBoxSize = 320;
      const qrBoxX = (width - qrBoxSize) / 2;
      const qrBoxY = 145;

      // QR Box Shadow & Background
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 24;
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
      ctx.font = 'bold 36px Poppins, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(participant.name || 'Participant Name', width / 2, detailsY);

      // Mobile
      ctx.fillStyle = '#90CAF9';
      ctx.font = 'bold 22px Poppins, monospace';
      ctx.fillText(`Mobile: ${participant.mobile || 'N/A'}`, width / 2, detailsY + 38);

      // Organization & Designation
      if (participant.organization || participant.designation) {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 18px Poppins, sans-serif';
        const orgText = [participant.designation, participant.organization].filter(Boolean).join(' • ');
        ctx.fillText(orgText, width / 2, detailsY + 74);
      }

      // Email
      if (participant.email) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '16px Poppins, sans-serif';
        ctx.fillText(participant.email, width / 2, detailsY + 106);
      }

      // Unique QR Token Footer Badge
      const footerY = 765;
      ctx.fillStyle = 'rgba(21, 101, 192, 0.2)';
      ctx.strokeStyle = 'rgba(33, 150, 243, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(60, footerY - 24, width - 120, 48, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#90CAF9';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`PASS TOKEN: ${participant.qrToken || 'INVALID-PASS'}`, width / 2, footerY + 5);

      resolve();
    };

    qrImg.onerror = (e) => reject(e);
    qrImg.src = qrDataUrl;
  });
}
*/

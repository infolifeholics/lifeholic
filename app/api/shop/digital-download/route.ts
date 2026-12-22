import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { adminDb } from '@/lib/firebase-admin';
import {
  MANIFESTATION_BLUEPRINT_PDF_PATH,
  verifyDigitalDownloadToken,
} from '@/lib/digital-products';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const token = req.nextUrl.searchParams.get('token');
    if (!token) {
      return NextResponse.json({ error: 'Download token is required.' }, { status: 400 });
    }

    const payload = verifyDigitalDownloadToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid or expired download link. Please contact support@thelifeholics.com.' },
        { status: 403 }
      );
    }

    const orderSnap = await adminDb.collection('orders').doc(payload.orderId).get();
    if (!orderSnap.exists) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const order = orderSnap.data() || {};
    const isPaid = order.payment_status === 'paid' || order.status === 'paid';
    if (!isPaid) {
      return NextResponse.json({ error: 'Payment not verified for this order.' }, { status: 403 });
    }

    if (order.downloadAccessStatus === 'revoked') {
      return NextResponse.json({ error: 'Download access has been revoked.' }, { status: 403 });
    }

    let pdfRelativePath = MANIFESTATION_BLUEPRINT_PDF_PATH;
    if (payload.productId) {
      try {
        const prodSnap = await adminDb.collection('products').doc(payload.productId).get();
        if (prodSnap.exists) {
          const prodData = prodSnap.data() || {};
          if (prodData.digital_pdf_path) {
            pdfRelativePath = String(prodData.digital_pdf_path);
          }
        }
      } catch {
        // Fallback to default path
      }
    }

    const safeBase = process.cwd();
    const resolvedPath = path.resolve(safeBase, pdfRelativePath);
    if (!resolvedPath.startsWith(safeBase) || !fs.existsSync(resolvedPath)) {
      console.error('[DigitalDownload] PDF file not found at:', resolvedPath);
      return NextResponse.json({ error: 'Digital file not found.' }, { status: 404 });
    }

    const stat = fs.statSync(resolvedPath);
    const nodeStream = fs.createReadStream(resolvedPath);
    const webStream = new ReadableStream({
      start(controller) {
        nodeStream.on('data', (chunk) => controller.enqueue(chunk));
        nodeStream.on('end', () => controller.close());
        nodeStream.on('error', (err) => controller.error(err));
      },
      cancel() {
        nodeStream.destroy();
      },
    });

    const filename = path.basename(resolvedPath).replace(/[^a-zA-Z0-9._-]/g, '-');

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': String(stat.size),
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  } catch (error) {
    console.error('[DigitalDownload] Error:', error);
    return NextResponse.json({ error: 'Failed to download digital product.' }, { status: 500 });
  }
}

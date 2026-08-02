'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Barcode, QrCode, Download, RefreshCcw } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { useToast } from '@/components/ui/toast';
import { api, ApiError } from '@/lib/api';
import { getList } from '@/lib/api';
import type { Product } from '@/types';

const FORMATS = ['code128', 'ean13', 'upca', 'code39', 'gs1_128'];

interface ImageState {
  url: string;
  filename: string;
}

export default function BarcodePage() {
  const { toast } = useToast();
  const [barcodeData, setBarcodeData] = useState('');
  const [barcodeFormat, setBarcodeFormat] = useState('code128');
  const [qrData, setQrData] = useState('');
  const [qrWidth, setQrWidth] = useState(300);
  const [productId, setProductId] = useState('');
  const [barcodeImage, setBarcodeImage] = useState<ImageState | null>(null);
  const [qrImage, setQrImage] = useState<ImageState | null>(null);
  const [productBarcodeImage, setProductBarcodeImage] = useState<ImageState | null>(null);
  const [productQrImage, setProductQrImage] = useState<ImageState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const products = useQuery({
    queryKey: ['barcode-products'],
    queryFn: () => getList<Product>('/products', { page: 1, limit: 1000 })
  });

  async function fetchImage(url: string, params?: Record<string, unknown>): Promise<ImageState> {
    const res = await api.get(url, { params, responseType: 'blob' });
    const disposition = res.headers['content-disposition'] as string | undefined;
    const filename = disposition?.match(/filename="?([^"]+)"?/)?.[1] ?? 'image.png';
    return { url: URL.createObjectURL(res.data), filename };
  }

  async function generateBarcode() {
    setError(null);
    if (!barcodeData.trim()) {
      setError('Enter barcode data');
      return;
    }
    try {
      const img = await fetchImage('/barcode/generate', {
        data: barcodeData.trim(),
        format: barcodeFormat,
        includeText: true
      });
      setBarcodeImage(img);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to generate barcode');
    }
  }

  async function generateQr() {
    setError(null);
    if (!qrData.trim()) {
      setError('Enter QR data');
      return;
    }
    try {
      const img = await fetchImage('/barcode/qr', {
        data: qrData.trim(),
        width: Number(qrWidth) || 300
      });
      setQrImage(img);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to generate QR code');
    }
  }

  async function generateProductBarcode() {
    setError(null);
    if (!productId) {
      setError('Select a product');
      return;
    }
    try {
      const img = await fetchImage(`/barcode/product/${productId}`);
      setProductBarcodeImage(img);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to generate barcode');
    }
  }

  async function generateProductQr() {
    setError(null);
    if (!productId) {
      setError('Select a product');
      return;
    }
    try {
      const img = await fetchImage(`/barcode/product/${productId}/qr`);
      setProductQrImage(img);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to generate QR code');
    }
  }

  function download(state: ImageState) {
    const a = document.createElement('a');
    a.href = state.url;
    a.download = state.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast('Image downloaded', 'success');
  }

  const product = (products.data?.items ?? []).find((p) => p._id === productId);

  return (
    <div>
      <PageHeader
        title="Barcodes & QR Codes"
        description="Generate barcode and QR code images for labels and scanning"
      />

      {error && <Alert variant="destructive" icon="error" className="mb-4">{error}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Barcode className="h-4 w-4" /> Generate Barcode
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="barcode-data">Data *</Label>
              <Input
                id="barcode-data"
                placeholder="SKU or any text"
                value={barcodeData}
                onChange={(e) => setBarcodeData(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="barcode-format">Format</Label>
              <Select id="barcode-format" value={barcodeFormat} onChange={(e) => setBarcodeFormat(e.target.value)}>
                {FORMATS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </Select>
            </div>
            <Button onClick={generateBarcode} className="w-full">
              <RefreshCcw className="mr-1.5 h-4 w-4" /> Generate
            </Button>
            {barcodeImage && (
              <div className="flex flex-col items-center gap-3 rounded-md border p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={barcodeImage.url} alt="Generated barcode" className="max-h-40 bg-white" />
                <Button variant="outline" size="sm" onClick={() => download(barcodeImage)}>
                  <Download className="mr-1.5 h-4 w-4" /> Download PNG
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-4 w-4" /> Generate QR Code
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="qr-data">Data *</Label>
              <Input
                id="qr-data"
                placeholder="URL, product info, or any text"
                value={qrData}
                onChange={(e) => setQrData(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qr-width">Size (px)</Label>
              <Input
                id="qr-width"
                type="number"
                min={64}
                max={1024}
                value={qrWidth}
                onChange={(e) => setQrWidth(Number(e.target.value))}
              />
            </div>
            <Button onClick={generateQr} className="w-full">
              <RefreshCcw className="mr-1.5 h-4 w-4" /> Generate
            </Button>
            {qrImage && (
              <div className="flex flex-col items-center gap-3 rounded-md border p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrImage.url} alt="Generated QR code" className="max-h-60 bg-white" />
                <Button variant="outline" size="sm" onClick={() => download(qrImage)}>
                  <Download className="mr-1.5 h-4 w-4" /> Download PNG
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Barcode className="h-4 w-4" /> Product Labels
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="barcode-product">Product</Label>
            <Select id="barcode-product" value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Select product</option>
              {(products.data?.items ?? []).map((p) => (
                <option key={p._id} value={p._id}>{p.name} ({p.sku})</option>
              ))}
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={generateProductBarcode} disabled={!productId}>
              <Barcode className="mr-1.5 h-4 w-4" /> Barcode
            </Button>
            <Button variant="outline" onClick={generateProductQr} disabled={!productId}>
              <QrCode className="mr-1.5 h-4 w-4" /> QR
            </Button>
          </div>
          {(productBarcodeImage || productQrImage) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {productBarcodeImage && (
                <div className="flex flex-col items-center gap-3 rounded-md border p-4">
                  <p className="text-sm font-medium">{product?.name}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={productBarcodeImage.url} alt="Product barcode" className="max-h-32 bg-white" />
                  <Button variant="outline" size="sm" onClick={() => download(productBarcodeImage)}>
                    <Download className="mr-1.5 h-4 w-4" /> Download
                  </Button>
                </div>
              )}
              {productQrImage && (
                <div className="flex flex-col items-center gap-3 rounded-md border p-4">
                  <p className="text-sm font-medium">{product?.name}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={productQrImage.url} alt="Product QR" className="max-h-40 bg-white" />
                  <Button variant="outline" size="sm" onClick={() => download(productQrImage)}>
                    <Download className="mr-1.5 h-4 w-4" /> Download
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

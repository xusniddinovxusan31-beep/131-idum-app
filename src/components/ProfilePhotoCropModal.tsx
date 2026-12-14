import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Minus, Plus, RotateCcw, UploadCloud, X } from 'lucide-react';
import { MAX_PROFILE_PHOTO_BYTES } from '../services/imageService';

interface ProfilePhotoCropModalProps {
  file: File | null;
  uploading: boolean;
  uploadProgress: number;
  errorMessage: string | null;
  onCancel: () => void;
  onSave: (croppedBlob: Blob) => void;
}

const CROP_STAGE_SIZE = 280;
const PREVIEW_SIZE = 96;
const OUTPUT_SIZE = 512;

function clampOffset(
  offsetX: number,
  offsetY: number,
  natW: number,
  natH: number,
  zoom: number
): { x: number; y: number } {
  const baseScale = Math.max(CROP_STAGE_SIZE / Math.max(1, natW), CROP_STAGE_SIZE / Math.max(1, natH));
  const totalScale = baseScale * zoom;
  const dispW = natW * totalScale;
  const dispH = natH * totalScale;
  const maxOffsetX = Math.max(0, (dispW - CROP_STAGE_SIZE) / 2);
  const maxOffsetY = Math.max(0, (dispH - CROP_STAGE_SIZE) / 2);
  return {
    x: Math.min(maxOffsetX, Math.max(-maxOffsetX, offsetX)),
    y: Math.min(maxOffsetY, Math.max(-maxOffsetY, offsetY)),
  };
}

export const ProfilePhotoCropModal: React.FC<ProfilePhotoCropModalProps> = ({
  file,
  uploading,
  uploadProgress,
  errorMessage,
  onCancel,
  onSave,
}) => {
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; startOffsetX: number; startOffsetY: number } | null>(
    null
  );

  useEffect(() => {
    if (!file) {
      setLoadedImg(null);
      setLoadError(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setLoadedImg(img);
      setLoadError(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.onerror = () => {
      setLoadedImg(null);
      setLoadError('Tanlangan rasm faylini o‘qib bo‘lmadi. Boshqa rasm tanlab ko‘ring.');
    };
    img.src = objectUrl;

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);

  const drawCanvases = useCallback(() => {
    if (!loadedImg) return;
    const natW = loadedImg.naturalWidth || loadedImg.width || CROP_STAGE_SIZE;
    const natH = loadedImg.naturalHeight || loadedImg.height || CROP_STAGE_SIZE;
    const baseScale = Math.max(CROP_STAGE_SIZE / natW, CROP_STAGE_SIZE / natH);
    const totalScale = baseScale * zoom;
    const dispW = natW * totalScale;
    const dispH = natH * totalScale;
    const clamped = clampOffset(offset.x, offset.y, natW, natH, zoom);

    const drawX = CROP_STAGE_SIZE / 2 + clamped.x - dispW / 2;
    const drawY = CROP_STAGE_SIZE / 2 + clamped.y - dispH / 2;

    const stageCanvas = stageCanvasRef.current;
    if (stageCanvas) {
      const ctx = stageCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, CROP_STAGE_SIZE, CROP_STAGE_SIZE);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, CROP_STAGE_SIZE, CROP_STAGE_SIZE);
        ctx.drawImage(loadedImg, drawX, drawY, dispW, dispH);

        // Darken outside the circular crop area
        ctx.save();
        ctx.fillStyle = 'rgba(10, 30, 61, 0.58)';
        ctx.beginPath();
        ctx.rect(0, 0, CROP_STAGE_SIZE, CROP_STAGE_SIZE);
        ctx.arc(
          CROP_STAGE_SIZE / 2,
          CROP_STAGE_SIZE / 2,
          CROP_STAGE_SIZE / 2 - 4,
          0,
          Math.PI * 2,
          true
        );
        ctx.fill();

        // Gold circular border ring
        ctx.strokeStyle = '#F2BA1D';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(CROP_STAGE_SIZE / 2, CROP_STAGE_SIZE / 2, CROP_STAGE_SIZE / 2 - 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    const previewCanvas = previewCanvasRef.current;
    if (previewCanvas) {
      const pCtx = previewCanvas.getContext('2d');
      if (pCtx) {
        const ratio = PREVIEW_SIZE / CROP_STAGE_SIZE;
        pCtx.clearRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
        pCtx.save();
        pCtx.beginPath();
        pCtx.arc(PREVIEW_SIZE / 2, PREVIEW_SIZE / 2, PREVIEW_SIZE / 2, 0, Math.PI * 2);
        pCtx.clip();
        pCtx.fillStyle = '#0A1E3D';
        pCtx.fillRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
        pCtx.drawImage(
          loadedImg,
          drawX * ratio,
          drawY * ratio,
          dispW * ratio,
          dispH * ratio
        );
        pCtx.restore();
      }
    }
  }, [loadedImg, zoom, offset]);

  useEffect(() => {
    drawCanvases();
  }, [drawCanvases]);

  if (!file) return null;

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    setZoom(clampedZoom);
    if (loadedImg) {
      const natW = loadedImg.naturalWidth || loadedImg.width || CROP_STAGE_SIZE;
      const natH = loadedImg.naturalHeight || loadedImg.height || CROP_STAGE_SIZE;
      setOffset((prev) => clampOffset(prev.x, prev.y, natW, natH, clampedZoom));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loadedImg || uploading) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragging || !dragStartRef.current || !loadedImg || uploading) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    const natW = loadedImg.naturalWidth || loadedImg.width || CROP_STAGE_SIZE;
    const natH = loadedImg.naturalHeight || loadedImg.height || CROP_STAGE_SIZE;
    setOffset(
      clampOffset(
        dragStartRef.current.startOffsetX + dx,
        dragStartRef.current.startOffsetY + dy,
        natW,
        natH,
        zoom
      )
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleSaveClick = async () => {
    if (!loadedImg || uploading) return;
    const natW = loadedImg.naturalWidth || loadedImg.width || CROP_STAGE_SIZE;
    const natH = loadedImg.naturalHeight || loadedImg.height || CROP_STAGE_SIZE;
    const baseScale = Math.max(CROP_STAGE_SIZE / natW, CROP_STAGE_SIZE / natH);
    const totalScale = baseScale * zoom;
    const dispW = natW * totalScale;
    const dispH = natH * totalScale;
    const clamped = clampOffset(offset.x, offset.y, natW, natH, zoom);

    const cropLeftDisp = dispW / 2 - CROP_STAGE_SIZE / 2 - clamped.x;
    const cropTopDisp = dispH / 2 - CROP_STAGE_SIZE / 2 - clamped.y;
    const sx = cropLeftDisp / totalScale;
    const sy = cropTopDisp / totalScale;
    const sSize = CROP_STAGE_SIZE / totalScale;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = OUTPUT_SIZE;
    outCanvas.height = OUTPUT_SIZE;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) {
      setLoadError('Rasmni kesishda xatolik yuz berdi.');
      return;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.drawImage(loadedImg, sx, sy, sSize, sSize, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    outCanvas.toBlob(
      (blob) => {
        if (!blob) {
          setLoadError('Rasmni saqlash uchun tayyorlab bo‘lmadi.');
          return;
        }
        if (blob.size > MAX_PROFILE_PHOTO_BYTES) {
          setLoadError('Kesilgan rasm hajmi 5 MB dan oshib ketdi.');
          return;
        }
        onSave(blob);
      },
      'image/jpeg',
      0.9
    );
  };

  const activeError = loadError || errorMessage;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full overflow-hidden shadow-2xl">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0A1E3D]">
              Profil rasmini kesish va ko‘rib chiqish
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Rasmni surib markazga keltiring va doira shaklidagi ko‘rinishini tekshiring
            </p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            aria-label="Yopish"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {activeError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{activeError}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-6 justify-center">
            {/* Interactive crop canvas */}
            <div className="flex flex-col items-center gap-2">
              <canvas
                ref={stageCanvasRef}
                width={CROP_STAGE_SIZE}
                height={CROP_STAGE_SIZE}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`rounded-2xl border border-slate-300 touch-none select-none shadow-sm ${
                  dragging ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              />
              <span className="text-[11px] text-slate-500">
                Joylashtirish uchun rasmni barmoq yoki sichqoncha bilan suring
              </span>
            </div>

            {/* Live circular preview & controls */}
            <div className="flex flex-col items-center gap-4 min-w-[170px]">
              <div className="flex flex-col items-center gap-2">
                <canvas
                  ref={previewCanvasRef}
                  width={PREVIEW_SIZE}
                  height={PREVIEW_SIZE}
                  className="w-24 h-24 rounded-full ring-2 ring-[#F2BA1D] shadow-md bg-[#0A1E3D]"
                />
                <span className="text-xs font-semibold text-[#0A1E3D]">Doira ko‘rinishi</span>
                <span className="text-[11px] text-slate-500 font-mono-num">
                  {(file.size / 1024 / 1024).toFixed(2)} MB · 512×512
                </span>
              </div>

              <button
                type="button"
                disabled={uploading || !loadedImg}
                onClick={() => {
                  setZoom(1);
                  setOffset({ x: 0, y: 0 });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Markazga qaytarish
              </button>
            </div>
          </div>

          {/* Zoom slider */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>Yaqinlashtirish</span>
              <span className="font-mono-num text-[#0A1E3D]">{Math.round(zoom * 100)}%</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={uploading || zoom <= 1}
                onClick={() => handleZoomChange(zoom - 0.15)}
                aria-label="Kichiklashtirish"
                className="p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                disabled={uploading || !loadedImg}
                value={zoom}
                onChange={(e) => handleZoomChange(Number(e.target.value))}
                className="flex-1 accent-[#0A1E3D]"
              />
              <button
                type="button"
                disabled={uploading || zoom >= 3}
                onClick={() => handleZoomChange(zoom + 0.15)}
                aria-label="Kattalashtirish"
                className="p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {uploading && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0A1E3D]">
                <span className="inline-flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-[#C69214] animate-pulse" />
                  Profil rasmi yuklanmoqda...
                </span>
                <span className="font-mono-num">{uploadProgress}%</span>
              </div>
              <progress
                value={uploadProgress}
                max={100}
                className="w-full h-2.5 rounded-full overflow-hidden [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-[#F2BA1D] [&::-moz-progress-bar]:bg-[#F2BA1D]"
              />
            </div>
          )}
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={uploading}
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            Bekor qilish
          </button>
          <button
            type="button"
            disabled={uploading || !loadedImg || Boolean(loadError)}
            onClick={handleSaveClick}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0A1E3D] text-white text-xs sm:text-sm font-bold hover:bg-[#122e59] disabled:opacity-50"
          >
            <Check className="w-4 h-4 text-[#F2BA1D]" />
            {uploading ? `Yuklanmoqda (${uploadProgress}%)...` : 'Rasmni saqlash'}
          </button>
        </div>
      </div>
    </div>
  );
};

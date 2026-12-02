import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Crop,
  FlipHorizontal,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  buildCanvasFilterString,
  computeCenteredCropRect,
  CROP_ASPECT_PRESETS,
  IMAGE_FILTER_PRESETS,
  normalizeRotationDeg,
  type CropAspectId,
  type ImageFilterId,
} from '../utils/imageEditorLogic';
import { toPersianDigits } from '../utils/chatLogic';

interface ImageEditorModalProps {
  open: boolean;
  imageUrl: string | null;
  onClose: () => void;
  onSaveEditedImage: (editedDataUrl: string, filterLabel?: string) => void;
}

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  open,
  imageUrl,
  onClose,
  onSaveEditedImage,
}) => {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [aspectId, setAspectId] = useState<CropAspectId>('free');
  const [zoomPct, setZoomPct] = useState(100);
  const [filterId, setFilterId] = useState<ImageFilterId>('none');
  const [brightnessPct, setBrightnessPct] = useState(100);
  const [contrastPct, setContrastPct] = useState(100);
  const [activeTab, setActiveTab] = useState<'crop' | 'filter' | 'adjust'>('crop');
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setRotationDeg(0);
    setFlipH(false);
    setAspectId('free');
    setZoomPct(100);
    setFilterId('none');
    setBrightnessPct(100);
    setContrastPct(100);
    setActiveTab('crop');
  }, [open, imageUrl]);

  const filterCss = useMemo(
    () => buildCanvasFilterString(filterId, brightnessPct, contrastPct),
    [filterId, brightnessPct, contrastPct]
  );

  const renderToCanvas = (img: HTMLImageElement, targetCanvas: HTMLCanvasElement, maxDim: number) => {
    const natW = img.naturalWidth || img.width || 800;
    const natH = img.naturalHeight || img.height || 600;
    const crop = computeCenteredCropRect(natW, natH, aspectId, zoomPct);

    const rot = normalizeRotationDeg(rotationDeg);
    const swapDims = rot === 90 || rot === 270;
    const outRatioW = swapDims ? crop.sh : crop.sw;
    const outRatioH = swapDims ? crop.sw : crop.sh;
    const scale = Math.min(1, maxDim / Math.max(outRatioW, outRatioH));

    const canvasW = Math.max(2, Math.round(outRatioW * scale));
    const canvasH = Math.max(2, Math.round(outRatioH * scale));
    targetCanvas.width = canvasW;
    targetCanvas.height = canvasH;

    const ctx = targetCanvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasW, canvasH);
    ctx.save();
    ctx.filter = filterCss;
    ctx.translate(canvasW / 2, canvasH / 2);
    ctx.rotate((rot * Math.PI) / 180);
    if (flipH) {
      ctx.scale(-1, 1);
    }

    const drawW = swapDims ? canvasH : canvasW;
    const drawH = swapDims ? canvasW : canvasH;
    ctx.drawImage(
      img,
      crop.sx,
      crop.sy,
      crop.sw,
      crop.sh,
      -drawW / 2,
      -drawH / 2,
      drawW,
      drawH
    );
    ctx.restore();
  };

  useEffect(() => {
    if (!open || !imageUrl) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      loadedImgRef.current = img;
      if (canvasRef.current) {
        renderToCanvas(img, canvasRef.current, 720);
      }
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, imageUrl]);

  useEffect(() => {
    if (!open || !loadedImgRef.current || !canvasRef.current) return;
    renderToCanvas(loadedImgRef.current, canvasRef.current, 720);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, rotationDeg, flipH, aspectId, zoomPct, filterCss]);

  if (!open || !imageUrl) return null;

  const activeFilterLabel =
    IMAGE_FILTER_PRESETS.find((f) => f.id === filterId)?.label ?? 'اصلی';

  const handleReset = () => {
    setRotationDeg(0);
    setFlipH(false);
    setAspectId('free');
    setZoomPct(100);
    setFilterId('none');
    setBrightnessPct(100);
    setContrastPct(100);
  };

  const handleSave = () => {
    setSaving(true);
    try {
      const exportCanvas = document.createElement('canvas');
      if (loadedImgRef.current) {
        renderToCanvas(loadedImgRef.current, exportCanvas, 1600);
        const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.92);
        onSaveEditedImage(dataUrl, filterId !== 'none' ? activeFilterLabel : undefined);
      } else {
        onSaveEditedImage(imageUrl, filterId !== 'none' ? activeFilterLabel : undefined);
      }
      onClose();
    } catch {
      onSaveEditedImage(imageUrl, filterId !== 'none' ? activeFilterLabel : undefined);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="image-editor-title"
      data-testid="image-editor-modal"
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-2xl max-h-[94dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-slate-950 text-slate-100 border border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600/20 text-teal-400 flex items-center justify-center">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h3 id="image-editor-title" className="text-sm sm:text-base font-extrabold">
                ویرایشگر عکس قبل از ارسال
              </h3>
              <p className="text-[11px] text-slate-400">
                برش، چرخش و فیلتر رنگی با خروجی باکیفیت
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[36px] px-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              بازنشانی
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="بستن ویرایشگر عکس"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Live Canvas Preview */}
        <div className="flex-1 min-h-[220px] max-h-[340px] bg-black/60 flex items-center justify-center p-4 overflow-hidden">
          <canvas
            ref={canvasRef}
            data-testid="image-editor-canvas"
            className="max-w-full max-h-[300px] rounded-2xl shadow-xl object-contain border border-slate-800"
          />
        </div>

        {/* Mode Switcher */}
        <div className="px-4 pt-3 flex items-center justify-center gap-2 border-t border-slate-800 shrink-0">
          {[
            { id: 'crop' as const, label: 'برش و چرخش', icon: Crop },
            { id: 'filter' as const, label: 'فیلترهای رنگی', icon: Sparkles },
            { id: 'adjust' as const, label: 'نور و کنتراست', icon: SlidersHorizontal },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`image-editor-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white text-slate-950'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tool Controls */}
        <div className="p-4 space-y-3.5 shrink-0">
          {activeTab === 'crop' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CROP_ASPECT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`crop-aspect-${preset.id}`}
                      onClick={() => setAspectId(preset.id)}
                      className={`min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer ${
                        aspectId === preset.id
                          ? 'bg-white text-slate-950'
                          : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="image-editor-rotate-left"
                    onClick={() => setRotationDeg((d) => normalizeRotationDeg(d - 90))}
                    aria-label="چرخش ۹۰ درجه به چپ"
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    data-testid="image-editor-rotate-right"
                    onClick={() => setRotationDeg((d) => normalizeRotationDeg(d + 90))}
                    aria-label="چرخش ۹۰ درجه به راست"
                    className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    data-testid="image-editor-flip"
                    onClick={() => setFlipH((f) => !f)}
                    aria-label="قرینه افقی"
                    className={`min-h-[36px] min-w-[36px] rounded-xl border flex items-center justify-center cursor-pointer ${
                      flipH
                        ? 'bg-white border-white text-slate-950'
                        : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <FlipHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-300 shrink-0">
                  بزرگ‌نمایی برش ({toPersianDigits(zoomPct)}٪)
                </span>
                <input
                  type="range"
                  min={100}
                  max={220}
                  step={5}
                  value={zoomPct}
                  onChange={(e) => setZoomPct(Number(e.target.value))}
                  aria-label="میزان بزرگ‌نمایی برش"
                  className="flex-1 accent-teal-500"
                />
              </div>
            </div>
          )}

          {activeTab === 'filter' && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {IMAGE_FILTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`image-filter-${preset.id}`}
                  onClick={() => setFilterId(preset.id)}
                  className={`p-2 rounded-xl border text-center space-y-1.5 cursor-pointer transition-colors ${
                    filterId === preset.id
                      ? 'border-white bg-slate-800 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="h-10 rounded-lg overflow-hidden bg-slate-800">
                    <img
                      src={imageUrl}
                      alt={preset.label}
                      style={{ filter: preset.cssFilter }}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-[11px] font-bold">{preset.label}</p>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'adjust' && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-300 w-32 flex items-center gap-1.5 shrink-0">
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>روشنایی ({toPersianDigits(brightnessPct)}٪)</span>
                </span>
                <input
                  type="range"
                  min={60}
                  max={150}
                  step={5}
                  value={brightnessPct}
                  onChange={(e) => setBrightnessPct(Number(e.target.value))}
                  aria-label="تنظیم روشنایی تصویر"
                  className="flex-1 accent-teal-500"
                />
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-300 w-32 flex items-center gap-1.5 shrink-0">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                  <span>کنتراست ({toPersianDigits(contrastPct)}٪)</span>
                </span>
                <input
                  type="range"
                  min={60}
                  max={150}
                  step={5}
                  value={contrastPct}
                  onChange={(e) => setContrastPct(Number(e.target.value))}
                  aria-label="تنظیم کنتراست تصویر"
                  className="flex-1 accent-teal-500"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl text-xs font-bold text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              data-testid="image-editor-save-btn"
              disabled={saving}
              onClick={handleSave}
              className="min-h-[42px] px-5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>ذخیره و آماده‌سازی ارسال</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

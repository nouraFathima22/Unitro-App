import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Check,
  RotateCw,
  Crop,
  RefreshCw,
} from 'lucide-react';

export interface EditableImageItem {
  id: string;
  name: string;
  dataUrl: string;
  originalDataUrl?: string;
  sizeBytes: number;
  width: number;
  height: number;
  format: string;
}

interface ImageEditorModalProps {
  image: EditableImageItem;
  themeMode?: 'dark' | 'light' | 'system';
  onSave: (updatedImage: EditableImageItem) => void;
  onCancel: () => void;
}

type HandleType = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'w' | 'e' | 'move' | null;

interface NormalizedCrop {
  x: number; // 0 to 1
  y: number; // 0 to 1
  w: number; // 0 to 1
  h: number; // 0 to 1
}

export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({
  image,
  onSave,
  onCancel,
}) => {
  // Rotation in degrees: 0, 90, 180, 270
  const [rotation, setRotation] = useState<number>(0);
  // Normalized crop rectangle: 0 to 1 relative to currently rotated image
  const [crop, setCrop] = useState<NormalizedCrop>({ x: 0, y: 0, w: 1, h: 1 });
  const [aspectRatio, setAspectRatio] = useState<'free' | '1:1' | 'orig'>('free');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  // Container & Image refs for coordinate calculations
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageElementRef = useRef<HTMLImageElement | null>(null);

  // Drag interaction state
  const dragRef = useRef<{
    activeHandle: HandleType;
    startX: number;
    startY: number;
    startCrop: NormalizedCrop;
    containerRect: DOMRect | null;
    imageRect: { left: number; top: number; width: number; height: number } | null;
  }>({
    activeHandle: null,
    startX: 0,
    startY: 0,
    startCrop: { x: 0, y: 0, w: 1, h: 1 },
    containerRect: null,
    imageRect: null,
  });

  // Effective dimensions based on rotation
  const isRotated90or270 = rotation === 90 || rotation === 270;
  const effectiveBaseWidth = isRotated90or270 ? image.height : image.width;
  const effectiveBaseHeight = isRotated90or270 ? image.width : image.height;
  const imageAspect = effectiveBaseWidth / (effectiveBaseHeight || 1);

  // Rotate by 90 degrees clockwise
  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
    // Reset crop to full when rotated
    setCrop({ x: 0, y: 0, w: 1, h: 1 });
  };

  // Reset all edits
  const handleReset = () => {
    setRotation(0);
    setCrop({ x: 0, y: 0, w: 1, h: 1 });
    setAspectRatio('free');
  };

  // Aspect ratio presets
  const handleAspectChange = (ratio: 'free' | '1:1' | 'orig') => {
    setAspectRatio(ratio);
    if (ratio === 'free') return;

    let targetRatio = 1;
    if (ratio === '1:1') targetRatio = 1;
    else if (ratio === 'orig') targetRatio = imageAspect;

    // Center the aspect ratio crop within normalized [0, 1]
    let newW = 1;
    let newH = 1;
    if (imageAspect > targetRatio) {
      // Image is wider than target ratio: crop width
      newH = 1;
      newW = targetRatio / imageAspect;
    } else {
      // Image is taller than target ratio: crop height
      newW = 1;
      newH = imageAspect / targetRatio;
    }

    newW = Math.min(1, Math.max(0.05, newW));
    newH = Math.min(1, Math.max(0.05, newH));
    const newX = (1 - newW) / 2;
    const newY = (1 - newH) / 2;

    setCrop({ x: newX, y: newY, w: newW, h: newH });
  };

  // Helper to compute on-screen image rectangle inside viewport container
  const getImageOnScreenRect = useCallback(() => {
    if (!containerRef.current) return null;
    const container = containerRef.current.getBoundingClientRect();
    // Leave safe padding around image in viewport
    const pad = 24;
    const availW = Math.max(100, container.width - pad * 2);
    const availH = Math.max(100, container.height - pad * 2);

    let dispW = availW;
    let dispH = availW / imageAspect;

    if (dispH > availH) {
      dispH = availH;
      dispW = availH * imageAspect;
    }

    const left = container.left + (container.width - dispW) / 2;
    const top = container.top + (container.height - dispH) / 2;

    return { left, top, width: dispW, height: dispH };
  }, [imageAspect]);

  // Pointer drag start
  const handlePointerDown = (e: React.PointerEvent, handle: HandleType) => {
    e.preventDefault();
    e.stopPropagation();

    const imgRect = getImageOnScreenRect();
    if (!imgRect) return;

    dragRef.current = {
      activeHandle: handle,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...crop },
      containerRect: containerRef.current?.getBoundingClientRect() || null,
      imageRect: imgRect,
    };

    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  // Pointer drag move
  const handlePointerMove = (e: React.PointerEvent) => {
    const { activeHandle, startX, startY, startCrop, imageRect } = dragRef.current;
    if (!activeHandle || !imageRect) return;

    e.preventDefault();

    const dx = (e.clientX - startX) / imageRect.width;
    const dy = (e.clientY - startY) / imageRect.height;

    const minSize = 0.05; // 5% minimum crop dimension

    let { x, y, w, h } = startCrop;

    if (activeHandle === 'move') {
      // Drag entire crop box
      x = Math.max(0, Math.min(1 - w, startCrop.x + dx));
      y = Math.max(0, Math.min(1 - h, startCrop.y + dy));
    } else {
      // Drag individual edges / corners
      if (activeHandle.includes('w')) {
        const newX = Math.max(0, Math.min(startCrop.x + startCrop.w - minSize, startCrop.x + dx));
        w = startCrop.x + startCrop.w - newX;
        x = newX;
      }
      if (activeHandle.includes('e')) {
        w = Math.max(minSize, Math.min(1 - startCrop.x, startCrop.w + dx));
      }
      if (activeHandle.includes('n')) {
        const newY = Math.max(0, Math.min(startCrop.y + startCrop.h - minSize, startCrop.y + dy));
        h = startCrop.y + startCrop.h - newY;
        y = newY;
      }
      if (activeHandle.includes('s')) {
        h = Math.max(minSize, Math.min(1 - startCrop.y, startCrop.h + dy));
      }
    }

    setCrop({ x, y, w, h });
  };

  // Pointer drag end
  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragRef.current.activeHandle) {
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragRef.current.activeHandle = null;
    }
  };

  // Save and generate cropped/rotated result
  const handleDone = async () => {
    setIsProcessing(true);
    try {
      // Load source image
      const srcImg = new Image();
      srcImg.crossOrigin = 'anonymous';
      srcImg.src = image.originalDataUrl || image.dataUrl;

      await new Promise<void>((resolve, reject) => {
        if (srcImg.complete) resolve();
        else {
          srcImg.onload = () => resolve();
          srcImg.onerror = (err) => reject(err);
        }
      });

      const origW = srcImg.naturalWidth || image.width;
      const origH = srcImg.naturalHeight || image.height;

      // 1. Create intermediate rotated canvas
      const rotCanvas = document.createElement('canvas');
      const is90or270 = rotation === 90 || rotation === 270;
      const rotW = is90or270 ? origH : origW;
      const rotH = is90or270 ? origW : origH;

      rotCanvas.width = rotW;
      rotCanvas.height = rotH;
      const rotCtx = rotCanvas.getContext('2d');
      if (!rotCtx) throw new Error('Could not get 2d context');

      rotCtx.translate(rotW / 2, rotH / 2);
      rotCtx.rotate((rotation * Math.PI) / 180);
      rotCtx.drawImage(srcImg, -origW / 2, -origH / 2);

      // 2. Crop from rotated canvas
      const cropPxX = Math.round(crop.x * rotW);
      const cropPxY = Math.round(crop.y * rotH);
      const cropPxW = Math.max(1, Math.round(crop.w * rotW));
      const cropPxH = Math.max(1, Math.round(crop.h * rotH));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = cropPxW;
      outCanvas.height = cropPxH;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) throw new Error('Could not get 2d context for crop');

      // High-quality rendering
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';

      outCtx.drawImage(
        rotCanvas,
        cropPxX,
        cropPxY,
        cropPxW,
        cropPxH,
        0,
        0,
        cropPxW,
        cropPxH
      );

      const outputDataUrl = outCanvas.toDataURL('image/jpeg', 0.95);
      const estSize = Math.round(outputDataUrl.length * 0.75);

      const updated: EditableImageItem = {
        ...image,
        dataUrl: outputDataUrl,
        originalDataUrl: image.originalDataUrl || image.dataUrl,
        width: cropPxW,
        height: cropPxH,
        sizeBytes: estSize,
        format: 'JPEG',
      };

      onSave(updated);
    } catch (err) {
      console.error('Error applying image edits:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Screen display rectangle for the image
  const [dispRect, setDispRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  // Keep screen display rectangle synchronized on window resize or rotation change
  useEffect(() => {
    const updateRect = () => {
      setDispRect(getImageOnScreenRect());
    };
    updateRect();
    window.addEventListener('resize', updateRect);
    return () => window.removeEventListener('resize', updateRect);
  }, [getImageOnScreenRect]);

  return (
    <div className="fixed inset-0 z-[60] bg-slate-950/95 backdrop-blur-2xl flex flex-col justify-between select-none animate-fade-in">
      {/* Top Navigation Bar */}
      <div className="w-full max-w-4xl mx-auto px-4 py-3 flex items-center justify-between border-b border-slate-800/80 z-20">
        <div className="flex items-center space-x-3">
          <button
            onClick={onCancel}
            className="p-2 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white active:scale-95 transition-all"
            title="Cancel"
          >
            <X className="w-5 h-5" />
          </button>
          <div>
            <h3 className="font-extrabold text-sm text-white flex items-center space-x-2">
              <Crop className="w-4 h-4 text-pink-400" />
              <span>Crop & Rotate Image</span>
            </h3>
            <p className="text-[10px] text-slate-400">
              Drag corners to crop • Tap Rotate to adjust
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleReset}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold active:scale-95 transition-all flex items-center space-x-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            onClick={handleDone}
            disabled={isProcessing}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-extrabold text-xs shadow-lg active:scale-95 hover:opacity-95 transition-all flex items-center space-x-1.5 disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Applying...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Done</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Image Viewport with Crop & Rotation Canvas */}
      <div
        ref={containerRef}
        className="relative flex-1 w-full max-w-4xl mx-auto overflow-hidden flex items-center justify-center p-4 touch-none"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        {dispRect && (
          <div
            style={{
              position: 'absolute',
              left: `${dispRect.left - (containerRef.current?.getBoundingClientRect().left || 0)}px`,
              top: `${dispRect.top - (containerRef.current?.getBoundingClientRect().top || 0)}px`,
              width: `${dispRect.width}px`,
              height: `${dispRect.height}px`,
            }}
            className="relative select-none shadow-2xl rounded-lg overflow-hidden bg-slate-900 border border-slate-800"
          >
            {/* Rendered Rotated Image */}
            <img
              ref={imageElementRef}
              src={image.originalDataUrl || image.dataUrl}
              alt="To Edit"
              draggable={false}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                transform: `rotate(${rotation}deg)`,
                transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              }}
              className="pointer-events-none"
            />

            {/* Dark Dimmer Mask for Non-Cropped Areas */}
            {/* Top Mask */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: `${crop.y * 100}%`,
              }}
              className="bg-black/65 pointer-events-none"
            />
            {/* Bottom Mask */}
            <div
              style={{
                position: 'absolute',
                top: `${(crop.y + crop.h) * 100}%`,
                left: 0,
                right: 0,
                bottom: 0,
              }}
              className="bg-black/65 pointer-events-none"
            />
            {/* Left Mask */}
            <div
              style={{
                position: 'absolute',
                top: `${crop.y * 100}%`,
                left: 0,
                width: `${crop.x * 100}%`,
                height: `${crop.h * 100}%`,
              }}
              className="bg-black/65 pointer-events-none"
            />
            {/* Right Mask */}
            <div
              style={{
                position: 'absolute',
                top: `${crop.y * 100}%`,
                left: `${(crop.x + crop.w) * 100}%`,
                right: 0,
                height: `${crop.h * 100}%`,
              }}
              className="bg-black/65 pointer-events-none"
            />

            {/* Active Interactive Crop Box */}
            <div
              style={{
                position: 'absolute',
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
              className="border-2 border-white cursor-move group/crop shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
              onPointerDown={(e) => handlePointerDown(e, 'move')}
            >
              {/* Google Photos-style Rule-of-Thirds Grid */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40 group-hover/crop:opacity-80 transition-opacity">
                <div className="border-r border-b border-white/50" />
                <div className="border-r border-b border-white/50" />
                <div className="border-b border-white/50" />
                <div className="border-r border-b border-white/50" />
                <div className="border-r border-b border-white/50" />
                <div className="border-b border-white/50" />
                <div className="border-r border-white/50" />
                <div className="border-r border-white/50" />
                <div />
              </div>

              {/* 4 Draggable Corner Handles (Google Photos style thick L-shapes / pills) */}
              {/* Top-Left */}
              <div
                className="absolute -top-2.5 -left-2.5 w-6 h-6 cursor-nwse-resize flex items-start justify-start p-0.5 z-10 touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'nw')}
              >
                <div className="w-3.5 h-3.5 border-t-[3.5px] border-l-[3.5px] border-white shadow-md bg-pink-500 rounded-tl-sm" />
              </div>

              {/* Top-Right */}
              <div
                className="absolute -top-2.5 -right-2.5 w-6 h-6 cursor-nesw-resize flex items-start justify-end p-0.5 z-10 touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'ne')}
              >
                <div className="w-3.5 h-3.5 border-t-[3.5px] border-r-[3.5px] border-white shadow-md bg-pink-500 rounded-tr-sm" />
              </div>

              {/* Bottom-Left */}
              <div
                className="absolute -bottom-2.5 -left-2.5 w-6 h-6 cursor-nesw-resize flex items-end justify-start p-0.5 z-10 touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'sw')}
              >
                <div className="w-3.5 h-3.5 border-b-[3.5px] border-l-[3.5px] border-white shadow-md bg-pink-500 rounded-bl-sm" />
              </div>

              {/* Bottom-Right */}
              <div
                className="absolute -bottom-2.5 -right-2.5 w-6 h-6 cursor-nwse-resize flex items-end justify-end p-0.5 z-10 touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'se')}
              >
                <div className="w-3.5 h-3.5 border-b-[3.5px] border-r-[3.5px] border-white shadow-md bg-pink-500 rounded-br-sm" />
              </div>

              {/* 4 Draggable Edge Bars */}
              {/* Top Edge */}
              <div
                className="absolute -top-2 inset-x-5 h-4 cursor-ns-resize flex items-center justify-center touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'n')}
              >
                <div className="w-8 h-1 bg-white rounded-full shadow-md" />
              </div>

              {/* Bottom Edge */}
              <div
                className="absolute -bottom-2 inset-x-5 h-4 cursor-ns-resize flex items-center justify-center touch-none"
                onPointerDown={(e) => handlePointerDown(e, 's')}
              >
                <div className="w-8 h-1 bg-white rounded-full shadow-md" />
              </div>

              {/* Left Edge */}
              <div
                className="absolute -left-2 inset-y-5 w-4 cursor-ew-resize flex items-center justify-center touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'w')}
              >
                <div className="h-8 w-1 bg-white rounded-full shadow-md" />
              </div>

              {/* Right Edge */}
              <div
                className="absolute -right-2 inset-y-5 w-4 cursor-ew-resize flex items-center justify-center touch-none"
                onPointerDown={(e) => handlePointerDown(e, 'e')}
              >
                <div className="h-8 w-1 bg-white rounded-full shadow-md" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tool Controls (Google Photos-style Bar) */}
      <div className="w-full max-w-4xl mx-auto px-4 py-3 bg-slate-950/90 border-t border-slate-800/80 z-20 space-y-3">
        {/* Aspect Ratio Options */}
        <div className="flex items-center justify-center space-x-2 py-1">
          {(
            [
              { id: 'free', label: 'Free' },
              { id: 'orig', label: 'Original' },
              { id: '1:1', label: '1:1 Square' },
            ] as const
          ).map((asp) => (
            <button
              key={asp.id}
              onClick={() => handleAspectChange(asp.id)}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all border whitespace-nowrap active:scale-95 ${
                aspectRatio === asp.id
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white border-pink-500 shadow-md'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {asp.label}
            </button>
          ))}
        </div>

        {/* Rotate & Action Buttons */}
        <div className="flex items-center justify-center">
          <button
            onClick={handleRotate}
            className="px-6 py-2.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-pink-500/60 text-white active:scale-95 transition-all flex items-center space-x-2 text-xs font-extrabold shadow-lg"
            title="Rotate"
          >
            <RotateCw className="w-4 h-4 text-pink-400" />
            <span>Rotate</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import { Texture } from 'pixi.js';

/**
 * 自動偵測紋理四個角落的顏色，若接近實心底色（如白底或黑底），則將該底色設為透明以達到去背效果。
 */
export function makeTextureTransparent(texture: Texture): Texture {
  if (!texture || !texture.source) return texture;

  const source = texture.source.resource;
  if (!source) return texture;

  // 確保 source 是可以畫在 canvas 上的型態
  const isValidSource = 
    source instanceof HTMLImageElement || 
    source instanceof HTMLCanvasElement || 
    (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap);
    
  if (!isValidSource) return texture;

  const width = texture.width;
  const height = texture.height;
  if (width === 0 || height === 0) return texture;

  // 建立 Canvas 來處理像素
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return texture;

  // 將原始圖片繪製到 canvas
  ctx.drawImage(source as CanvasImageSource, 0, 0, width, height);

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // 取得角落像素顏色的輔助函式
  const getPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    return {
      r: data[idx],
      g: data[idx + 1],
      b: data[idx + 2],
      a: data[idx + 3],
    };
  };

  // 取四個角落的像素
  const corners = [
    getPixel(0, 0),
    getPixel(width - 1, 0),
    getPixel(0, height - 1),
    getPixel(width - 1, height - 1),
  ];

  // 計算非透明角落的平均顏色
  let totalR = 0, totalG = 0, totalB = 0, count = 0;
  for (const c of corners) {
    if (c.a > 50) { // 忽略本來就是透明的角落
      totalR += c.r;
      totalG += c.g;
      totalB += c.b;
      count++;
    }
  }

  // 如果所有角落都已經是透明的，就不需要去背
  if (count === 0) {
    return texture;
  }

  const bgR = Math.round(totalR / count);
  const bgG = Math.round(totalG / count);
  const bgB = Math.round(totalB / count);

  // 顏色相近度閾值（歐式距離）
  // 45 是一個相對安全的值，既能去掉白底，又不會把過多淺色前景去掉
  const threshold = 45; 

  let changed = false;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a > 0) {
      const dist = Math.sqrt(
        Math.pow(r - bgR, 2) +
        Math.pow(g - bgG, 2) +
        Math.pow(b - bgB, 2)
      );

      if (dist < threshold) {
        data[i + 3] = 0; // 設為透明
        changed = true;
      }
    }
  }

  if (changed) {
    ctx.putImageData(imgData, 0, 0);
    // 基於 canvas 創建新紋理
    return Texture.from(canvas);
  }

  return texture;
}

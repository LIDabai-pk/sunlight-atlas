'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

// 楼位图把图片像素直接换算为模型米数。所有底图均保留原宽高和方向，
// 包括按 1700 × 1722 原图核验的海晏。不要在此裁切、缩图或自动旋转。
async function encode(input) {
  const image = sharp(input);
  const meta = await image.metadata();
  if (meta.orientation > 1 || meta.pages > 1) return input;
  if (meta.format === 'jpeg') {
    const sampling = meta.chromaSubsampling;
    if (sampling !== '4:4:4' && sampling !== '4:2:0') return input;
    image.jpeg({mozjpeg:true, quality:sampling === '4:4:4' ? 84 : 80, chromaSubsampling:sampling});
  } else if (meta.format === 'webp' && !meta.hasAlpha) {
    image.webp({quality:76, effort:4});
  } else if (meta.format === 'png') {
    if (meta.hasAlpha && !(await image.stats()).isOpaque) return input;
    image.png({palette:true, colours:256, dither:0, effort:3, compressionLevel:9});
  } else return input;
  const output = await image.toBuffer();
  // 节省不到 5% 时保留原图，避免不必要的二次有损编码。
  if (output.length > input.length * 0.95) return input;
  const check = await sharp(output).metadata();
  if (check.width !== meta.width || check.height !== meta.height || check.format !== meta.format) {
    throw new Error('楼位底图像素尺寸或格式发生变化');
  }
  return output;
}

function stats() { return {count:0, optimized:0, before:0, after:0}; }

async function optimize(files, sourceRoot, webRoot) {
  if (path.resolve(sourceRoot) === path.resolve(webRoot)) throw new Error('请指定独立的部署目录');
  const total = {...stats(), groups:{}};
  // 只读取本次构建清单。串行编码，避免同时解压多张千万像素图纸。
  for (const file of files) {
    if (!/\.(?:jpe?g|png|webp)$/i.test(file)) continue;
    if (!/^assets\/[a-zA-Z0-9_.-]+$/.test(file)) throw new Error('无效图片路径 '+file);
    const name = path.basename(file);
    const group = name.startsWith('plan-img-') ? 'plan' : name.startsWith('audit-img-') ? 'audit' : 'other';
    const input = await fs.readFile(path.join(sourceRoot,file));
    // 已有小图、封面和榜单预览保持原始字节，以免影响首次浏览画质。
    const output = group !== 'other' && input.length >= 96*1024 ? await encode(input) : input;
    const target = path.join(webRoot,file);
    await fs.mkdir(path.dirname(target), {recursive:true});
    await fs.writeFile(target,output);
    const bucket = total.groups[group] || (total.groups[group] = stats());
    for (const counter of [total,bucket]) {
      counter.count++;
      if (output !== input) counter.optimized++;
      counter.before += input.length;
      counter.after += output.length;
    }
  }
  return total;
}

module.exports = {optimize};

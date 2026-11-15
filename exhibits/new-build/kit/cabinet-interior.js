// 本场景自己的一份控制柜柜内布置，可以随意改，不影响其他场景。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { modelUrl } from '../../../src/scene-kit.js';

// 照搬自外滩源项目（waitanyuan-realistic/src/cabinet-interior.js），只改了模型路径和集水井箱的模块（FQ24）

// 四个机房智能模块控制柜的柜内布置，按《外滩源图纸交付材料》各柜的柜内摆件图（一期制冷图纸 1～3、一期采暖图纸 6～8、二期制冷图纸 9、二期采暖图纸 11，冷却塔柜为一期制冷图纸 4、5 和二期制冷图纸 10）。
// 柜体默认 600×1000，落地柜在 layout 里给出 width / height。
// 坐标单位为图纸毫米，原点在柜体正面中心，x 向右、y 向上；尺寸为图上器件外框（宽×高）。
// 模块（FQ31 / KZ / NO / NC / YY / II / IO）用 FQ2301 模型，FQ11 网关、水机 W01D 面板用各自模型，其余器件按常见外形建模
const din = (x, y, label) => ({ kind: 'module', x, y, w: 31, h: 90, label });
const modules = (x0, pitch, y, labels) => labels.map((label, index) => din(x0 + index * pitch, y, label));
const terminals = (x, y, n, label) => ({ kind: 'terminals', x, y, n, label });

export const CABINET_LAYOUTS = {
  'P1C-1': {
    rails: [[300, -232, 222], [71, -232, 222], [-185, -232, 222], [-360, -60, 60]],
    ducts: [430, 190, -55, -290, -440],
    items: [
      { kind: 'fq12', x: 96, y: 298, w: 100, h: 67 },
      { kind: 'power', x: 178, y: 305, w: 53, h: 73 },
      { kind: 'w01p', x: -144, y: 70, w: 149, h: 113 },
      { kind: 'w01p', x: 6, y: 70, w: 149, h: 113 },
      din(99, 71, 'FQ31'), din(133, 71, 'FQ31'),
      terminals(178, 71, 8, 'X1'),
      { kind: 'rcd', x: -177, y: -185, w: 64, h: 95 },
      { kind: 'filter', x: -105, y: -185, w: 42, h: 72 },
      { kind: 'socket', x: -49, y: -185, w: 35, h: 85 },
      { kind: 'psu', x: -8, y: -184, w: 40, h: 127 },
      { kind: 'switch', x: 103, y: -184, w: 177, h: 127 },
      terminals(3, -360, 8, 'X2'),
      { kind: 'ground', x: -169, y: -360, w: 100, h: 18 },
    ],
  },
  'P1C-2': {
    rails: [[312, -232, 232], [75, -232, 222], [-174, -232, 222], [-362, -232, 0]],
    ducts: [430, 190, -50, -285, -440],
    items: [
      { kind: 'switch', x: -130, y: 312, w: 175, h: 127 },
      ...modules(-24, 31.6, 312, ['FQ31', 'FQ31', 'FQ31', 'KZ', 'NO', 'YY', 'YY']),
      { kind: 'relay', x: 192, y: 312, w: 21, h: 56 }, { kind: 'relay', x: 213, y: 312, w: 21, h: 56 },
      ...modules(-201, 32, 76, ['KZ', 'NO', 'NO', 'YY', 'YY']),
      { kind: 'relay', x: -46, y: 73, w: 21, h: 56 }, { kind: 'relay', x: -25, y: 73, w: 21, h: 56 },
      ...modules(1, 32, 76, ['FQ31', 'FQ31', 'FQ31', 'FQ31']),
      terminals(170, 74, 16, 'X2'),
      { kind: 'rcd', x: -185, y: -175, w: 63, h: 94 },
      { kind: 'filter', x: -117, y: -175, w: 55, h: 72 },
      { kind: 'psu', x: -58, y: -175, w: 40, h: 126 },
      terminals(6, -174, 12, 'X1'), terminals(62, -174, 6, 'X3'), terminals(109, -174, 8, 'X4'),
      terminals(146, -174, 2, 'X5'), terminals(168, -174, 2, 'X6'), terminals(187, -174, 1, 'X7'),
      terminals(-192, -362, 8, 'X8'), terminals(-140, -362, 8, 'X9'), terminals(-96, -362, 6, 'X10'), terminals(-53, -362, 6, 'X11'),
      { kind: 'ground', x: 100, y: -362, w: 100, h: 18 },
    ],
  },
  'P1C-3': {
    rails: [[289, -232, 222], [53, -232, 222], [-192, -232, 222]],
    ducts: [420, 170, -70, -310, -440],
    items: [
      ...modules(-204, 31, 289, ['FQ31', 'KZ', 'NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO', 'FQ31']),
      { kind: 'ai6', x: 138, y: 291, w: 90, h: 128 },
      ...modules(-204, 31, 53, ['KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO', 'FQ31']),
      { kind: 'ai6', x: 82, y: 53, w: 80, h: 124 },
      terminals(155, 53, 8, 'X1'), terminals(195, 53, 4, 'X2'),
      { kind: 'rcd', x: -184, y: -191, w: 65, h: 98 },
      { kind: 'filter', x: -112, y: -191, w: 55, h: 72 },
      { kind: 'psu', x: -56, y: -191, w: 40, h: 126 },
      terminals(48, -192, 28, 'X3'), terminals(170, -192, 14, 'X4'),
      { kind: 'ground', x: -150, y: -380, w: 100, h: 18 },
    ],
  },
  // 一期锅炉房 1#～3# 柜（一期采暖图纸 6～8，600×1000）
  'P1H-1': {
    rails: [[300, -232, 222], [71, -232, 222], [-185, -232, 222]],
    ducts: [430, 190, -55, -290, -440],
    items: [
      { kind: 'jci', x: -110, y: 297, w: 230, h: 110 },
      { kind: 'fq11', x: 70, y: 298, w: 100, h: 67 },
      { kind: 'power', x: 150, y: 305, w: 53, h: 73 },
      din(194, 300, 'FQ31'),
      { kind: 'switch', x: -150, y: 71, w: 177, h: 127 },
      ...modules(-45, 31, 71, ['KZ', 'NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO']),
      { kind: 'rcd', x: -200, y: -185, w: 64, h: 95 },
      { kind: 'filter', x: -138, y: -185, w: 42, h: 72 },
      { kind: 'socket', x: -95, y: -185, w: 35, h: 85 },
      { kind: 'psu', x: -55, y: -184, w: 40, h: 127 },
      terminals(90, -185, 40, 'X1'),
      { kind: 'ground', x: -169, y: -360, w: 100, h: 18 },
    ],
  },
  'P1H-2': {
    rails: [[300, -232, 222], [71, -232, 222], [-185, -232, 222]],
    ducts: [430, 190, -55, -290, -440],
    items: [
      { kind: 'rcd', x: -205, y: 300, w: 63, h: 94 },
      { kind: 'filter', x: -145, y: 300, w: 42, h: 72 },
      { kind: 'psu', x: -95, y: 300, w: 40, h: 126 },
      ...modules(-45, 31, 300, ['KZ', 'NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO']),
      ...modules(-215, 31, 71, ['FQ31', 'KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO', 'FQ31', 'KZ', 'II', 'II', 'IO', 'IO']),
      ...modules(-215, 31, -185, ['FQ31', 'FQ31', 'FQ31']),
      terminals(30, -185, 58, 'X1'),
      { kind: 'ground', x: -169, y: -360, w: 100, h: 18 },
    ],
  },
  'P1H-3': {
    rails: [[300, -232, 222], [71, -232, 222], [-185, -232, 222]],
    ducts: [430, 190, -55, -290, -440],
    items: [
      { kind: 'rcd', x: -205, y: 300, w: 63, h: 94 },
      { kind: 'filter', x: -145, y: 300, w: 42, h: 72 },
      { kind: 'psu', x: -95, y: 300, w: 40, h: 126 },
      { kind: 'switch', x: 100, y: 300, w: 177, h: 127 },
      din(-215, 71, 'FQ31'), din(-184, 71, 'FQ31'),
      { kind: 'ai6', x: -120, y: 71, w: 80, h: 124 },
      { kind: 'ai6', x: -30, y: 71, w: 80, h: 124 },
      din(30, 71, 'FQ31'),
      { kind: 'ai6', x: 95, y: 71, w: 80, h: 124 },
      terminals(0, -185, 50, 'X1'),
      { kind: 'ground', x: -169, y: -360, w: 100, h: 18 },
    ],
  },
  // 二期制冷机房智能模块控制柜（二期制冷图纸 9，落地柜 1000×2000，8 行）
  'P2C-1': {
    width: 1000, height: 2000,
    rails: [840, 600, 360, 120, -120, -360, -840].map(y => [y, -440, 440]),
    ducts: [960, 720, 480, 240, 0, -240, -480, -720, -960],
    items: [
      { kind: 'jci', x: -300, y: 840, w: 251, h: 110 },
      { kind: 'fq11', x: -100, y: 841, w: 100, h: 67 },
      { kind: 'power', x: -15, y: 848, w: 53, h: 73 },
      { kind: 'switch', x: 150, y: 840, w: 177, h: 127 },
      din(290, 840, 'FQ31'), din(322, 840, 'FQ31'),
      { kind: 'rcd', x: -395, y: 600, w: 63, h: 94 },
      { kind: 'filter', x: -330, y: 600, w: 42, h: 72 },
      { kind: 'socket', x: -285, y: 600, w: 35, h: 85 },
      { kind: 'psu', x: -240, y: 600, w: 40, h: 126 },
      { kind: 'w01', x: -120, y: 600, w: 149, h: 113 },
      { kind: 'w01', x: 45, y: 600, w: 149, h: 113 },
      { kind: 'w01', x: 210, y: 600, w: 149, h: 113 },
      ...modules(-400, 32, 360, [...Array(9).fill('FQ31'), 'KZ', 'NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO', 'KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO']),
      ...modules(-400, 32, 120, ['FQ31', 'KZ', 'II']),
      { kind: 'ai6', x: -270, y: 120, w: 80, h: 124 },
      ...modules(-200, 32, 120, ['FQ31', 'KZ', 'NO', 'NO', 'NO', 'NC', 'YY', 'YY', 'YY', 'KZ', 'NO', 'NO', 'NO', 'YY', 'YY']),
      ...[0, 1, 2, 3, 4, 5].map(index => ({ kind: 'relay', x: 290 + index * 22, y: 120, w: 21, h: 56 })),
      din(-400, -120, 'FQ31'),
      { kind: 'ai6', x: -330, y: -120, w: 80, h: 124 },
      { kind: 'ai6', x: -240, y: -120, w: 80, h: 124 },
      din(-175, -120, 'FQ31'),
      { kind: 'ai6', x: -110, y: -120, w: 80, h: 124 },
      { kind: 'ai6', x: -20, y: -120, w: 80, h: 124 },
      { kind: 'ai6', x: 70, y: -120, w: 80, h: 124 },
      { kind: 'switch', x: 230, y: -120, w: 177, h: 127 },
      { kind: 'relay', x: 370, y: -120, w: 21, h: 56 },
      terminals(-160, -360, 50, 'X1'), terminals(150, -360, 60, 'X2'),
      terminals(-170, -840, 40, 'X3'), terminals(120, -840, 70, 'X4'),
      { kind: 'ground', x: -350, y: -930, w: 100, h: 18 },
    ],
  },
  // 二期锅炉房智能模块控制柜（二期采暖图纸 11，落地柜 700×1700，7 行）
  'P2H-1': {
    width: 700, height: 1700,
    rails: [630, 420, 210, 0, -210, -420, -630].map(y => [y, -290, 290]),
    ducts: [735, 525, 315, 105, -105, -315, -525, -735],
    items: [
      { kind: 'jci', x: -165, y: 630, w: 251, h: 110 },
      { kind: 'fq11', x: 15, y: 631, w: 100, h: 67 },
      { kind: 'power', x: 100, y: 638, w: 53, h: 73 },
      din(150, 630, 'FQ31'), din(181, 630, 'FQ31'),
      { kind: 'rcd', x: -255, y: 420, w: 63, h: 94 },
      { kind: 'filter', x: -192, y: 420, w: 42, h: 72 },
      { kind: 'relay', x: -150, y: 420, w: 21, h: 56 },
      { kind: 'psu', x: -112, y: 420, w: 40, h: 126 },
      { kind: 'switch', x: 20, y: 420, w: 177, h: 127 },
      ...modules(140, 31, 420, ['FQ31', 'FQ31', 'FQ31']),
      { kind: 'switch', x: -200, y: 210, w: 177, h: 127 },
      ...modules(-95, 31, 210, ['FQ31', 'KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO']),
      { kind: 'ai6', x: 200, y: 210, w: 80, h: 124 },
      ...modules(-250, 31, 0, ['KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO', 'FQ31', 'KZ', 'II', 'II', 'IO', 'IO', 'FQ31', 'FQ31', 'FQ31']),
      ...modules(-250, 31, -210, ['FQ31', 'KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO', 'FQ31', 'KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO']),
      { kind: 'ai6', x: -230, y: -420, w: 80, h: 124 },
      { kind: 'ai6', x: -140, y: -420, w: 80, h: 124 },
      { kind: 'ai6', x: -50, y: -420, w: 80, h: 124 },
      terminals(150, -420, 40, 'X1'),
      terminals(0, -630, 90, 'X2'),
      { kind: 'ground', x: -200, y: -720, w: 100, h: 18 },
    ],
  },
  // 一期冷却塔 1#、2# 柜（一期制冷图纸 4、5，600×800，中实大楼屋顶）
  'P1T-1': {
    height: 800,
    rails: [[230, -232, 222], [20, -232, 222], [-190, -232, 222]],
    ducts: [335, 125, -85, -295],
    items: [
      { kind: 'psu', x: -235, y: 230, w: 40, h: 126 },
      ...modules(-190, 31, 230, ['FQ31', 'KZ', 'NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO', 'FQ31']),
      { kind: 'ai6', x: 160, y: 230, w: 80, h: 124 },
      { kind: 'rcd', x: -235, y: 20, w: 63, h: 94 },
      { kind: 'filter', x: -170, y: 20, w: 42, h: 72 },
      ...modules(-120, 31, 20, ['KZ', 'NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO', 'FQ31']),
      terminals(-120, -190, 24, 'X1'), terminals(-20, -190, 6, 'X2'), terminals(30, -190, 4, 'X3'), terminals(140, -190, 30, 'X4'),
      { kind: 'ground', x: -200, y: -340, w: 100, h: 18 },
    ],
  },
  'P1T-2': {
    height: 800,
    rails: [[200, -232, 222], [-40, -232, 222]],
    ducts: [320, 80, -160, -300],
    items: [
      ...modules(-220, 31, 200, ['FQ31', 'KZ', 'NO', 'NO', 'NO', 'NO', 'YY', 'YY', 'YY', 'YY']),
      ...[0, 1, 2, 3].map(index => ({ kind: 'relay', x: 95 + index * 22, y: 200, w: 21, h: 56 })),
      { kind: 'rcd', x: -225, y: -40, w: 63, h: 94 },
      { kind: 'filter', x: -160, y: -40, w: 42, h: 72 },
      { kind: 'psu', x: -110, y: -40, w: 40, h: 126 },
      terminals(0, -40, 16, 'X1'), terminals(70, -40, 8, 'X2'), terminals(120, -40, 6, 'X3'), terminals(160, -40, 4, 'X4'), terminals(195, -40, 4, 'X5'), terminals(222, -40, 1, 'X6'),
      { kind: 'ground', x: -200, y: -230, w: 100, h: 18 },
    ],
  },
  // 二期冷却塔分控柜（二期制冷图纸 10，原图为竖装导轨，这里每列导轨转成一行；落地柜 1000×1800，洛克荣府屋顶）
  'P2T-1': {
    width: 1000, height: 1800,
    rails: [750, 510, 270, 30, -210, -420, -600].map(y => [y, -440, 440]),
    ducts: [870, 630, 390, 150, -90, -330, -510, -690],
    items: [
      { kind: 'rcd', x: -410, y: 750, w: 63, h: 94 },
      { kind: 'filter', x: -345, y: 750, w: 42, h: 72 },
      { kind: 'psu', x: -295, y: 750, w: 40, h: 126 },
      ...modules(-240, 32, 750, ['KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO']),
      { kind: 'relay', x: -10, y: 750, w: 21, h: 56 }, { kind: 'relay', x: 12, y: 750, w: 21, h: 56 },
      ...modules(-410, 32, 510, ['NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO', 'FQ31']),
      { kind: 'ai6', x: -110, y: 510, w: 80, h: 124 },
      ...modules(-40, 32, 510, ['KZ', 'NO', 'NC', 'YY', 'YY', 'II', 'IO']),
      ...modules(-410, 32, 270, ['KZ', 'NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO', 'FQ31']),
      ...[0, 1, 2, 3].map(index => ({ kind: 'relay', x: -110 + index * 22, y: 270, w: 21, h: 56 })),
      ...modules(0, 32, 270, ['NO', 'NC', 'YY', 'YY', 'II', 'IO']),
      ...modules(-410, 32, 30, ['NO', 'NC', 'YY', 'YY', 'YY', 'II', 'IO']),
      ...[0, 1, 2, 3].map(index => ({ kind: 'relay', x: -170 + index * 22, y: 30, w: 21, h: 56 })),
      ...modules(-60, 32, 30, ['NC', 'YY', 'YY', 'YY', 'II', 'IO']),
      terminals(-200, -210, 40, 'X1'), terminals(150, -210, 40, 'X2'),
      terminals(0, -420, 120, 'X3'), terminals(0, -600, 120, 'X4'),
      { kind: 'ground', x: -380, y: -780, w: 100, h: 18 },
    ],
  },
  // 楼栋水平衡控制柜（水平衡图纸 1～4，600×800；1#～4# 柜布置相同）
  'WB-1': {
    height: 800,
    rails: [[230, -232, 222], [-10, -232, 222]],
    ducts: [335, 110, -130, -300],
    items: [
      ...modules(-200, 31, 230, ['FQ31', 'KZ', 'II', 'II', 'IO', 'IO', 'FQ31']),
      { kind: 'ai6', x: 75, y: 231, w: 80, h: 124 },
      { kind: 'ai6', x: 170, y: 231, w: 80, h: 124 },
      { kind: 'rcd', x: -215, y: -10, w: 63, h: 94 },
      { kind: 'filter', x: -150, y: -10, w: 42, h: 72 },
      { kind: 'psu', x: -100, y: -10, w: 40, h: 126 },
      terminals(70, -10, 44, 'X1'),
      { kind: 'ground', x: -200, y: -250, w: 100, h: 18 },
    ],
  },
  'WB-2': {
    height: 800,
    rails: [[230, -232, 222], [-10, -232, 222]],
    ducts: [335, 110, -130, -300],
    items: [
      ...modules(-200, 31, 230, ['FQ31', 'KZ', 'II', 'II', 'IO', 'IO', 'FQ31']),
      { kind: 'ai6', x: 75, y: 231, w: 80, h: 124 },
      { kind: 'ai6', x: 170, y: 231, w: 80, h: 124 },
      { kind: 'rcd', x: -215, y: -10, w: 63, h: 94 },
      { kind: 'filter', x: -150, y: -10, w: 42, h: 72 },
      { kind: 'psu', x: -100, y: -10, w: 40, h: 126 },
      terminals(70, -10, 44, 'X1'),
      { kind: 'ground', x: -200, y: -250, w: 100, h: 18 },
    ],
  },
  'WB-3': {
    height: 800,
    rails: [[230, -232, 222], [-10, -232, 222]],
    ducts: [335, 110, -130, -300],
    items: [
      ...modules(-200, 31, 230, ['FQ31', 'KZ', 'II', 'II', 'IO', 'IO', 'FQ31']),
      { kind: 'ai6', x: 75, y: 231, w: 80, h: 124 },
      { kind: 'ai6', x: 170, y: 231, w: 80, h: 124 },
      { kind: 'rcd', x: -215, y: -10, w: 63, h: 94 },
      { kind: 'filter', x: -150, y: -10, w: 42, h: 72 },
      { kind: 'psu', x: -100, y: -10, w: 40, h: 126 },
      terminals(70, -10, 44, 'X1'),
      { kind: 'ground', x: -200, y: -250, w: 100, h: 18 },
    ],
  },
  'WB-4': {
    height: 800,
    rails: [[230, -232, 222], [-10, -232, 222]],
    ducts: [335, 110, -130, -300],
    items: [
      ...modules(-200, 31, 230, ['FQ31', 'KZ', 'II', 'II', 'IO', 'IO', 'FQ31']),
      { kind: 'ai6', x: 75, y: 231, w: 80, h: 124 },
      { kind: 'ai6', x: 170, y: 231, w: 80, h: 124 },
      { kind: 'rcd', x: -215, y: -10, w: 63, h: 94 },
      { kind: 'filter', x: -150, y: -10, w: 42, h: 72 },
      { kind: 'psu', x: -100, y: -10, w: 40, h: 126 },
      terminals(70, -10, 44, 'X1'),
      { kind: 'ground', x: -200, y: -250, w: 100, h: 18 },
    ],
  },
  // 一二期并联控制柜（并联改造图纸 12，600×1000）
  'PAR-1': {
    rails: [[300, -232, 222], [71, -232, 222], [-185, -232, 222]],
    ducts: [430, 190, -55, -290, -440],
    items: [
      { kind: 'rcd', x: -215, y: 300, w: 63, h: 94 },
      { kind: 'filter', x: -150, y: 300, w: 42, h: 72 },
      { kind: 'psu', x: -100, y: 300, w: 40, h: 126 },
      { kind: 'switch', x: 20, y: 300, w: 150, h: 120 },
      ...modules(130, 31, 300, ['KZ', 'II', 'IO']),
      din(-215, 71, 'FQ31'),
      { kind: 'ai6', x: -155, y: 71, w: 80, h: 124 },
      din(-95, 71, 'FQ31'),
      { kind: 'ai6', x: -35, y: 71, w: 80, h: 124 },
      ...modules(25, 31, 71, ['FQ31', 'KZ', 'II', 'IO']),
      terminals(0, -185, 60, 'X1'),
      { kind: 'ground', x: -169, y: -360, w: 100, h: 18 },
    ],
  },
  // 时控柜（时控柜摆件图，中间那只 5 路柜，600×800）：上排 NXB-63 2P 断路器、明纬 120W 电源、FQ20 / NO×4 / YY 模块；下排 YY×2、5 个继电器（每层一个）和端子排
  'TC-5': {
    width: 600, height: 800,
    rails: [[230, -232, 222], [-60, -232, 222]],
    ducts: [330, 130, -160, -330],
    items: [
      { kind: 'rcd', x: -205, y: 230, w: 40, h: 90 },
      { kind: 'psu', x: -152, y: 230, w: 40, h: 126 },
      ...modules(-98, 32, 230, ['FQ20', 'NO', 'NO', 'NO', 'NO', 'YY']),
      ...modules(-205, 32, -60, ['YY', 'YY']),
      ...[0, 1, 2, 3, 4].map(index => ({ kind: 'relay', x: -135 + index * 23, y: -60, w: 21, h: 56 })),
      terminals(110, -60, 12, 'X1'),
      { kind: 'ground', x: -150, y: -250, w: 100, h: 18 },
    ],
  },
  // 时控柜 单路（安仁 2、3 号楼各层电井，按现场照片，500×650）：左右两格线槽，左格上部一只 2P 断路器；右格上部明纬电源横放，下面 FQ31 / FQ22 / NO / YY 模块和一个接触器
  'TC-1': {
    width: 500, height: 650,
    rails: [[180, -210, -60], [180, 10, 210], [60, 10, 210]],
    ducts: [270, -270],
    items: [
      { kind: 'rcd', x: -170, y: 180, w: 36, h: 80 },
      { kind: 'psu', x: 110, y: 205, w: 160, h: 40 },
      ...modules(30, 32, 105, ['FQ31', 'FQ22', 'NO', 'YY']),
      { kind: 'relay', x: 190, y: 105, w: 34, h: 60, label: 'KM' },
      terminals(110, 30, 8, 'X1'),
    ],
  },
  // 时控柜 4 路（时控柜摆件图左边那只，600×800）：上排断路器、电源、FQ20 / NO×2 / YY×2；下排每层一个继电器和端子排
  'TC-4': {
    width: 600, height: 800,
    rails: [[230, -232, 222], [-60, -232, 222]],
    ducts: [330, 130, -160, -330],
    items: [
      { kind: 'rcd', x: -205, y: 230, w: 40, h: 90 },
      { kind: 'psu', x: -152, y: 230, w: 40, h: 126 },
      ...modules(-98, 32, 230, ['FQ20', 'NO', 'NO', 'YY', 'YY']),
      ...[0, 1, 2, 3].map(index => ({ kind: 'relay', x: -205 + index * 23, y: -60, w: 21, h: 56 })),
      terminals(40, -60, 12, 'X1'),
      { kind: 'ground', x: -150, y: -250, w: 100, h: 18 },
    ],
  },
  // 时控柜 10 路（时控柜摆件图右边那只，800×1000）：上排断路器、电源、FQ20 / NO×7 / YY×2；中排 YY×3 和继电器；下排继电器和端子排
  'TC-10': {
    width: 800, height: 1000,
    rails: [[330, -332, 322], [80, -332, 322], [-170, -332, 322]],
    ducts: [430, 205, -45, -295, -430],
    items: [
      { kind: 'rcd', x: -305, y: 330, w: 40, h: 90 },
      { kind: 'psu', x: -252, y: 330, w: 40, h: 126 },
      ...modules(-198, 32, 330, ['FQ20', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'NO', 'YY', 'YY']),
      ...modules(-305, 32, 80, ['YY', 'YY', 'YY']),
      ...Array.from({ length: 6 }, (_, index) => ({ kind: 'relay', x: -200 + index * 23, y: 80, w: 21, h: 56 })),
      ...Array.from({ length: 4 }, (_, index) => ({ kind: 'relay', x: -305 + index * 23, y: -170, w: 21, h: 56 })),
      terminals(80, -170, 24, 'X1'),
      { kind: 'ground', x: -250, y: -360, w: 100, h: 18 },
    ],
  },
  // 一期集水井 4G 模块箱（400×500）：一个 FQ24 模块接液位传感器，经 4G 上传云平台；uplink 为模块上方循环播放的 4G 上云信号动画
  'SUMP-4G': {
    width: 400, height: 500,
    rails: [[-20, -120, 120]],
    ducts: [150, -170],
    uplink: { x: 0, y: 52, w: 300, h: 140 },
    items: [{ kind: 'module', x: 0, y: -20, w: 46, h: 134, d: 80, label: 'FQ24' }],
  },
  // 中实夹层集水井柜（400×500）：上排液位 FQ31 和最不利末端温度模块（FQ31 + 模拟量输入），下排入户管温度、压力变送器的模拟量输入模块
  'SUMP-NIB': {
    width: 400, height: 500,
    rails: [[100, -150, 150], [-110, -150, 150]],
    ducts: [190, -10, -210],
    uplink: { x: 0, y: 175, w: 300, h: 50 },
    items: [
      din(-110, 100, 'FQ31'), din(-75, 100, 'FQ31'),
      { kind: 'ai6', x: 20, y: 100, w: 80, h: 124 },
      { kind: 'ai6', x: -70, y: -110, w: 80, h: 124 },
      { kind: 'ai6', x: 30, y: -110, w: 80, h: 124 },
      terminals(120, -110, 6, 'X1'),
    ],
  },
  // 最不利末端温度采集柜（600×800，柜体同一期冷却塔控制柜，按现场照片）：一根导轨上从左到右明纬 24V 电源模块、FQ31 采集模块、温度采集模块（贴片式温度传感器接在下排端子）
  'WT-1': {
    width: 600, height: 800,
    rails: [[0, -200, 200]],
    ducts: [200, -200],
    items: [
      { kind: 'psuDr', x: -150, y: 0, w: 54, h: 135 },
      din(-90, 0, 'FQ31'),
      { kind: 'tempMod', x: 60, y: 0, w: 156, h: 192 },
    ],
  },
  // 二期楼栋水平衡控制柜（水平衡图纸 6，600×800）：上排 FQ31 / KZ / II×2 / IO×2 / FQ31 和两个 6 路模拟量输入模块（变送器）；
  // 下排漏保、电源滤波器、明纬 75W 电源，X1（模拟量阀）、X2（温度传感器）、X3（压力传感器）端子排
  'WB-6': {
    width: 600, height: 800,
    rails: [[150, -262, 262], [-130, -262, 262]],
    ducts: [300, 10, -275],
    items: [
      ...modules(-240, 31, 150, ['FQ31', 'KZ', 'II', 'II', 'IO', 'IO', 'FQ31']),
      { kind: 'ai6', x: 45, y: 150, w: 90, h: 128 }, { kind: 'ai6', x: 150, y: 150, w: 90, h: 128 },
      { kind: 'rcd', x: -235, y: -130, w: 60, h: 90 }, { kind: 'filter', x: -170, y: -130, w: 55, h: 72 }, { kind: 'psu', x: -118, y: -130, w: 40, h: 126 },
      terminals(-20, -130, 16, 'X1'), terminals(115, -130, 8, 'X2'), terminals(200, -130, 8, 'X3'),
      { kind: 'ground', x: -200, y: -330, w: 100, h: 18 },
    ],
  },
  // 一期配电室 4# 柜（2200×950）：上部左右两台 ABB ACS550 变频器，下面一排端子（X1），再下面一排 FQ31 / FQ22 / NO / NC / YY / YY / II / IO 模块。
  // 端子和模块按展示需要放大（feed）：每台变频器 6 根线接到端子上排，端子下排每两片接一个模块，导线在柜内明走、看得出走向
  // 风冷机房控制柜：同一期 2# 智能模块控制柜，第一排的 3 个 FQ31 换成 1 台 FQ11 + 2 台 W01P，三台都侧立装（大面垂直于安装板、
  // 印着端口字的那面朝上），并排站在导轨上；柜宽 650
  'AC-CTRL': {
    width: 650,
    rails: [[312, -255, 255], [75, -255, 255], [-174, -255, 255], [-362, -255, 0]],
    ducts: [430, 190, -50, -285, -440],
    items: [
      { kind: 'switch', x: -167, y: 312, w: 175, h: 127 },
      { kind: 'fq11', x: -43, y: 312, w: 62, h: 100, d: 100, edge: true },
      { kind: 'w01p', x: 11, y: 312, w: 34, h: 149, d: 113, edge: true },
      { kind: 'w01p', x: 51, y: 312, w: 34, h: 149, d: 113, edge: true },
      ...modules(90, 31.6, 312, ['KZ', 'NO', 'YY', 'YY']),
      { kind: 'relay', x: 214, y: 312, w: 21, h: 56 }, { kind: 'relay', x: 235, y: 312, w: 21, h: 56 },
      ...modules(-201, 32, 76, ['KZ', 'NO', 'NO', 'YY', 'YY']),
      { kind: 'relay', x: -46, y: 73, w: 21, h: 56 }, { kind: 'relay', x: -25, y: 73, w: 21, h: 56 },
      ...modules(1, 32, 76, ['FQ31', 'FQ31', 'FQ31', 'FQ31']),
      terminals(170, 74, 16, 'X2'),
      { kind: 'rcd', x: -185, y: -175, w: 63, h: 94 },
      { kind: 'filter', x: -117, y: -175, w: 55, h: 72 },
      { kind: 'psu', x: -58, y: -175, w: 40, h: 126 },
      terminals(6, -174, 12, 'X1'), terminals(62, -174, 6, 'X3'), terminals(109, -174, 8, 'X4'),
      terminals(146, -174, 2, 'X5'), terminals(168, -174, 2, 'X6'), terminals(187, -174, 1, 'X7'),
      terminals(-192, -362, 8, 'X8'), terminals(-140, -362, 8, 'X9'), terminals(-96, -362, 6, 'X10'), terminals(-53, -362, 6, 'X11'),
      { kind: 'ground', x: 100, y: -362, w: 100, h: 18 },
    ],
  },
  // 飞奕阀门控制柜（按现场照片）：上排 FQ31 / FQ22 模块 + 2 台模拟量输入模块；
  // 中排漏保、电源滤波、24V 电源、端子排；下排进线端子和接地排
  'AC-FYV': {
    width: 650, height: 700,
    rails: [[220, -270, 270], [0, -270, 270], [-215, -270, 120]],
    ducts: [315, 110, -110, -300],
    items: [
      // 上排（照现场照片，从左到右）：FQ31-TX、FQ22-KZ、FQ22-GN-II(2) × 2（4~20mA 输入）、FQ22-GN-IO(2) × 2（4~20mA 输出）、FQ31-TX，
      // 右边两台中盛 6 路模拟量输入模块
      ...modules(-255, 32, 220, ['FQ31', 'KZ', 'II', 'II', 'IO', 'IO', 'FQ31']),
      { kind: 'aiz', x: 75, y: 220, w: 80, h: 112 },
      { kind: 'aiz', x: 165, y: 220, w: 80, h: 112 },
      { kind: 'rcd', x: -235, y: 0, w: 63, h: 94 },
      { kind: 'filter', x: -168, y: 0, w: 55, h: 72 },
      { kind: 'psu', x: -112, y: 0, w: 40, h: 126 },
      terminals(-20, 0, 20, 'X1'), terminals(90, 0, 10, 'X2'), terminals(170, 0, 10, 'X3'), terminals(232, 0, 4, 'X4'),
      terminals(-200, -215, 8, 'X5'), terminals(-130, -215, 6, 'X6'),
      { kind: 'ground', x: 30, y: -215, w: 100, h: 18 },
    ],
  },
  // 风冷机房电动阀柜（按现场照片）：顶上接地铜排；上排 5 只熔断器座、1 只 3P 总开关、5 只 1P 分路开关、右侧 N 线铜排；
  // 中排 10 只模块化接触器（每台电动阀开 / 关各一只）；下排 5 组接线端子；柜底两只阻火包
  'AC-VALVE': {
    width: 650, height: 700,
    rails: [[205, -255, 255], [15, -255, 255], [-165, -255, 255]],
    ducts: [290, 110, -80, -230],
    items: [
      { kind: 'gbar', x: 110, y: 322, w: 120, h: 16 },
      ...Array.from({ length: 5 }, (_, i) => ({ kind: 'fuse', x: -238 + i * 19, y: 205, w: 18, h: 84 })),
      { kind: 'mcb', x: -112, y: 205, w: 54, h: 88, poles: 3, rating: 'C20' },
      ...Array.from({ length: 5 }, (_, i) => ({ kind: 'mcb', x: -46 + i * 19, y: 205, w: 18, h: 88, poles: 1, rating: 'C10' })),
      { kind: 'nbar', x: 150, y: 205, w: 22, h: 110 },
      ...Array.from({ length: 10 }, (_, i) => ({ kind: 'contactor', x: -232 + i * 47, y: 15, w: 36, h: 84 })),
      ...Array.from({ length: 5 }, (_, i) => ({ kind: 'tblock', x: -210 + i * 102, y: -165, w: 78, h: 46, n: 8 })),
      { kind: 'firebag', x: -130, y: -298, w: 250, h: 66 },
      { kind: 'firebag', x: 130, y: -298, w: 260, h: 70 },
    ],
  },
  // 原有集控箱（客户原有，2026-11-10 从 04 水泵控制搬来，方案库第 4 条「原有集控柜里直接加装」用）：700 × 800，DDC 主控制器 + 两台 IO 模块 + 16 只中间继电器 + 控制变压器。
  //   中间那根导轨（y 80）右段 x 100～275 留空（04 那里是另 8 只继电器）：第 4 条的 FQ24、切换继电器、开关电源装在这里
  'DDC-OLD': {
    width: 700, height: 800,
    rails: [[300, -275, 275], [80, -275, 275], [-170, -275, 275]],
    ducts: [205, -45, -275],
    items: [
      { kind: 'rcd', x: -245, y: 300, w: 50, h: 82 },
      terminals(-160, 300, 8, 'X1'), terminals(-85, 300, 8, 'X2'),
      { kind: 'xfmr', x: 205, y: 300, w: 110, h: 96 },
      { kind: 'jci', x: -160, y: 80, w: 230, h: 116, text: 'FAC', pins: 16 },
      ...Array.from({ length: 8 }, (_, index) => ({ kind: 'relay', x: -28 + index * 16, y: 80, w: 15, h: 54 })),
      { kind: 'jci', x: -150, y: -170, w: 190, h: 110, text: 'IOM', pins: 13 },
      { kind: 'jci', x: 60, y: -170, w: 190, h: 110, text: 'IOM', pins: 13 },
      { kind: 'ground', x: -190, y: -340, w: 100, h: 18 },
    ],
  },
  'DUTY-4': {
    width: 950, height: 2200,
    rails: [[-150, -400, 400], [-420, -400, 400]],
    ducts: [1030, -640],
    items: [
      // 变频器用产品库模型（p1-cabinets.js 的 markProducts 放模型，这里只画底部压线板、格兰头和出线）；版位按模型 250 宽缩出来，底边和原来一样在 y = 190
      { kind: 'vfd', x: -200, y: 411, w: 250, h: 442, model: true },
      { kind: 'vfd', x: 200, y: 411, w: 250, h: 442, model: true },
      { ...terminals(0, -150, 16, 'X1'), s: 2, wide: 1.6, feed: true },
      ...['FQ31', 'FQ22', 'NO', 'NC', 'YY', 'YY', 'II', 'IO'].map((label, index) => ({ kind: 'module', x: -168 + index * 48, y: -420, w: 46, h: 134, d: 80, label, feed: true })),
      { kind: 'ground', x: -320, y: -700, w: 100, h: 18 },
    ],
  },
};
// 方案库里的 4# 柜（11-10）：方案库里 4# 柜是客户原有的柜子，下排导轨上那 8 个飞奕模块（FQ31 / FQ22 那一排）是园区「改造后」才有的，这里不画，导轨空出来（第 3 条方式一把 FQ24、FQ31 加装在这里）
CABINET_LAYOUTS['DUTY-4-OLD'] = { ...CABINET_LAYOUTS['DUTY-4'], items: CABINET_LAYOUTS['DUTY-4'].items.filter((it) => it.kind !== 'module') };

// 方案库第 3 条的 4# 柜（2026-11-13 用户：「柜子太大太空了，贴切实际一些，参考我给你的截图，包括布局」，现场照片是一台挂墙的变频器柜）：
//   800 × 1200（柜深 500，变频器模型深，浅了会顶到门），从上到下：顶上风扇 → 上线槽 → 一根导轨（客户原有的 QF1、QF2 变频器电源开关、X0 控制电源端子、
//   中间留空给飞奕的空气开关 / 开关电源 / FQ24 / FQ31（plans/a3.js 加装）、客户原有的中间继电器、X2 柜门按钮端子）→ 下线槽 → 两台变频器占满宽度
//   → X1 动力端子（变频器出线）→ 底线槽、接地排。坐标是图纸毫米、柜子中心为原点；plans/a3.js 按 main.js 给的 DUTY4.lay 取同一套位置
CABINET_LAYOUTS['DUTY-4-LIB'] = {
  width: 800, height: 1200,
  rails: [[380, -335, 335], [-380, -335, 335]],
  ducts: [490, 250, -480],
  items: [
    { kind: 'mcb', x: -296, y: 380, w: 54, h: 80, poles: 3, rating: 'C32' },
    { kind: 'mcb', x: -238, y: 380, w: 54, h: 80, poles: 3, rating: 'C32' },
    { ...terminals(-196, 380, 4, 'X0') },
    ...Array.from({ length: 6 }, (_, index) => ({ kind: 'relay', x: 62 + index * 16, y: 380, w: 15, h: 54 })),
    { ...terminals(250, 380, 16, 'X2') },
    { kind: 'vfd', x: -150, y: -33, w: 270, h: 477, model: true },
    { kind: 'vfd', x: 150, y: -33, w: 270, h: 477, model: true },
    { ...terminals(0, -380, 12, 'X1'), s: 1.4, wide: 1.3, feed: true },
    { kind: 'ground', x: -270, y: -545, w: 100, h: 18 },
  ],
};

// 柜内器件的进深（图纸毫米，从安装板正面算起）
const DEPTH = { xfmr: 88, wtee: 34, psuDr: 56, tempMod: 34, vfd: 230, module: 63, terminals: 42, rcd: 74, filter: 52, socket: 58, psu: 100, switch: 78, relay: 58, ai6: 60, jci: 62, aiz: 60, fuse: 62, mcb: 70, contactor: 60, tblock: 40, nbar: 12, gbar: 10, firebag: 60, power: 55, ground: 12, fq11: 60, w01: 38, fq12: 33, w01p: 31 };
const MODELS = { module: 'FQ2301', fq11: 'FQ11', w01: 'W01p01', fq12: 'FQ12', w01p: 'W01P' };
// 模型摆正：FQ2301 正面朝 +x，FQ11 / W01P 正面朝 -z、长边竖直；后两者在图上横放，转 90° 变成横向
// FQ12 / W01P 钣金外壳（由 STEP 转换）本身就是横放、正面朝 -z，只需转 180° 让正面朝外
const MODEL_ROTATION = { module: [0, -Math.PI / 2, 0], fq11: [0, Math.PI, Math.PI / 2], w01: [0, Math.PI, Math.PI / 2], fq12: [0, Math.PI, 0], w01p: [0, Math.PI, 0] };
// STEP 转换的模型颜色是正常的线性色，按线性读；其余模型见 extractParts 的说明
const LINEAR_COLOR = new Set(['FQ12', 'W01P']);

// 柜内指示灯：所有柜子共用一组 uniform。uOn 为「显示 → 指示灯」开关，uTime 为时间（秒），由渲染器每帧推进
export const cabinetLights = { uTime: { value: 0 }, uOn: { value: 1 } };
// 指示灯材质：顶点 blink = (方式, 相位)。方式 0 常亮（电源灯），1 慢闪（运行灯，约 1 秒一次），2 通讯灯（随机快闪），3 不亮（空口、告警灯）。
// 关掉时所有灯都是不亮的暗色灯珠
// halo 为灯珠前面的一圈光晕（加色混合，中心亮、边缘淡出，灯灭时不显示）
function ledMaterial(halo = false) {
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, ...(halo ? { blending: THREE.AdditiveBlending, depthWrite: false } : {}) });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, cabinetLights);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 blink;\nuniform float uTime;\nuniform float uOn;\nvarying float vLevel;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float lit = 1.0;
        if (blink.x > 2.5) lit = 0.0;  // 3：空着的口 / 告警灯，不亮
        else if (blink.x > 1.5) {
          float tick = floor(uTime * 14.0 + blink.y * 40.0);
          lit = step(0.42, fract(sin(tick * 12.9898 + blink.y * 78.233) * 43758.5453));
        } else if (blink.x > 0.5) lit = step(0.5, fract(uTime * 0.9 + blink.y));
        vLevel = mix(0.22, mix(0.3, 2.4, lit), uOn);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLevel;')
      .replace('#include <color_fragment>', halo
        ? '#include <color_fragment>\nfloat fall = 1.0 - smoothstep(0.0, 0.5, length(vUv - 0.5));\ndiffuseColor.rgb *= fall * fall * max(vLevel - 0.6, 0.0) * 0.9;'
        : '#include <color_fragment>\ndiffuseColor.rgb *= vLevel;');
    if (halo) shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUv = uv;');
    if (halo) shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vUv;');
  };
  material.customProgramCacheKey = () => halo ? 'cabinet-led-halo' : 'cabinet-led';
  return material;
}

let templates = null;
function loadTemplates() {
  if (templates) return templates;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const base = modelUrl('cabinet/');
  templates = Promise.all(Object.values(MODELS).map(name => loader.loadAsync(`${base}${name}.glb`).then(gltf => [name, extractParts(gltf.scene, LINEAR_COLOR.has(name))], () => [name, null])))
    .then(entries => Object.fromEntries(entries));
  return templates;
}
// 模型拆成 { color, geometry } 列表：顶点转成 float32（量化顶点直接变换会溢出），并带上网格的世界矩阵
function extractParts(scene, linear = false) {
  scene.updateMatrixWorld(true);
  const parts = [];
  scene.traverse(object => {
    if (!object.isMesh) return;
    const source = object.geometry, position = source.getAttribute('position'), normal = source.getAttribute('normal');
    const geometry = new THREE.BufferGeometry();
    const read = (attribute, size) => { const array = new Float32Array(attribute.count * size); for (let index = 0; index < attribute.count; index++) for (let axis = 0; axis < size; axis++) array[index * size + axis] = attribute.getComponent(index, axis); return new THREE.BufferAttribute(array, size); };
    geometry.setAttribute('position', read(position, 3));
    if (normal) geometry.setAttribute('normal', read(normal, 3));
    geometry.setIndex(source.index ? Array.from(source.index.array) : [...Array(position.count).keys()]);
    geometry.applyMatrix4(object.matrixWorld);
    if (!normal) geometry.computeVertexNormals();
    // 这几个模型导出时把 0～255 的色值直接除以 255 写成了线性色，按 sRGB 读回才是原本的颜色（RGB_76 是深灰）
    parts.push({ color: `#${linear ? object.material.color.getHexString() : object.material.color.getHexString(THREE.LinearSRGBColorSpace)}`, geometry });
  });
  const bounds = new THREE.Box3();
  for (const { geometry } of parts) { geometry.computeBoundingBox(); bounds.union(geometry.boundingBox); }
  return { parts, bounds };
}

// 生成柜内：安装板、导轨、线槽、各器件、器件到线槽的接线。返回的组先放程序建模部分，模型异步加载完再补进去
export function buildCabinetInterior(size, key, environmentMap) {
  const layout = CABINET_LAYOUTS[key];
  const group = new THREE.Group();
  group.name = `cabinet-interior-${key}`;
  if (!layout) { group.userData.ready = Promise.resolve(); group.userData.dispose = () => {}; return group; }
  const [width, height, depth] = size;
  const W = layout.width ?? 600, H = layout.height ?? 1000;  // 柜体宽、高（图纸毫米）
  const k = width / W;                                     // 图纸毫米 → 场景米
  const plateFront = -depth / 2 / k + 18;                  // 安装板正面（图纸毫米）
  const parts = { plastic: [], metal: [], led: [], halo: [] };
  const labels = [];
  const add = (kind, geometry, color, [x, y, z]) => {
    geometry.translate(x * k, y * k, z * k);
    const tint = new THREE.Color(color), count = geometry.getAttribute('position').count, colors = new Float32Array(count * 3);
    for (let index = 0; index < count; index++) colors.set([tint.r, tint.g, tint.b], index * 3);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts[kind].push(geometry.index ? geometry.toNonIndexed() : geometry);
  };
  // box(中心 x, y, 背面 z, 宽, 高, 深)：器件都从安装面往外长，传背面位置更直观
  const box = (x, y, back, w, h, d, color, kind = 'plastic') => add(kind, new THREE.BoxGeometry(w * k, h * k, d * k), color, [x, y, back + d / 2]);
  // 指示灯灯珠：mode 0 常亮、1 慢闪、2 通讯快闪，各灯相位错开
  let ledSerial = 0;
  const led = (x, y, z, r, color, mode, square = null) => {
    const before = parts.led.length;
    if (square) add('led', new THREE.BoxGeometry(square[0] * k, square[1] * k, 0.8 * k), color, [x, y, z]);
    else add('led', new THREE.CylinderGeometry(r * k, r * k, 1.2 * k, 10).rotateX(Math.PI / 2), color, [x, y, z]);
    const phase = (ledSerial++ * 0.618) % 1, haloSize = (square ? Math.max(...square) : r * 2) * 3.2;
    const halo = new THREE.PlaneGeometry(haloSize * k, haloSize * k);
    add('halo', halo, color, [x, y, z + 0.9]);
    for (const geometry of [...parts.led.slice(before), parts.halo.at(-1)]) {
      const count = geometry.getAttribute('position').count, blink = new Float32Array(count * 2);
      for (let index = 0; index < count; index++) blink.set([mode, phase], index * 2);
      geometry.setAttribute('blink', new THREE.BufferAttribute(blink, 2));
    }
  };
  const disc = (x, y, z, r, d, color, kind = 'metal', segments = 12) => add(kind, new THREE.CylinderGeometry(r * k, r * k, d * k, segments).rotateX(Math.PI / 2), color, [x, y, z]);
  // 一根导线：按折线点走，拐角处用圆弧过渡（弯曲半径取 6 毫米，不超过相邻两段各自的一半），整根一条管子
  // 每根线按 wireTag 记下折线（柜内局部坐标，米），供控制系统演示沿线播放流动动画
  const wirePaths = [];
  let wireTag = null;
  const wire = (points, color, radius = 0.9) => {
    const at = points.map(point => new THREE.Vector3(...point)).filter((point, index, all) => !index || point.distanceTo(all[index - 1]) > 0.3);
    if (at.length < 2) return;
    wirePaths.push({ tag: wireTag, points: at.map(point => point.clone().multiplyScalar(k)) });
    const path = new THREE.CurvePath();
    let from = at[0];
    for (let index = 1; index < at.length - 1; index++) {
      const corner = at[index], before = at[index - 1], after = at[index + 1];
      const bend = Math.min(6 * radius / 0.9, corner.distanceTo(before) / 2, corner.distanceTo(after) / 2);
      const entry = corner.clone().addScaledVector(before.clone().sub(corner).normalize(), bend);
      const exit = corner.clone().addScaledVector(after.clone().sub(corner).normalize(), bend);
      if (from.distanceTo(entry) > 1e-3) path.add(new THREE.LineCurve3(from, entry));
      path.add(new THREE.QuadraticBezierCurve3(entry, corner, exit));
      from = exit;
    }
    path.add(new THREE.LineCurve3(from, at.at(-1)));
    const geometry = new THREE.TubeGeometry(path, Math.max(2, (at.length - 1) * 6), radius, 6, false).scale(k, k, k);
    add('plastic', geometry, color, [0, 0, 0]);
  };
  const label = (text, x, y, z, w, h, color = '#f2f4f5', background = null) => labels.push({ text, x, y, z, w, h, color, background });

  // 安装板（镀锌板）、柜内壁不画（柜体本身已有）
  box(0, 0, plateFront - 3, W - 40, H - 40, 3, '#b8bec2', 'metal');
  // 35 毫米导轨：冲孔钢带
  const railBack = plateFront, railFront = plateFront + 7.5;
  for (const [y, x0, x1] of layout.rails) {
    box((x0 + x1) / 2, y, railBack, x1 - x0, 35, 7.5, '#c9ced2', 'metal');
    for (let x = x0 + 12; x < x1 - 6; x += 25) box(x, y, railFront - 0.2, 15, 5.5, 0.6, '#555b60', 'metal');
  }
  // 线槽：浅灰行线槽（槽体 + 盖板 + 两侧齿口），上下各行之间横走，左右两侧竖走
  const DUCT = 40, ductDepth = 60;
  const horizontalSpan = [-(W / 2 - 70), W / 2 - 70];
  for (const y of layout.ducts) {
    box(0, y, plateFront, horizontalSpan[1] - horizontalSpan[0], DUCT, ductDepth - 2, '#c5c9cc');
    box(0, y, plateFront + ductDepth - 2, horizontalSpan[1] - horizontalSpan[0] + 2, DUCT + 2, 2.5, '#d6d9db');
    for (let x = horizontalSpan[0] + 6; x < horizontalSpan[1] - 4; x += 12) for (const side of [-1, 1]) box(x, y + side * (DUCT / 2 - 0.4), plateFront + 8, 5, 1.2, ductDepth - 12, '#6d7377');
  }
  const top = Math.max(...layout.ducts), bottom = Math.min(...layout.ducts);
  for (const x of [-(W / 2 - 50), W / 2 - 50]) {
    box(x, (top + bottom) / 2, plateFront, DUCT, top - bottom + DUCT, ductDepth - 2, '#c5c9cc');
    box(x, (top + bottom) / 2, plateFront + ductDepth - 2, DUCT + 2, top - bottom + DUCT + 2, 2.5, '#d6d9db');
    for (let y = bottom + DUCT / 2 + 8; y < top - DUCT / 2 - 4; y += 12) box(x - Math.sign(x) * (DUCT / 2 - 0.4), y, plateFront + 8, 1.2, 5, ductDepth - 12, '#6d7377');
  }
  const ductAbove = y => Math.min(...layout.ducts.filter(value => value > y)) - DUCT / 2;
  const ductBelow = y => Math.max(...layout.ducts.filter(value => value < y)) + DUCT / 2;
  // 接线：器件上下端子引到相邻线槽的齿口（控制线蓝、红、黑、灰轮换）
  const WIRE_COLORS = ['#2457c5', '#c8302b', '#1d1f22', '#8a9197', '#2457c5', '#e3e5e6'];
  let wireSerial = 0;
  // 一根接线：从端子入线口沿 direction 引出一小段，再拐进上方或下方线槽（rowY 为器件所在行）
  const routeWire = (start, direction, rowY, index) => {
    const color = WIRE_COLORS[wireSerial++ % WIRE_COLORS.length];
    // 侧向出线的几根错开出线长度，拐弯后并排不重叠
    const out = start.clone().addScaledVector(direction, direction.y ? 8 : 6 + index * 3.5);
    const up = direction.y ? direction.y > 0 : start.y >= rowY;
    const end = up ? ductAbove(rowY) : ductBelow(rowY);
    if (!Number.isFinite(end)) return;
    wire([start.toArray(), out.toArray(), [out.x, end + (up ? 1 : -1), plateFront + 28 + (index % 3) * 6]], color);
  };
  // 一排端子的接线：xs 为各端子的 x，导线从端子上 / 下边缘（y ± edge）、进深 z 处的入线口竖直引出
  const leads = (xs, y, edge, z, sides = [1, -1]) => {
    for (const side of sides) xs.forEach((wx, index) => routeWire(new THREE.Vector3(wx, y + side * edge, z), new THREE.Vector3(0, side, 0), y, index));
  };
  const spread = (count, from, step) => Array.from({ length: count }, (_, index) => from + index * step);
  // 模型件（FQ2301 / FQ11 / W01P）的摆放：转正、缩放到图上外框，模型加载后统一合并
  const placements = [];
  // 明走接线的端点：变频器底部出线口（按出现顺序，左台在前）、放大端子排的上下入线口
  const feeds = { vfd: [], terminals: null };

  // 各器件的外框（柜内局部坐标，米），供控制系统演示高亮
  const itemBoxes = [];
  for (const [itemIndex, item] of layout.items.entries()) {
    const { kind, x, y, w, h } = item;
    const d = DEPTH[kind];
    const back = ['jci', 'switch', 'ground'].includes(kind) ? plateFront : railFront;
    const front = back + d;
    wireTag = `item:${itemIndex}`;
    const boxWidth = kind === 'terminals' ? item.n * 5.2 * (item.s ?? 1) * (item.wide ?? 1) + 8 : w ?? 40, boxHeight = kind === 'terminals' ? 46 * (item.s ?? 1) : h ?? 40;
    itemBoxes.push({ ...item, index: itemIndex, box: new THREE.Box3(new THREE.Vector3((x - boxWidth / 2) * k, (y - boxHeight / 2) * k, back * k), new THREE.Vector3((x + boxWidth / 2) * k, (y + boxHeight / 2) * k, (back + (item.d ?? d) * (kind === 'terminals' ? item.s ?? 1 : 1)) * k)) });
    if (MODELS[kind]) {
      placements.push({ kind, x, y, w, h, back, d: item.d ?? d, feed: item.feed, edge: item.edge, tops: [], index: itemIndex });
      // 模型件的接线等模型加载后按实际端子位置生成（见下方 connectorWires）
      if (kind === 'module') label(item.label, x, y + 4 * w / 31, back + (item.d ?? d) + 0.6, w - 4, 11 * w / 31, '#f2f4f5', '#3a3f44');
      continue;
    }
    switch (kind) {
      case 'terminals': {
        // 端子排：每片 5.2 毫米宽，灰色片 + 上下两个压线螺钉 + 中间白色标记条，两端黑色端板和标签
        // s 为放大倍数、wide 为端子片再加宽的倍数（展示用），feed 为接线另行生成（见下方「变频器 → 端子 → 模块」）
        const t = item.s ?? 1, depth = d * t;
        const pitch = 5.2 * t * (item.wide ?? 1), x0 = x - (item.n * pitch) / 2;
        box(x0 - 2 * t, y, back, 3 * t, 46 * t, depth - 4 * t, '#2b2f33');
        box(x0 + item.n * pitch + 2 * t, y, back, 3 * t, 46 * t, depth - 4 * t, '#2b2f33');
        for (let index = 0; index < item.n; index++) {
          const cx = x0 + pitch * (index + 0.5);
          box(cx, y, back, pitch - 0.35 * t, 46 * t, depth, '#9aa1a6');
          box(cx, y, back, pitch - 0.35 * t, 30 * t, depth + 3 * t, '#8d949a');
          for (const side of [-1, 1]) disc(cx, y + side * 17 * t, back + depth + 0.4 * t, 1.6 * t, t, '#3c4146');
          box(cx, y, back + depth + 3 * t, pitch - 1.2 * t, 9 * t, 0.8 * t, '#f4f5f2');
        }
        label(item.label, x0 - 9 * t, y + 30 * t, back + depth, 14 * t, 8 * t, '#1d1f22');
        const xs = spread(item.n, x0 + pitch / 2, pitch), entry = back + depth - 8 * t;
        if (item.feed) feeds.terminals = { xs, top: y + 23 * t, bottom: y - 23 * t, z: entry };
        // 每片端子上下各一根线，从端子片上下端的入线口进
        else leads(xs, y, 23, entry);
        break;
      }
      case 'rcd': {
        // 漏电保护断路器（2P）：白色壳体、中部凸台、深色拨杆、黄色试验按钮，上下进出线螺钉
        box(x, y, back, w, h, d * 0.75, '#eceeef');
        box(x, y, back + d * 0.75, w * 0.92, h * 0.46, d * 0.25, '#f4f5f6');
        box(x - w * 0.2, y + 4, back + d, 12, 22, 7, '#2d3236');
        disc(x + w * 0.28, y - h * 0.12, back + d + 0.5, 4, 2, '#e8c22a', 'plastic');
        for (const side of [-1, 1]) for (const offset of [-0.25, 0.25]) disc(x + w * offset, y + side * h * 0.38, back + d * 0.75 + 0.4, 3, 1, '#9da3a8');
        label('NXBLE-63', x, y - h * 0.3, back + d * 0.75 + 0.2, w * 0.7, 7, '#3b4247');
        leads([x - w * 0.25, x + w * 0.25], y, h / 2, back + d * 0.75 - 8);
        break;
      }
      case 'filter': {
        // 电源滤波器：银色金属盒、两侧固定耳，上下 N'G'L' / NGL 接线柱
        box(x, y, back, w, h, d, '#b7bcc0', 'metal');
        for (const side of [-1, 1]) box(x + side * (w / 2 + 6), y, back, 12, 18, 1.5, '#a9aeb2', 'metal');
        for (const side of [-1, 1]) for (let index = -1; index <= 1; index++) {
          box(x + index * w * 0.28, y + side * (h / 2 + 7), back, 9, 14, d * 0.6, '#2b2f33');
          disc(x + index * w * 0.28, y + side * (h / 2 + 7), back + d * 0.6 + 0.4, 2.4, 1, '#c9a13b');
        }
        label('POWER FILTER', x, y + 6, back + d + 0.2, w * 0.86, 8, '#24292d');
        leads([-1, 0, 1].map(index => x + index * w * 0.28), y, h / 2 + 14, back + d * 0.6 - 4);
        break;
      }
      case 'socket': {
        // 导轨插座：白色模块，正面五孔插座面
        box(x, y, back, w, h, d * 0.8, '#eef0f1');
        box(x, y, back + d * 0.8, w * 0.86, h * 0.5, d * 0.2, '#f6f7f7');
        for (const [dx, dy] of [[-6, 9], [6, 9], [-6, -2], [6, -2], [0, -12]]) box(x + dx, y + dy, back + d - 0.6, 2, 5, 1.2, '#2b2f33');
        // 上进线螺钉（L、N），下端无出线
        for (const dx of [-8, 8]) disc(x + dx, y + h / 2 - 6, back + d * 0.8 + 0.4, 2, 1, '#9da3a8');
        leads([x - 8, x + 8], y, h / 2, back + d * 0.8 - 6, [1]);
        break;
      }
      case 'psu': {
        // 明纬 120W 导轨电源：铝壳、正面散热槽、绿色指示灯、电位器，上下接线端子
        box(x, y, back, w, h, d, '#c4c8cb', 'metal');
        for (let index = 0; index < 9; index++) box(x, y + h / 2 - 10 - index * 4, back + d + 0.2, w * 0.7, 1.4, 0.6, '#6d7377', 'metal');
        led(x - w * 0.22, y + h * 0.05, back + d + 0.6, 2, '#52f07a', 0);
        disc(x + w * 0.22, y + h * 0.05, back + d + 0.6, 2.4, 1.4, '#3a3f44', 'plastic');
        for (const side of [-1, 1]) {
          box(x, y + side * (h / 2 - 7), back + d - 8, w - 4, 12, 9, '#2b2f33');
          for (let index = 0; index < 4; index++) disc(x - w * 0.36 + index * w * 0.24, y + side * (h / 2 - 7), back + d + 1.4, 2, 1, '#c9a13b');
        }
        label('MEAN WELL', x, y - h * 0.18, back + d + 0.2, w * 0.86, 7, '#1b4f9c');
        label('120-24', x, y - h * 0.28, back + d + 0.2, w * 0.6, 6, '#24292d');
        leads(spread(4, x - w * 0.36, w * 0.24), y, h / 2, back + d - 4);
        break;
      }
      case 'switch': {
        // 10 口工业交换机：深灰金属壳、两排网口（带绿/黄灯）、电源端子与指示灯
        box(x, y, back, w, h, d, '#3c4249', 'metal');
        box(x, y, back + d, w - 6, h - 6, 0.8, '#454c54', 'metal');
        for (let row = 0; row < 2; row++) for (let index = 0; index < 5; index++) {
          const px = x - w * 0.36 + index * 17, py = y - 18 + row * 22;
          box(px, py, back + d - 6, 14, 12, 7, '#1a1c1e');
          // 网口灯：插了网线的口绿灯常亮（连接）、黄灯快闪（数据），空口不亮
          const linked = row === 0 && index < 4;
          led(px - 4, py + 8, back + d + 0.4, 0, '#47e06a', linked ? 0 : 3, [3, 2]);
          led(px + 4, py + 8, back + d + 0.4, 0, '#f2b632', linked ? 2 : 3, [3, 2]);
        }
        box(x + w * 0.33, y - 7, back + d - 4, 30, 14, 5, '#1f8a3b');
        // 面板灯：PWR 常亮、SYS 慢闪、告警灯不亮
        [['#47e06a', 0], ['#47e06a', 1], ['#ff7a3a', 3]].forEach(([color, mode], index) => led(x + w * 0.42, y + 30 - index * 9, back + d + 0.5, 2, color, mode));
        label('10 口工业交换机', x - w * 0.12, y + h * 0.36, back + d + 0.9, w * 0.62, 11, '#e6e9eb');
        // 电源线从绿色电源端子上沿引出；网口插上网线（水晶头 + 灰蓝网线），向下进线槽
        leads([x + w * 0.33 - 8, x + w * 0.33 + 8], y - 7, 7, back + d - 1, [1]);
        for (let index = 0; index < 4; index++) {
          const px = x - w * 0.36 + index * 17, py = y - 18, color = index % 2 ? '#3d6fd6' : '#9aa3aa';
          box(px, py, back + d - 2, 11, 9, 14, '#d9e2e8');
          const end = ductBelow(y);
          wire([[px, py, back + d + 12], [px, py - 12, back + d + 18], [px, end - 1, plateFront + 34 + index * 4]], color, 2.2);
        }
        break;
      }
      case 'relay': {
        // 继电器：黑色底座 + 透明罩继电器（用淡蓝灰表示）
        box(x, y, back, w, h, d * 0.45, '#2b2f33');
        box(x, y + 2, back + d * 0.45, w * 0.85, h * 0.62, d * 0.55, '#9fb3c2');
        for (const side of [-1, 1]) disc(x, y + side * (h / 2 - 5), back + d * 0.45 + 0.4, 2, 1, '#c9a13b');
        leads([x], y, h / 2, back + d * 0.45 - 4);
        break;
      }
      case 'psuDr': {
        // 明纬导轨电源（小型 24V）：深灰塑壳、正面台阶、蓝色电源灯，上下接线端子
        box(x, y, back, w, h, d * 0.7, '#3b3f44');
        box(x, y, back + d * 0.7, w * 0.9, h * 0.5, d * 0.3, '#45494e');
        led(x, y + h * 0.18, back + d + 0.5, 2, '#3fa2ff', 0);
        for (const side of [-1, 1]) for (const offset of [-0.25, 0.25]) disc(x + w * offset, y + side * (h / 2 - 6), back + d * 0.7 + 0.4, 2.2, 1, '#9da3a8');
        label('MEAN WELL', x, y - h * 0.08, back + d + 0.2, w * 0.86, 5, '#d8dde1');
        label('24V', x, y - h * 0.18, back + d + 0.2, w * 0.5, 5, '#d8dde1');
        leads([x - w * 0.25, x + w * 0.25], y, h / 2, back + d * 0.7 - 6);
        break;
      }
      case 'tempMod': {
        // 温度采集模块（4 路 PT100、RS485）：天蓝色壳体、白色面签（温度采集模块）、电源灯，上下两排绿色插拔端子
        box(x, y, back, w, h * 0.72, d, '#3d8fd6');
        box(x, y, back + d, w * 0.84, h * 0.5, 0.8, '#f4f6f8');
        for (const side of [-1, 1]) {
          box(x, y + side * h * 0.43, back, w * 0.92, h * 0.14, d * 0.8, '#e9ecee');
          box(x, y + side * h * 0.43, back + d * 0.8, w * 0.92, h * 0.1, 6, '#2fa14a');
          for (let index = 0; index < 9; index++) disc(x - w * 0.4 + index * w * 0.1, y + side * h * 0.43, back + d * 0.8 + 6.4, 1.5, 1, '#c9a13b');
        }
        led(x - w * 0.25, y + h * 0.18, back + d + 1, 1.8, '#52f07a', 1);
        label('温度采集模块', x, y + h * 0.04, back + d + 1.2, w * 0.66, 10, '#24292d');
        leads(spread(9, x - w * 0.4, w * 0.1), y, h * 0.49, back + d * 0.8 + 3);
        break;
      }
      case 'ai6': {
        // 6 路模拟量输入模块：浅灰壳、上下两排绿色插拔端子、状态灯
        box(x, y, back, w * 0.75, h * 0.66, d, '#d9dcde');
        for (const side of [-1, 1]) {
          box(x, y + side * h * 0.4, back, w, h * 0.2, d * 0.7, '#cfd2d4');
          box(x, y + side * h * 0.4, back + d * 0.7, w * 0.9, h * 0.12, 6, '#2fa14a');
          for (let index = 0; index < 9; index++) disc(x - w * 0.4 + index * w * 0.1, y + side * h * 0.4, back + d * 0.7 + 6.4, 1.5, 1, '#c9a13b');
        }
        // 6 路通道灯：接了传感器的前 4 路慢闪采样，后 2 路空着不亮
        for (let index = 0; index < 6; index++) led(x - w * 0.25 + index * w * 0.1, y + h * 0.22, back + d + 0.4, 1.5, '#52f07a', index < 4 ? 1 : 3);
        label('6路模拟量输入', x, y - 2, back + d + 0.2, w * 0.66, 10, '#24292d');
        leads(spread(6, x - w * 0.4, w * 0.1), y, h * 0.46, back + d * 0.7 + 3);
        break;
      }
      case 'fuse': {
        // RT18-32X 熔断器座：浅灰壳，中间红色熔断指示窗，上下压线螺钉
        box(x, y, back, w - 0.6, h, d, '#d4d8dc');
        box(x, y + h * 0.05, back + d, w * 0.7, h * 0.13, 0.6, '#d8262b');
        for (const side of [-1, 1]) disc(x, y + side * h * 0.38, back + d + 0.3, 3, 1, '#9aa0a5');
        label('RT18-32X', x, y + h * 0.25, back + d + 0.2, w * 0.85, 3.5, '#4a4f54');
        leads([x], y, h / 2, back + d * 0.6);
        break;
      }
      case 'mcb': {
        // 正泰 NXB-63 小型断路器：白壳，蓝色拨杆，上下压线螺钉，正面 CHNT 标识
        const poles = item.poles ?? 1, pw = w / poles;
        for (let pole = 0; pole < poles; pole++) {
          const px = x - w / 2 + pw * (pole + 0.5);
          box(px, y, back, pw - 0.6, h, d, '#f3f4f2');
          box(px, y - h * 0.05, back + d, pw * 0.62, h * 0.24, 9, '#2a63c9');
          box(px, y + h * 0.17, back + d, pw * 0.9, h * 0.07, 0.6, '#2a63c9');
          for (const side of [-1, 1]) disc(px, y + side * h * 0.4, back + d + 0.3, 3, 1, '#9aa0a5');
          label('CHNT', px, y + h * 0.17, back + d + 0.7, pw * 0.75, 4, '#ffffff');
          label(`NXB-63 ${item.rating ?? ''}`, px, y + h * 0.08, back + d + 0.2, pw * 0.85, 3, '#3a3f44');
          leads([px], y, h / 2, back + d * 0.6);
        }
        break;
      }
      case 'nbar': {
        // N 线铜排：竖装黄铜条，两端橙色绝缘子，一排压线螺钉
        box(x, y, back, w, h, 8, '#c08a3e', 'metal');
        for (const side of [-1, 1]) disc(x, y + side * (h / 2 + 4), back + 6, w * 0.45, 12, '#d96a2a');
        for (let index = 0; index < 6; index++) disc(x, y - h * 0.36 + index * h * 0.144, back + 9, 4, 3, '#d4a54e');
        break;
      }
      case 'gbar': {
        // 接地铜排（顶部横装）
        box(x, y, plateFront, w, h, 6, '#b9bdc0', 'metal');
        box(x, y, plateFront + 6, w * 0.8, h * 0.55, 4, '#c08a3e', 'metal');
        for (let index = 0; index < 5; index++) disc(x - w * 0.3 + index * w * 0.15, y, plateFront + 10.5, 3.5, 2, '#d4a54e');
        break;
      }
      case 'contactor': {
        // 德力西 CDCH8s 模块化接触器（2NO，25A）：白壳，上下压线端子，正面 DELIXI 红字、触点示意图、O+F 小窗
        box(x, y, back, w - 0.6, h, d, '#f4f5f3');
        box(x, y, back + d, w * 0.9, h * 0.55, 1.2, '#f8f8f6');
        label('DELIXI', x - w * 0.12, y + h * 0.2, back + d + 1.4, w * 0.5, 4.5, '#d3262b');
        label('CDCH8s 25', x - w * 0.12, y + h * 0.1, back + d + 1.4, w * 0.55, 3, '#3a3f44');
        box(x + w * 0.22, y + h * 0.12, back + d + 1.2, w * 0.16, w * 0.1, 0.6, '#3a1d1d');
        for (const side of [-1, 1]) for (const dx of [-0.25, 0, 0.25]) disc(x + dx * w, y + side * h * 0.42, back + d * 0.9, 2.4, 1, '#9aa0a5');
        label('25A', x - w * 0.25, y - h * 0.28, back + d + 1.4, w * 0.3, 3.5, '#3a3f44');
        leads(spread(3, x - w * 0.25, w * 0.25), y, h / 2, back + d * 0.8);
        break;
      }
      case 'tblock': {
        // 黑色组合接线端子：每片带白色线号管，上下两排螺钉
        const n = item.n ?? 8, pitch = w / n;
        for (let index = 0; index < n; index++) {
          const tx = x - w / 2 + pitch * (index + 0.5);
          box(tx, y, back, pitch - 0.5, h, d * 0.7, '#25292d');
          for (const side of [-1, 1]) {
            disc(tx, y + side * h * 0.22, back + d * 0.7 + 0.3, 2.2, 1, '#aeb3b7');
            box(tx, y + side * h * 0.46, back + d * 0.7, pitch * 0.55, h * 0.18, 4, '#f2f3f1');
          }
        }
        box(x + w / 2 + 3, y, back, 5, h, d * 0.7, '#f2f3f1');
        leads(spread(n, x - w / 2 + pitch / 2, pitch), y, h / 2, back + d * 0.7);
        break;
      }
      case 'firebag': {
        // 阻火包：白色编织布袋，红色印字，堆在柜底
        box(x, y, plateFront, w, h, 60, '#ecebe6', 'plastic');
        box(x - w * 0.05, y + h * 0.3, plateFront, w * 0.85, h * 0.25, 64, '#e3e2dc', 'plastic');
        label('阻火包-250型', x, y + h * 0.05, plateFront + 60.4, w * 0.5, 13, '#d34a4a');
        label('执行标准：GB23864-2023', x, y - h * 0.22, plateFront + 60.4, w * 0.55, 7, '#d34a4a');
        break;
      }
      case 'aiz': {
        // 中盛科技模拟量输入模块（按现场照片）：米白色导轨壳，四角挂耳带安装孔；正面黑色铭牌（金色圆标、「模拟量输入模块」、
        // 量程勾选格、上下 AI± 端子标注）；上下各一排 9 位绿色插拔端子，下沿透出绿色电源灯
        const ivory = '#e4e0d2';
        box(x, y, back, w * 0.82, h * 0.7, d, ivory);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          box(x + sx * w * 0.41, y + sy * h * 0.3, back, w * 0.18, h * 0.12, d * 0.55, ivory);
          disc(x + sx * w * 0.43, y + sy * h * 0.3, back + d * 0.55 + 0.2, 3.2, 1, '#2b2f33');
        }
        box(x, y + h * 0.02, back + d, w * 0.62, h * 0.5, 0.6, '#1e2124');
        disc(x, y + h * 0.13, back + d + 0.7, 7, 0.5, '#c9962e');
        disc(x, y + h * 0.13, back + d + 0.9, 4.5, 0.5, '#1e2124');
        label('中盛科技', x, y + h * 0.04, back + d + 0.8, w * 0.42, 7, '#d6a43c');
        label('模拟量输入模块', x, y - h * 0.02, back + d + 0.8, w * 0.5, 6, '#e7e9ea');
        for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) box(x - w * 0.22 + col * w * 0.2, y - h * 0.09 - row * 5, back + d + 0.6, 2.5, 2.5, 0.4, row === 1 && col === 2 ? '#d98a52' : '#d9dcde');
        for (const side of [-1, 1]) {
          for (let index = 0; index < 4; index++) box(x - w * 0.22 + index * w * 0.145, y + side * h * 0.2, back + d + 0.6, w * 0.12, 4, 0.4, '#5d6166');
          box(x, y + side * h * 0.43, back, w * 0.74, h * 0.15, d * 0.8, '#3fa24c');
          for (let index = 0; index < 9; index++) {
            disc(x - w * 0.32 + index * w * 0.08, y + side * h * 0.43, back + d * 0.8 + 0.3, 2.4, 1, '#c9a13b');
            box(x - w * 0.32 + index * w * 0.08, y + side * h * 0.43 - side * 5.5, back + d * 0.8, 3, 1.6, 0.6, '#2c7a36');
          }
        }
        led(x - w * 0.28, y - h * 0.33, back + d * 0.82, 2.2, '#52f07a', 0);
        leads(spread(9, x - w * 0.32, w * 0.08), y, h * 0.5, back + d * 0.8 - 2);
        break;
      }
      case 'jci': {
        // 江森控制器（原有）：浅灰外壳、显示窗、按键和上下两排接线端子
        box(x, y, back, w, h, d, '#d7dadc');
        box(x - w * 0.18, y + h * 0.1, back + d, w * 0.36, h * 0.3, 1, '#1d2730');
        for (let index = 0; index < 4; index++) disc(x + w * 0.1 + index * 14, y + h * 0.1, back + d + 0.6, 4, 1.4, '#7a8288', 'plastic');
        // 控制器 RUN（慢闪）、BUS（通讯快闪）、PWR（常亮）
        [['#52f07a', 1], ['#f2b632', 2], ['#52f07a', 0]].forEach(([color, mode], index) => led(x + w * 0.1 + index * 14, y + h * 0.1 - 16, back + d + 0.6, 2, color, mode));
        for (const side of [-1, 1]) {
          box(x, y + side * (h / 2 - 8), back + d, w - 20, 10, 4, '#2b2f33');
          for (let index = 0; index < 18; index++) disc(x - w / 2 + 18 + index * 12.5, y + side * (h / 2 - 8), back + d + 4.4, 1.8, 1, '#c9a13b');
        }
        label('Johnson Controls', x - w * 0.18, y - h * 0.22, back + d + 0.2, w * 0.4, 9, '#1b4f9c');
        leads(spread(9, x - w / 2 + 18, 25), y, h / 2 - 3, back + d + 2);
        break;
      }
      case 'xfmr': {
        // 控制变压器（BK 系列）：灰白铁壳、正面蓝色铭牌、顶上一排接线螺钉（照 04）
        box(x, y, back, w, h, d, '#e2e4e2', 'metal');
        box(x, y - h * 0.06, back + d, w * 0.8, h * 0.46, 0.6, '#2d5fa8');
        label('BK-100', x, y + h * 0.04, back + d + 0.8, w * 0.6, 13, '#ffffff');
        label('控制变压器', x, y - h * 0.16, back + d + 0.8, w * 0.66, 10, '#ffffff');
        box(x, y + h / 2 - 9, back + d - 8, w - 10, 15, 11, '#2b2f33');
        for (let index = 0; index < 6; index++) disc(x - w * 0.36 + index * w * 0.144, y + h / 2 - 9, back + d + 3.4, 2.4, 1, '#c9a13b');
        leads(spread(6, x - w * 0.36, w * 0.144), y, h / 2, back + d - 4, [-1]);
        break;
      }
      case 'wtee': {
        // WTEE 中央空调三通转换器（54 × 82 × 32，照 04）：黑色壳体、顶上两颗指示灯、白色编号贴纸、底部绿色 4 位插拔端子
        box(x, y, back, w, h, d, '#1f2326');
        box(x, y + h * 0.16, back + d, w * 0.78, h * 0.24, 0.5, '#f2f2ee');
        label(item.text ?? '', x, y + h * 0.16, back + d + 0.7, w * 0.6, 12, '#c8302b');
        label('WTEE', x, y - h * 0.1, back + d + 0.4, w * 0.8, 8, '#d9dde0');
        [['#52f07a', 0], ['#52f07a', 2]].forEach(([color, mode], index) => led(x - 9 + index * 18, y + h / 2 - 9, back + d + 0.6, 2.2, color, mode));
        box(x, y - h / 2 + 8, back + d - 4, w - 6, 14, 10, '#2f9a4a');
        for (let index = 0; index < 4; index++) disc(x - w * 0.33 + index * w * 0.22, y - h / 2 + 8, back + d + 6.4, 2, 1, '#c9d0d4');
        leads(spread(4, x - w * 0.33, w * 0.22), y, h / 2, back + d - 4, [-1]);
        break;
      }
      case 'power': {
        // 电源管理模块：小型白色壳体、指示灯，底部插拔端子
        box(x, y + 6, back, w, h - 12, d, '#eef0f1');
        box(x, y - h / 2 + 6, back, w, 12, d * 0.7, '#2fa14a');
        // 电源管理：红色电源灯常亮，两个绿灯为运行（慢闪）和 485 通讯（快闪）
        [['#ff5a4a', 0], ['#52f07a', 1], ['#52f07a', 2]].forEach(([color, mode], index) => led(x + 12, y + 20 - index * 10, back + d + 0.4, 2, color, mode));
        for (let index = 0; index < 4; index++) disc(x - 15 + index * 10, y - h / 2 + 6, back + d * 0.7 + 0.4, 1.8, 1, '#c9a13b');
        leads(spread(4, x - 15, 10), y, h / 2, back + d * 0.7 - 4, [-1]);
        break;
      }
      case 'vfd': {
        if (item.model) { // 机壳用产品库模型（见 p1-cabinets.js），这里只留底部压线板、格兰头和出线
          const bottom = y - h / 2;
          box(x, bottom - 6, back + 8, w * 0.9, 12, d * 0.45, '#b9bec1', 'metal');
          for (let index = 0; index < 6; index++) {
            const gx = x + (index - 2.5) * 22;
            add('metal', new THREE.CylinderGeometry(6.5 * k, 6.5 * k, 14 * k, 12), '#d9dcde', [gx, bottom - 19, back + 40]);
            feeds.vfd.push(new THREE.Vector3(gx, bottom - 26, back + 40));
          }
          break;
        }
        // ABB ACS550 变频器（按现场照片）：白色机壳、顶部圆弧顶盖，正面中间一条竖向分段装饰条，上端展开成操作面板（ABB 红字、ACS550、小屏和按键），
        // 面板下方贴二维码铭牌，两侧各一条弧形压线，下部约 1/4 处是端子盖分缝，分缝上方贴黄色有电警示，侧面后部为深灰散热片，底部压线板和格兰头出线
        const f = back + d, bottom = y - h / 2, split = bottom + h * 0.235, shell = back + d * 0.3;
        box(x, y, back, w - 6, h - 10, d * 0.3, '#4a4f54', 'metal');
        for (const side of [-1, 1]) for (let index = 0; index < 28; index++) box(x + side * (w / 2 - 3.5), y + h * 0.42 - index * h * 0.026, back + 4, 1.6, h * 0.014, d * 0.3 - 8, '#24282c', 'metal');
        box(x, (split + y + h / 2 - 20) / 2, shell, w, y + h / 2 - 20 - split, d * 0.7, '#ecedea');
        box(x, (bottom + split) / 2, shell, w + 2, split - bottom - 2, d * 0.7 + 2, '#eeefec');
        box(x, split, f - 5, w + 2.5, 3.2, 7, '#a3a7a4');
        // 顶部圆弧顶盖：半圆柱横放、竖向压扁
        const radius = d * 0.35;
        add('plastic', new THREE.CylinderGeometry(radius * k, radius * k, w * k, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 28 / radius, 1), '#ecedea', [x, y + h / 2 - 20, shell + radius]);
        // 中间竖向装饰条：下部为一节节分段，上部逐级展开成操作面板的托座
        const spineW = w * 0.2;
        box(x, (bottom + 6 + y + h * 0.25) / 2, f, spineW, y + h * 0.25 - bottom - 6, 3, '#f3f4f1');
        for (let ty = y + h * 0.22; ty > bottom + 20; ty -= 38) {
          box(x, ty, f + 3, spineW * 0.9, 33, 1.6, '#f8f9f6');
          box(x, ty - 18, f + 3, spineW * 0.9, 1.4, 1.8, '#bfc3bf');
        }
        for (let step = 0; step < 6; step++) box(x, y + h * 0.25 + (step + 0.5) * h * 0.031, f, spineW + (w * 0.46 - spineW) * (step + 1) / 6, h * 0.032, 3, '#f3f4f1');
        box(x, y + h * 0.455, f, w * 0.46, h * 0.03, 3, '#f3f4f1');
        // 操作面板
        box(x, y + h * 0.375, f + 3, w * 0.32, h * 0.115, 3, '#e3e5e1');
        box(x, y + h * 0.395, f + 6, w * 0.24, h * 0.058, 1, '#d4d7d2');
        box(x, y + h * 0.398, f + 7, w * 0.13, h * 0.03, 0.6, '#c7cec2');
        box(x + w * 0.05, y + h * 0.338, f + 6, w * 0.09, h * 0.016, 1, '#bcc0bb');
        label('ABB', x - w * 0.12, y + h * 0.448, f + 3.6, w * 0.1, h * 0.018, '#e2231a');
        label('ACS550', x + w * 0.09, y + h * 0.448, f + 3.6, w * 0.13, h * 0.013, '#8c918d');
        led(x - w * 0.06, y + h * 0.338, f + 7, 1.8, '#52f07a', 0);
        led(x - w * 0.025, y + h * 0.338, f + 7, 1.8, '#52f07a', 1);
        // 二维码铭牌
        box(x, y + h * 0.27, f + 3, w * 0.17, h * 0.032, 0.5, '#f9f9f9');
        box(x + w * 0.045, y + h * 0.27, f + 3.6, h * 0.024, h * 0.024, 0.4, '#25282a');
        disc(x - w * 0.045, y + h * 0.27, f + 3.8, h * 0.01, 0.4, '#b9c4cf', 'plastic', 16);
        // 有电警示（黄底黑边三角）
        const triangle = (r, z, color) => add('plastic', new THREE.CylinderGeometry(r * k, r * k, 0.5 * k, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), color, [x, split + 42, z]);
        triangle(15, f + 4.8, '#1d1f22'); triangle(12, f + 5.2, '#f2d21b');
        box(x, split + 40, f + 5.6, 2.2, 9, 0.4, '#1d1f22');
        // 两侧弧形压线：从机壳上部外侧向下收到装饰条旁，端子盖上再竖直往下
        for (const side of [-1, 1]) {
          const curve = new THREE.QuadraticBezierCurve(new THREE.Vector2(x + side * w * 0.47, y + h * 0.1), new THREE.Vector2(x + side * w * 0.4, split + h * 0.12), new THREE.Vector2(x + side * w * 0.2, split + 6));
          wire(curve.getPoints(12).map(point => [point.x, point.y, f + 0.4]), '#c3c6c2', 0.7);
          wire([[x + side * w * 0.2, split - 6, f + 1.4], [x + side * w * 0.2, bottom + 8, f + 1.4]], '#c3c6c2', 0.7);
        }
        // 底部压线板、格兰头和 6 根出线（接到端子排上排，见下方）
        box(x, bottom - 6, back + 8, w * 0.9, 12, d * 0.45, '#b9bec1', 'metal');
        for (let index = 0; index < 6; index++) {
          const gx = x + (index - 2.5) * 22;
          add('metal', new THREE.CylinderGeometry(6.5 * k, 6.5 * k, 14 * k, 12), '#d9dcde', [gx, bottom - 19, back + 40]);
          feeds.vfd.push(new THREE.Vector3(gx, bottom - 26, back + 40));
        }
        break;
      }
      case 'ground': {
        // 接地铜排：绝缘支柱上的紫铜排、一排螺钉，黄绿接地线引出
        for (const side of [-1, 1]) box(x + side * (w / 2 - 6), y, back, 10, h + 4, 14, '#c43a2a');
        box(x, y, back + 14, w, h, 6, '#c9824a', 'metal');
        for (let index = 0; index < 8; index++) disc(x - w / 2 + 10 + index * 11.4, y, back + 20.5, 2.6, 1.6, '#d9dcde');
        break;
      }
    }
  }

  // 变频器 → 端子：每台 6 根线从格兰头竖直下来，在端子上方横走到对应端子再落下（左台接 1～6 号、右台接 7～12 号）。
  // 靠里的线在上层拐弯、靠外的在下层，左右各自成束不交叉
  const VFD_COLORS = ['#6b3e1f', '#1d1f22', '#8a9197', '#2457c5', '#e3e5e6', '#c8302b'];
  if (feeds.terminals && feeds.vfd.length) {
    const { xs, top, z } = feeds.terminals, span = feeds.vfd[0].y - top;
    feeds.vfd.forEach((start, index) => {
      wireTag = `vfd:${index}`;
      const tx = xs[index];
      if (tx === undefined) return;
      const inner = index < 6 ? index : 11 - index, level = top + span * (0.3 + inner * 0.07);
      wire([start.toArray(), [start.x, level, start.z], [tx, level, start.z], [tx, top + 14, z], [tx, top, z]], VFD_COLORS[index % 6], 1.5);
    });
  }

  // 程序建模部分合并成两个网格：塑料件（哑光）与金属件
  const materials = [];
  const meshFrom = (geometries, material) => {
    if (!geometries.length) return;
    const geometry = mergeGeometries(geometries, false);
    for (const item of geometries) item.dispose();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData.ownMaterial = true;
    mesh.renderOrder = 23;  // 总览（X 光）里管线设备在深度重置之后按透明队列画，柜内材质也走透明队列（不透明度 1），排在柜体之后才不被盖住
    group.add(mesh);
    materials.push(material);
  };
  const plasticMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.02, envMap: environmentMap, envMapIntensity: 0.7, transparent: true });
  meshFrom(parts.plastic, plasticMaterial);
  meshFrom(parts.metal, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55, envMap: environmentMap, envMapIntensity: 1.0, transparent: true }));
  meshFrom(parts.led, ledMaterial());
  meshFrom(parts.halo, ledMaterial(true));
  parts.led = []; parts.halo = [];  // 模型件上的指示灯等模型加载后再合并一次
  if (labels.length) group.add(labelMesh(labels, k, materials));
  if (layout.uplink) group.add(uplinkMesh(layout.uplink, k, railFront + 90, materials));

  // 模型件的接线：从模型上真实的接线端子引出。端子位置取模型里对应颜色零件的包围盒（图纸毫米）：
  // FQ2301 顶部的绿色、黑色插拔端子向上出线，底部四个白色插座向下出线；FQ11 / W01P 侧面的绿色端子排向外出线再拐到线槽
  const boundsOf = geometries => {
    const bounds = new THREE.Box3();
    for (const geometry of geometries) { geometry.computeBoundingBox(); bounds.union(geometry.boundingBox); }
    return new THREE.Box3(bounds.min.divideScalar(k), bounds.max.divideScalar(k));
  };
  const connectorWires = (placement, instance) => {
    const byColor = color => instance.filter(part => part.color === color).map(part => part.geometry);
    const whole = boundsOf(instance.map(part => part.geometry)), middle = whole.getCenter(new THREE.Vector3());
    if (placement.kind === 'module') {
      // 黑色零件里最大的是外壳，其余是插拔端子
      const black = instance.filter(part => part.color === '#333333').sort((a, b) => boundsOf([b.geometry]).getSize(new THREE.Vector3()).lengthSq() - boundsOf([a.geometry]).getSize(new THREE.Vector3()).lengthSq()).slice(1).map(part => part.geometry);
      [...byColor('#66cc00'), ...black].forEach((geometry, index) => {
        const box = boundsOf([geometry]), center = box.getCenter(new THREE.Vector3());
        if (center.y < middle.y) return;
        if (placement.feed) { placement.tops.push(new THREE.Vector3(center.x, box.max.y - 0.8, center.z)); return; }
        routeWire(new THREE.Vector3(center.x, box.max.y - 0.8, center.z), new THREE.Vector3(0, 1, 0), placement.y, index);
      });
      // 底部白色插座：取白色零件靠底面的顶点，按 x 分成四组
      const points = [];
      for (const geometry of byColor('#ffffff')) {
        const position = geometry.getAttribute('position');
        for (let index = 0; index < position.count; index++) {
          const point = new THREE.Vector3().fromBufferAttribute(position, index).divideScalar(k);
          if (point.y < whole.min.y + (whole.max.y - whole.min.y) * 0.2) points.push(point);
        }
      }
      const bins = [0, 1, 2, 3].map(() => new THREE.Box3());
      for (const point of points) bins[Math.min(3, Math.floor((point.x - whole.min.x) / (whole.max.x - whole.min.x) * 4))].expandByPoint(point);
      bins.filter(bin => !bin.isEmpty()).forEach((bin, index) => {
        const center = bin.getCenter(new THREE.Vector3());
        routeWire(new THREE.Vector3(center.x, bin.min.y + 0.8, center.z), new THREE.Vector3(0, -1, 0), placement.y, index);
      });
      return;
    }
    const green = boundsOf(byColor('#66cc00'));
    if (green.isEmpty()) {
      // 钣金外壳（FQ12 / W01P）没有建端子：从左侧端面的接口位置引 4 根线出来
      const span = whole.max.y - whole.min.y;
      for (let index = 0; index < 4; index++) routeWire(new THREE.Vector3(whole.min.x + 0.8, middle.y + (index - 1.5) * span * 0.14, middle.z), new THREE.Vector3(-1, 0, 0), placement.y, index);
      return;
    }
    const center = green.getCenter(new THREE.Vector3()), side = Math.sign(center.x - middle.x) || 1;
    for (let index = 0; index < 4; index++) {
      const y = green.min.y + (index + 0.5) / 4 * (green.max.y - green.min.y);
      routeWire(new THREE.Vector3(side > 0 ? green.max.x - 0.8 : green.min.x + 0.8, y, center.z), new THREE.Vector3(side, 0, 0), placement.y, index);
    }
  };

  // 模型件异步补齐：按颜色合并成少量网格，接线单独合成一个网格
  group.userData.ready = loadTemplates().then(loaded => {
    const byColor = new Map();
    parts.plastic = [];
    for (const placement of placements) {
      const template = loaded[MODELS[placement.kind]];
      if (!template) continue;
      wireTag = `item:${placement.index}`;
      const rotation = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...MODEL_ROTATION[placement.kind]));
      // edge：侧立安装（大面垂直于安装板），印着端口字的那一面朝上，原来的左侧面贴安装板
      if (placement.edge) rotation
        .premultiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).premultiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))
        .premultiply(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
      const bounds = template.bounds.clone().applyMatrix4(rotation), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
      // 模块按外框宽、高各自缩放（FQ2301 原为四模数宽，压成单模数）；FQ11 / W01P 等比缩放到外框内
      const scale = placement.kind === 'module'
        ? new THREE.Vector3(placement.w / size.x, placement.h / size.y, placement.d / size.z)
        : new THREE.Vector3().setScalar(Math.min(placement.w / size.x, placement.h / size.y));
      if (placement.kind !== 'module') scale.z = Math.min(scale.x, placement.d / size.z);
      if (placement.edge) scale.setScalar(Math.min(placement.w / size.x, placement.h / size.y, placement.d / size.z));
      const matrix = new THREE.Matrix4()
        .makeTranslation(placement.x * k, placement.y * k, (placement.back + size.z * scale.z / 2) * k)
        .multiply(new THREE.Matrix4().makeScale(scale.x * k, scale.y * k, scale.z * k))
        .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z))
        .multiply(rotation);
      const instance = template.parts.map(({ color, geometry }) => ({ color, geometry: geometry.clone().applyMatrix4(matrix) }));
      connectorWires(placement, instance);
      // 模型件的指示灯：在模型正面自前向后求交，灯珠贴在模型实际表面上（模型正面有台阶，按固定进深放会悬空或陷进去）。
      // 模块：顶部台阶上的 PWR（绿，常亮）、COM（黄，通讯快闪）；网关 / 水机面板：电源常亮、运行慢闪、通讯快闪
      const surface = new THREE.Mesh(mergeGeometries(instance.map(part => part.geometry), false));
      const lights = placement.kind === 'module'
        ? [[-6 * placement.w / 31, 0.36, '#52f07a', 0], [6 * placement.w / 31, 0.36, '#f2b632', 2]]
        : [[-0.3, 0.32, '#52f07a', 0], [-0.22, 0.32, '#52f07a', 1], [-0.14, 0.32, '#f2b632', 2]].map(([fx, fy, ...rest]) => [fx * placement.w, fy, ...rest]);
      for (const [dx, fy, color, mode] of lights) {
        const lx = placement.x + dx, ly = placement.y + fy * placement.h;
        const hit = new THREE.Raycaster(new THREE.Vector3(lx * k, ly * k, (placement.back + placement.d + 40) * k), new THREE.Vector3(0, 0, -1)).intersectObject(surface)[0];
        if (hit) led(lx, ly, hit.point.z / k + 0.4, placement.kind === 'module' ? 1.6 : 1.8, color, mode);
      }
      surface.geometry.dispose();
      for (const { color, geometry } of instance) {
        if (!byColor.has(color)) byColor.set(color, []);
        byColor.get(color).push(geometry);
      }
    }
    // 端子 → 模块：端子排下排每两片接一个模块顶部最左、最右的插拔端子。线从端子竖直下来，横走后落到模块顶上；
    // 左半往左、右半往右分开，外侧的线在上层拐弯，成束不交叉
    const fed = placements.filter(placement => placement.feed && placement.tops.length);
    if (feeds.terminals && fed.length) {
      const { xs, bottom, z } = feeds.terminals, half = xs.length / 2;
      const targets = fed.flatMap(placement => { const tops = placement.tops.sort((a, b) => a.x - b.x); return [tops[0], tops.at(-1)]; });
      const lowest = Math.max(...targets.map(target => target.y));
      xs.forEach((tx, index) => {
        wireTag = `feed:${index}`;
        const target = targets[index];
        if (!target) return;
        const outer = index < half ? index : xs.length - 1 - index, level = bottom - (bottom - lowest) * (0.18 + outer * 0.075);
        wire([[tx, bottom, z], [tx, level, z], [target.x, level, z], [target.x, target.y + 14, target.z], [target.x, target.y, target.z]], WIRE_COLORS[index % WIRE_COLORS.length], 1.1);
      });
    }
    if (parts.led.length) { meshFrom(parts.led, ledMaterial()); meshFrom(parts.halo, ledMaterial(true)); }
    if (parts.plastic.length) {
      const geometry = mergeGeometries(parts.plastic, false);
      for (const item of parts.plastic) item.dispose();
      const mesh = new THREE.Mesh(geometry, plasticMaterial);
      mesh.userData.ownMaterial = true;
    mesh.renderOrder = 23;  // 总览（X 光）里管线设备在深度重置之后按透明队列画，柜内材质也走透明队列（不透明度 1），排在柜体之后才不被盖住
      group.add(mesh);
    }
    for (const [color, geometries] of byColor) {
      const geometry = mergeGeometries(geometries, false);
      for (const item of geometries) item.dispose();
      if (!geometry) continue;
      const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.05, envMap: environmentMap, envMapIntensity: 0.7, transparent: true });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.ownMaterial = true;
    mesh.renderOrder = 23;  // 总览（X 光）里管线设备在深度重置之后按透明队列画，柜内材质也走透明队列（不透明度 1），排在柜体之后才不被盖住
      group.add(mesh);
      materials.push(material);
    }
  });
  // 控制系统演示用：器件外框、各接线折线，以及柜内坐标换算（图纸毫米 → 米、线槽位置）
  Object.assign(group.userData, { items: itemBoxes, wires: wirePaths, k, plateFront, ducts: layout.ducts, sideDuctX: W / 2 - 50 });
  group.userData.dispose = () => {
    group.traverse(object => object.geometry?.dispose());
    for (const material of materials) { material.map?.dispose(); material.dispose(); }
  };
  return group;
}

// 柜内文字（模块型号、端子排号、器件铭牌）画在一张贴图集上，每条文字一块小平面，合成一个网格
// 4G 上云信号动画：模块顶上一组扇形电波一圈圈往上扩散（约 1.6 秒一轮），传到顶上的云朵时云朵亮一下，云朵上写「4G」。
// 跟随「指示灯」开关（关掉时不播放），加色混合、不写深度
function uplinkMesh({ x, y, w, h }, k, z, materials) {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...cabinetLights, uAspect: { value: w / h } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform float uTime;uniform float uOn;uniform float uAspect;varying vec2 vUv;
      float blob(vec2 p,vec2 c,float r){return smoothstep(r,r-0.02,length(p-c));}
      void main(){
        vec2 p=vec2((vUv.x-0.5)*uAspect,vUv.y);
        float d=length(p),ang=abs(atan(p.x,p.y));
        float t=fract(uTime/1.6);
        // 电波：三道同心弧，扇形 ±38°，越往外越淡
        float wave=0.0;
        for(int i=0;i<3;i++){float r=fract(t+float(i)/3.0)*0.78;wave+=smoothstep(0.022,0.0,abs(d-r))*(1.0-r/0.8);}
        wave*=smoothstep(0.68,0.6,ang)*step(0.06,d);
        // 云朵：几个圆拼成，电波到达时（每轮末尾）亮一下
        vec2 c=vec2(0.0,0.86);
        float cloud=max(max(blob(p,c+vec2(-0.13,-0.02),0.1),blob(p,c+vec2(0.0,0.03),0.13)),max(blob(p,c+vec2(0.14,-0.02),0.09),blob(p,c+vec2(0.0,-0.06),0.08)*step(abs(p.x-c.x),0.2)));
        float flash=0.55+0.45*exp(-pow((t-0.95)*9.0,2.0));
        vec3 color=vec3(0.15,0.75,1.0)*wave*1.6+vec3(0.55,0.85,1.0)*cloud*flash*0.9;
        gl_FragColor=vec4(color*uOn,1.0);
      }`,
  });
  materials.push(material);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w * k, h * k).translate(x * k, (y + h / 2) * k, z * k), material);
  mesh.userData.ownMaterial = true;
  mesh.renderOrder = 24;
  // 云朵上的「4G」字
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 64;
  const g = canvas.getContext('2d');
  g.fillStyle = '#0d3550'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('4G', 64, 34);
  const texture = new THREE.CanvasTexture(canvas);
  const text = new THREE.Mesh(new THREE.PlaneGeometry(56 * k, 28 * k).translate(x * k, (y + h * 0.84) * k, (z + 0.5) * k), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }));
  materials.push(text.material);
  text.userData.ownMaterial = true;
  text.renderOrder = 25;
  mesh.add(text);
  return mesh;
}

// 柜外也能用的 4G 上云信号牌：宽 width 米（高约为宽的一半），原点在底边中点、正面朝 +z
// 柜外背景是浅色，加色混合会被冲淡：改成普通混合，亮度当透明度，用浅蓝色；云朵上的 4G 白字
export function uplinkSign(width) {
  const mesh = uplinkMesh({ x: 0, y: 0, w: 300, h: 140 }, width / 300, 0, []);
  const m = mesh.material;
  m.blending = THREE.NormalBlending;
  m.fragmentShader = m.fragmentShader.replace('gl_FragColor=vec4(color*uOn,1.0);', 'float a=clamp(max(color.r,max(color.g,color.b))*uOn*1.4,0.0,1.0);gl_FragColor=vec4(min(color*vec3(0.55,0.85,1.0)+vec3(0.25,0.35,0.4)*a,vec3(1.0)),a);');
  // 云朵上的「4G」改成白字
  const text = mesh.children[0], cv = text.material.map.image, g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#ffffff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('4G', 64, 34);
  text.material.map.needsUpdate = true;
  return mesh;
}

function labelMesh(labels, k, materials) {
  const cellWidth = 256, cellHeight = 48, columns = 4, rows = Math.ceil(labels.length / columns);
  const canvas = document.createElement('canvas');
  canvas.width = cellWidth * columns; canvas.height = THREE.MathUtils.ceilPowerOfTwo(cellHeight * rows);
  const g = canvas.getContext('2d');
  const geometries = [];
  labels.forEach((item, index) => {
    const cx = (index % columns) * cellWidth, cy = Math.floor(index / columns) * cellHeight;
    const aspect = item.w / item.h, drawWidth = Math.min(cellWidth, cellHeight * aspect), drawHeight = drawWidth / aspect;
    if (item.background) { g.fillStyle = item.background; g.fillRect(cx, cy, drawWidth, drawHeight); }
    g.fillStyle = item.color; g.textAlign = 'center'; g.textBaseline = 'middle';
    let font = drawHeight * 0.8;
    g.font = `bold ${font}px "PingFang SC","Microsoft YaHei",sans-serif`;
    while (g.measureText(item.text).width > drawWidth * 0.92 && font > 6) { font -= 1; g.font = `bold ${font}px "PingFang SC","Microsoft YaHei",sans-serif`; }
    g.fillText(item.text, cx + drawWidth / 2, cy + drawHeight / 2 + 1);
    const geometry = new THREE.PlaneGeometry(item.w * k, item.h * k);
    const uv = geometry.getAttribute('uv');
    const u0 = cx / canvas.width, u1 = (cx + drawWidth) / canvas.width, v1 = 1 - cy / canvas.height, v0 = 1 - (cy + drawHeight) / canvas.height;
    for (let vertex = 0; vertex < uv.count; vertex++) uv.setXY(vertex, uv.getX(vertex) ? u1 : u0, uv.getY(vertex) ? v1 : v0);
    geometry.translate(item.x * k, item.y * k, item.z * k);
    geometries.push(geometry);
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false });
  materials.push(material);
  const mesh = new THREE.Mesh(mergeGeometries(geometries, false), material);
  for (const geometry of geometries) geometry.dispose();
  mesh.userData.ownMaterial = true;
    mesh.renderOrder = 23;  // 总览（X 光）里管线设备在深度重置之后按透明队列画，柜内材质也走透明队列（不透明度 1），排在柜体之后才不被盖住
  return mesh;
}

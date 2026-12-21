export const SPEC = {
  marginX: 20,        // 좌우 플로팅 여백
  marginBottom: 21,   // 하단 여백 (+ env(safe-area-inset-bottom) 반영)
  barHeight: 62,      // 메인 플로팅 캡슐 높이
  slotPad: 4,         // 캡슐 내부 슬롯 여백 (휴식 상태 선택 필 높이 = 54px)
  barUIHeight: 120    // 하단 2x-DPI 탭 텍스처 스트립 높이
};

export class Spring {
  x: number;
  target: number;
  v = 0;
  k: number;
  zeta: number;

  constructor(val = 0, stiffness = 300, dampingRatio = 0.65) {
    this.x = val;
    this.target = val;
    this.k = stiffness;
    this.zeta = dampingRatio;
  }

  step(dt: number) {
    const d = Math.min(dt, 0.032);
    const c = 2 * this.zeta * Math.sqrt(this.k);
    const a = -this.k * (this.x - this.target) - c * this.v;
    this.v += a * d;
    this.x += this.v * d;
    return this.x;
  }

  snap(val: number) {
    this.x = this.target = val;
    this.v = 0;
  }
}

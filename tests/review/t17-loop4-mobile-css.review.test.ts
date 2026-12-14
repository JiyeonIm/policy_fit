import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/app/globals.css', 'utf8');
const m = css.match(/@media \(max-width: 200px\) \{([\s\S]*)\n\}\s*$/);

describe('T-17 Loop4 195px 상담 CSS', () => {
  it('200px 이하 미디어 블록이 파일 끝에 있다', () => {
    expect(m).not.toBeNull();
  });
  it('블록에 font-size, display:none, outline 제거가 없다', () => {
    const b = m![1];
    expect(b).not.toMatch(/font-size/);
    expect(b).not.toMatch(/display:\s*none/);
    expect(b).not.toMatch(/outline:\s*(none|0)/);
  });
  it('돌아가기 최소 높이 44px 유지(touch-min)', () => {
    expect(m![1]).toMatch(/\.chat-back[\s\S]*min-height:\s*var\(--touch-min\)/);
    expect(css).toMatch(/--touch-min:\s*44px/);
  });
  it('전체 CSS의 font-size가 모두 16px 이상', () => {
    for (const x of css.matchAll(/font-size:\s*([\d.]+)(px|rem)/g)) {
      const px = x[2] === 'rem' ? +x[1] * 16 : +x[1];
      expect(px).toBeGreaterThanOrEqual(16);
    }
  });
  it('외부 URL, @import, @font-face 없음', () => {
    expect(css).not.toMatch(/https?:\/\/|@import|@font-face/);
  });
});

// 「직접 살펴보기」 문(src/ui/tap-gate.ts)을 사람처럼 연다: 그림 위 안개를 끝에서 끝까지 문지른다(시간 막대 화면은 그 막대를 끈다).
// P05 시작한 곳 찾기는 주황 단추를 「지금」에서 「처음」까지 민다. 닫혀 있지 않으면 아무것도 하지 않는다. 터치 화면은 손가락 끌기(CDP), 그 밖에는 마우스 끌기.
export async function openGate(page, touch = false) {
  const rail = page.locator('.trace-rail input'), rewind = await rail.count() > 0 && Number(await rail.inputValue()) > 0;
  if (!rewind && !await page.evaluate(() => document.body.classList.contains('gate-shut'))) return false;
  // 돋보기 화면은 그림 위의 안개(.gate-fog)를 직접 문지르고, 시간 막대 화면은 그 막대를 끈다.
  const look = await page.evaluate(() => document.body.classList.contains('gate-look'));
  const bar = rewind ? rail : page.locator(look ? '.gate-fog' : 'body.gate-shut [data-range="comparison"]').first();
  if (!look) await bar.scrollIntoViewIfNeeded();
  const box = await bar.boundingBox();
  if (!box) throw new Error('보기가 닫혔는데 움직일 막대가 화면에 없음');
  const y = box.y + box.height / 2, xs = Array.from({ length: 26 }, (_, i) => box.x + 4 + (box.width - 8) * i / 25);
  if (rewind) xs.reverse();
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await send('touchStart', xs[0]); for (const x of xs) await send('touchMove', x); await send('touchEnd');
    await cdp.detach();
  } else {
    await page.mouse.move(xs[0], y); await page.mouse.down(); for (const x of xs) await page.mouse.move(x, y); await page.mouse.up();
  }
  await page.waitForFunction(() => !document.body.classList.contains('gate-shut') && !(Number(document.querySelector('.trace-rail input')?.value) > 0), null, { timeout: 5000 });
  if (look) await page.waitForTimeout(450); // 문지르던 손을 뗀 바로 뒤의 누름은 받지 않는다
  return true;
}
// 채점하는 보기는 1.6초 안 네 번째 누름부터 무시된다. 검사 스크립트는 사람처럼 한 박자 쉬고 누른다.
export const PACE = 560;

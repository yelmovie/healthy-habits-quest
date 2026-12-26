// 「직접 살펴보기」 문(src/ui/tap-gate.ts)을 사람처럼 연다: 그림 위 안개를 끝에서 끝까지 문지른다(시간 막대 화면은 그 막대를 끈다).
// 닫혀 있지 않으면 아무것도 하지 않는다. 터치 화면은 손가락 끌기(CDP), 그 밖에는 마우스 끌기.
// 2026-12-26: 틀린 뒤에는 먼저 빛나는 근거 그림(.look-btn)을 한 번 누른다. 잠기자마자 들어온 누름은 받지 않으므로 한 박자 쉰다.
//             잠긴 동안 할 일은 「반짝이는 곳을 눌러 봐요.」이고, 누르면 하던 일로 돌아온다. 그때 위 카드의 높이가 바뀌면(활동이 밀리면) 멈춘다.
export const todoCard = page => page.evaluate(() => [document.querySelector('.mission-todo .next-instruction').textContent, Math.round(document.querySelector('.mission-card').getBoundingClientRect().height)]);
export async function openGate(page, touch = false) {
  const proof = page.locator('.look-btn').first(), again = await proof.count() > 0;
  if (again) {
    await page.waitForTimeout(650); const locked = await todoCard(page), b = await proof.boundingBox(), at = [b.x + b.width / 2, b.y + b.height / 2];
    if (touch) await page.touchscreen.tap(...at); else await page.mouse.click(...at);
    await proof.waitFor({ state: 'detached', timeout: 5000 });
    const open = await todoCard(page), look = '반짝이는 곳을 눌러 봐요.';
    if (locked[0] !== look || open[0] === look || locked[1] !== open[1]) throw new Error(`잠기고 열릴 때 할 일 글이 안 맞거나 화면이 밀림: ${locked} → ${open}`);
  }
  if (!await page.evaluate(() => document.body.classList.contains('gate-shut'))) return again;
  // 돋보기 화면은 그림 위의 안개(.gate-fog)를 직접 문지르고, 시간 막대 화면은 그 막대를 끈다.
  const look = await page.evaluate(() => document.body.classList.contains('gate-look'));
  const bar = page.locator(look ? '.gate-fog' : 'body.gate-shut [data-range="comparison"]').first();
  if (!look) await bar.scrollIntoViewIfNeeded();
  const box = await bar.boundingBox();
  if (!box) throw new Error('보기가 닫혔는데 움직일 막대가 화면에 없음');
  const y = box.y + box.height / 2, xs = Array.from({ length: 26 }, (_, i) => box.x + 4 + (box.width - 8) * i / 25);
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const send = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await send('touchStart', xs[0]); for (const x of xs) await send('touchMove', x); await send('touchEnd');
    await cdp.detach();
  } else {
    await page.mouse.move(xs[0], y); await page.mouse.down(); for (const x of xs) await page.mouse.move(x, y); await page.mouse.up();
  }
  await page.waitForFunction(() => !document.body.classList.contains('gate-shut'), null, { timeout: 5000 });
  if (look) await page.waitForTimeout(450); // 문지르던 손을 뗀 바로 뒤의 누름은 받지 않는다
  return true;
}
// 채점하는 보기는 1.6초 안 네 번째 누름부터 무시된다. 검사 스크립트는 사람처럼 한 박자 쉬고 누른다.
export const PACE = 560;

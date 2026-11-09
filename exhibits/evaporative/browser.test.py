import argparse
import asyncio
import json
from pathlib import Path
from urllib.parse import unquote

from playwright.async_api import async_playwright


async def check_scene(url, screenshots):
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(
            headless=True,
            channel="chromium",
            args=["--enable-webgl", "--ignore-gpu-blocklist"],
        )
        page = await browser.new_page(viewport={"width": 1600, "height": 1000})
        errors = []
        failures = []
        requested = asyncio.Event()
        release = asyncio.Event()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("requestfailed", lambda request: failures.append(request.url))
        page.on(
            "response",
            lambda response: failures.append(f"{response.status} {response.url}")
            if response.status >= 400 else None,
        )

        async def hold_drive(route):
            if unquote(route.request.url).endswith("/变频器.glb"):
                requested.set()
                await release.wait()
            await route.continue_()

        await page.route("**/models/product/**", hold_drive)
        try:
            await page.goto(url, wait_until="domcontentloaded")
            await asyncio.wait_for(requested.wait(), timeout=20)
            assert not errors, f"场景初始化失败：{errors}"
            assert await page.evaluate("Boolean(window.__evap)"), "等待变频器时场景仍应初始化"
            await page.wait_for_function("window.__evap.renderer.info.render.triangles > 1000")
            release.set()
            await page.evaluate("window.__evap.ready")
            await page.locator("#scenario").select_option("hot")
            await page.wait_for_function(
                "window.__evap.cabinet.driveScreens.length === 2 && "
                "window.__evap.cabinet.driveScreens[0].userData.hz === 43.8 && "
                "window.__evap.cabinet.driveScreens[1].userData.hz === 40"
            )
            distinct = await page.evaluate("""() => {
                const [supply, recovery] = window.__evap.cabinet.driveScreens;
                return supply.material !== recovery.material &&
                    supply.material.map !== recovery.material.map &&
                    supply.material.map.image.toDataURL() !== recovery.material.map.image.toDataURL();
            }""")
            assert distinct, "两台变频器应各自绘制不同的实际频率"
            await page.locator('.view-tools [data-view="cabinet"]').click()
            await page.wait_for_function("window.__evap.cabinet.door.rotation.y < -2.1")
            visible_digits = await page.evaluate("""() => {
                const { renderer, scene, camera, cabinet } = window.__evap;
                renderer.render(scene, camera);
                const context = renderer.getContext();
                const { width, height } = renderer.domElement;
                return cabinet.driveScreens.map(screen => {
                    const { width: screenWidth, height: screenHeight } = screen.geometry.parameters;
                    const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([side, vertical]) =>
                        screen.localToWorld(screen.position.clone().set(
                            side * screenWidth / 2, vertical * screenHeight / 2, 0
                        )).project(camera));
                    const left = Math.max(0, Math.floor((Math.min(...corners.map(point => point.x)) + 1) * width / 2));
                    const bottom = Math.max(0, Math.floor((Math.min(...corners.map(point => point.y)) + 1) * height / 2));
                    const right = Math.min(width, Math.ceil((Math.max(...corners.map(point => point.x)) + 1) * width / 2));
                    const top = Math.min(height, Math.ceil((Math.max(...corners.map(point => point.y)) + 1) * height / 2));
                    const pixels = new Uint8Array((right - left) * (top - bottom) * 4);
                    context.readPixels(left, bottom, right - left, top - bottom, context.RGBA, context.UNSIGNED_BYTE, pixels);
                    for (let offset = 0; offset < pixels.length; offset += 4) {
                        if (pixels[offset + 1] > 100 && pixels[offset + 1] > pixels[offset] * 1.5 &&
                            pixels[offset + 1] > pixels[offset + 2] * 1.2) return true;
                    }
                    return false;
                });
            }""")
            assert visible_digits == [True, True], f"频率数字应出现在模型表面，不能被原屏幕遮挡：{visible_digits}"
            if screenshots:
                screenshots.mkdir(parents=True, exist_ok=True)
                await page.screenshot(path=str(screenshots / "cabinet.png"))
            await page.locator("#scenario").select_option("low-water")
            await page.wait_for_function(
                "window.__evap.cabinet.driveScreens.every(screen => screen.userData.hz === 0)"
            )
            await page.locator("#scenario").select_option("humid")
            await page.wait_for_function("window.__evap.solve().status === '高湿待机'")
            assert await page.evaluate("window.__evap.solve().permit") is False
            await page.locator("#scenario").select_option("stop")
            await page.wait_for_function(
                "window.__evap.cabinet.driveScreens[0].userData.hz === 0 && "
                "window.__evap.cabinet.driveScreens[1].userData.hz === 30"
            )
            await page.wait_for_function(
                "window.__evap.cabinet.driveScreens.every(screen => screen.userData.hz === 0)",
                timeout=30000,
            )
            await page.locator("#scenario").select_option("hot")
            await page.wait_for_function("window.__evap.solve().wetness >= .99")
            if screenshots:
                await page.screenshot(path=str(screenshots / "overview.png"))
            assert not errors, errors
            assert not failures, failures
            print(json.dumps({"url": url, "delayed_model": "passed", "modes": 4,
                              "independent_screens": "passed", "errors": errors,
                              "failed_requests": failures}, ensure_ascii=False))
        finally:
            release.set()
            await browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:5188/exhibits/evaporative/")
    parser.add_argument("--screenshots", type=Path)
    arguments = parser.parse_args()
    asyncio.run(check_scene(arguments.url, arguments.screenshots))

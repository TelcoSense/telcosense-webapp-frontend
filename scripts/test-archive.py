"""Run after bun run build with Python Playwright and Chromium installed."""

import os
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

DIST = Path(__file__).resolve().parents[1] / "dist"


def exercise(page):
    errors = []
    queries = []
    offline = True
    page.on("pageerror", lambda error: errors.append(str(error)))

    def respond(route):
        nonlocal offline
        url = urlsplit(route.request.url)
        path = url.path
        if url.hostname != "localhost" or path.endswith(".png"):
            color = "#00FCFF" if path.endswith(".png") else "none"
            return route.fulfill(content_type="image/svg+xml", body=(
                '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">'
                f'<rect width="100%" height="100%" fill="{color}"/></svg>'
            ))
        if path.endswith("/availability"):
            if offline:
                offline = False
                return route.fulfill(status=503, json={"error": "Unavailable"})
            expected = 24 if path.startswith(("/api/tempcz/", "/api/tempref/")) else 144
            return route.fulfill(json={"expected": expected, "days": {
                "2025-03-30": expected, "2025-03-31": 3,
            }})
        if path.endswith("/list"):
            queries.append((path, parse_qs(url.query)))
            product = path.split("/")[2]
            return route.fulfill(json=[{
                "timestamp": "2025-03-30T00:00:00+00:00",
                "url": f"/{product}/2025-03-30_0000_{score}.png",
                "rain_score": float(score),
            } for score in ("0.000", "0.001")])
        if path == "/api/version":
            return route.fulfill(json={"version": "test"})
        if path.startswith("/api/"):
            return route.fulfill(json=[])
        file = DIST / ("index.html" if path in ("/rain", "/temp") else path.lstrip("/"))
        return route.fulfill(path=file) if file.is_file() else route.abort()

    page.route("**/*", respond)
    page.goto("http://localhost/rain")
    page.locator(".timezone input").check()
    page.get_by_role("button", name="Historic", exact=True).click()
    dialog = page.locator("dialog[open]")
    dialog.get_by_role("button", name="Retry").click()
    expect(dialog.locator(".calendar")).to_be_visible()
    dialog.locator("select").select_option("rainsum")
    dialog.get_by_role("button", name="March 2025").click()
    expect(dialog.locator(".calendar .partial")).to_have_count(1)
    day = dialog.locator(".calendar .complete")
    day.focus()
    page.keyboard.press("Enter")
    expect(dialog.locator(".detail")).to_contain_text("144 of 144")
    fields = dialog.locator("input")
    expect(fields.first).to_have_value("2025-03-30T01:00")
    expect(fields.last).to_have_value("2025-03-31T01:59")
    dialog.locator("[type=submit]").click()
    image = page.locator(".leaflet-image-layer").first
    expect(image).to_be_visible()
    assert queries[-1] == ("/api/rainsum/list", {
        "start": ["2025-03-30T00:00:00.000Z"], "end": ["2025-03-30T23:59:00.000Z"],
    })
    expect(page.locator(".playback")).to_contain_text("TelcoRain 1h sum")
    # Identical timestamps can represent different PNGs.
    before = image.get_attribute("src")
    page.get_by_role("button", name="Previous frame").click()
    expect(image).not_to_have_attribute("src", before)
    page.get_by_role("button", name="Compare maps").click()
    page.locator("#layer-button-secondary").click()
    page.locator(".layer-switcher.secondary button").filter(has_text="TelcoRain intensity").click()
    expect(page.locator(".leaflet-image-layer")).to_have_count(2)
    expect(page.locator(".legend")).to_have_count(2)
    expect(page.locator(".legend-units")).to_have_text("mm/h")

    page.set_viewport_size({"width": 360, "height": 720})
    page.goto("http://localhost/temp")
    page.locator(".language-toggle").first.click()
    page.get_by_role("button", name="Historie", exact=True).click()
    dialog.locator("select").select_option("tempref")
    dialog.get_by_role("button", name="Nejnovější den").click()
    expect(dialog.locator(".detail")).to_contain_text("3 z 24")
    assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth")
    dialog.locator("[type=submit]").click()
    expect(page.locator(".playback")).to_contain_text("TelcoTemp reference")
    assert queries[-1][0] == "/api/tempref/list"
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
        page = browser.new_page(viewport={"width": 1360, "height": 900}, has_touch=True)
        page.set_default_timeout(5000)
        exercise(page)
        browser.close()
        print("Archive controls, time zones, playback and split view passed")

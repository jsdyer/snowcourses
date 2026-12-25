"""Exercise the built starter at a project subpath in Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "example-tool")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None)
                page = browser.new_page(viewport={"width": 1280, "height": 1000})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/example-tool/")

                page.locator("#rows tr").first.wait_for()
                assert page.locator("#station").input_value()=="3A01"
                assert "Grouse" in page.locator("#departure").inner_text()
                assert "Water equivalent measured" in page.locator("#departure").inner_text()
                assert "earlier winters" in page.locator("#departure").inner_text()
                page.locator("#period").select_option("04-01")
                assert "Grouse" in page.locator("#summary").inner_text()
                assert page.locator("#season-plot svg path").count()==2
                assert page.locator("#chart svg circle").count()>10
                assert page.locator("#season-body tr").count()>=3
                years = page.locator("#year option").all_text_contents()
                assert page.locator("#stats i").count() == 2
                assert page.locator("#newer").is_disabled()
                page.click("#older")
                assert page.locator("#year").input_value() == years[1]
                assert "year=" + years[1] in page.locator("#share").get_attribute("href")
                page.click("#newer")
                assert page.locator("#year").input_value() == years[0]
                page.select_option("#year", years[-1])
                assert page.locator("#older").is_disabled()
                assert page.locator("#stats i").count() == 0
                page.click("#recent")
                assert page.locator("#year").input_value() == years[0]
                assert page.locator("#recent").is_disabled()
                link=page.locator("#share").get_attribute("href")
                page.goto(link)
                page.locator("#season-plot svg").wait_for()
                assert page.locator("#period").input_value()=="04-01"
                assert page.locator("#rows tr").count()>10
                page.locator("#metric").select_option("2")
                assert "Snow depth measured" in page.locator("#departure").inner_text()
                page.locator("#mode").select_option("Automated station")
                assert "16:00 UTC" in page.locator("#scope").inner_text()
                assert page.locator("#rows tr").count()>1
                page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
                page.click("#older")
                assert page.locator("#newer").is_enabled()
                page.click("#recent")
                assert page.locator("#recent").is_disabled()
                page.click("#abroad")
                page.locator("#pair-plot button").first.wait_for()
                assert page.locator("#swiss option").count()>40
                assert "Engelberg" in page.inner_text("#reading")
                page.click("#earlier")
                link = page.locator("#pair-link").get_attribute("href")
                assert link == page.url and "at=" in link
                reading = page.inner_text("#reading")
                page.reload()
                page.wait_for_selector("#pair-link[href]")
                assert page.inner_text("#reading")==reading
                page.click("#nearest")
                assert page.locator("#pair-data tr").count()>=10
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.screenshot(path=str(screenshots / "swiss.png"), full_page=True)
                page.click("#river-tab")
                page.locator("#river-flow svg").wait_for()
                assert page.locator("#river-table tr").count()==306
                page.click("#river-peak")
                assert page.locator("#river-link").get_attribute("href")==page.url
                page.select_option("#river-station","1C17P")
                page.select_option("#river-b","")
                assert page.locator("#river-table tr").count()==153
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                assert page.locator("#melt").is_hidden()
                root=f"http://127.0.0.1:{server.server_port}/example-tool/"
                for width in (320, 1030):
                    page.set_viewport_size({"width":width, "height":910})
                    page.goto(root)
                    page.wait_for_selector("#melt-answer:not(:empty)")
                    assert page.inner_text("#melt-value-a") == page.inner_text("#melt-value-b") == "315 cm"
                    assert page.get_attribute("#melt-snow","aria-pressed") == "true"
                    page.locator("#melt-water").press("Enter")
                    assert page.inner_text("#melt-value-a") == "643 L"
                    assert page.inner_text("#melt-value-b") == "1,273 L"
                    assert "630 more litres" in page.inner_text("#melt-answer")
                    href=page.get_attribute("#melt-share","href")
                    assert href == "?melt=3A01.1952-01-25.1972-01-31#melt"
                    page.goto(root+href)
                    page.wait_for_selector("#melt-answer:not(:empty)")
                    assert page.get_attribute("#melt-water","aria-pressed") == "true"
                    page.locator("#melt").screenshot(path=str(screenshots/f"melt-{width}.png"))
                    page.locator("#melt-same").check()
                    assert page.input_value("#melt-pair") == "3A01.1964-04-29.1974-04-29"
                    assert "303 more litres" in page.inner_text("#melt-answer")
                    page.locator("#melt-snow").press("Space")
                    page.goto(root+page.get_attribute("#melt-share","href"))
                    page.wait_for_selector("#melt-share[href]")
                    assert page.is_checked("#melt-same")
                    assert page.inner_text("#melt-value-a") == "462 cm"
                    page.locator("#melt-same").uncheck()
                    page.select_option("#melt-site","3A08")
                    page.click("#melt-water")
                    assert "737 more litres" in page.inner_text("#melt-answer")
                    page.click("#melt summary")
                    assert page.locator("#melt-federal").is_hidden()
                    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                    page.click("#melt-b a")
                    page.wait_for_selector("#rows tr")
                    assert page.input_value("#station")=="3A08"
                    assert page.input_value("#year")=="1958"
                    assert page.input_value("#period")=="03-01"
                    assert page.locator("#melt").is_hidden()
                    assert "1958-02-27" in page.inner_text("#rows tr[data-selected=true]")
                page.goto(root+"?melt=unavailable#melt")
                page.wait_for_selector("#melt-warning")
                assert "unavailable" in page.inner_text("#melt-warning")
                assert not errors, errors
                browser.close()
            print("Browser checks passed: project subpath, source data, filtering and mobile layout")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()

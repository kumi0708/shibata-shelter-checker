from playwright.sync_api import sync_playwright
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for width,height in [(1360,1000),(390,844),(320,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},geolocation={'latitude':37.95,'longitude':139.33,'accuracy':25},permissions=['geolocation'],locale='ja-JP')
        page=context.new_page()
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8381/',wait_until='networkidle')
        page.wait_for_function("document.querySelector('#count').textContent==='110'")
        assert page.locator('.entry').count()==110
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if width in (1360,390):
            page.screenshot(path=str(root/'docs'/('desktop.png' if width==1360 else 'mobile.png')),full_page=True)
        page.locator('[data-kind=shelter]').click()
        assert page.locator('#count').inner_text()=='51'
        page.locator('#region').select_option('豊浦')
        assert page.locator('#count').inner_text()=='5'
        page.locator('#reset').click()
        page.locator('#hazard').select_option('flood')
        assert page.locator('#count').inner_text()=='43'
        page.locator('#hazard').select_option('volcano')
        assert page.locator('#count').inner_text()=='0'
        page.locator('#reset').click()
        page.locator('#query').fill('外ヶ輪小学校')
        assert page.locator('#count').inner_text()=='2'
        page.locator('.entry').first.click()
        assert page.locator('#detail').is_visible()
        assert '水害時使用できない場合がある' in page.locator('#detail').inner_text()
        if width==1360: page.screenshot(path=str(root/'docs/detail.png'),full_page=True)
        page.locator('#reset').click()
        page.locator('#locate').click()
        page.wait_for_function("document.querySelector('#sort').value==='distance'")
        assert '現在地取得済み' in page.locator('#location-status').inner_text()
        assert not errors,errors
        print('PASS',width,'counts, search, hazard, selection, location, overflow, JS errors')
        context.close()
    browser.close()

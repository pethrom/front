import re
import random
from playwright.sync_api import Playwright, sync_playwright, expect

def run_acs(playwright: Playwright) -> None:
    browser = playwright.chromium.launch(
        headless=False,
        #executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    )
    context = browser.new_context()
    context.set_default_timeout(60000)
    page = context.new_page()
  
    # 登录流程
    page.goto("https://libziyuan.bjut.edu.cn/portal/#!/login")
    page.wait_for_timeout(1000)
    page.wait_for_selector("#Calc input[type=\"text\"]", state="attached")
    page.locator("#Calc input[type=\"text\"]").fill("S202482141")
    page.locator("#loginPwd").fill("ImissYou2025!")
    page.locator("span").filter(has_text="我已阅读并同意").click()
    page.get_by_role("button", name="登录").click()
  
    with page.expect_popup() as page1_info:
        page.get_by_role("link", name=" ACS美国化学学会数据库 https://pubs.").click()
    page1 = page1_info.value
    
    # 用户输入接口
    search_keyword = input("请输入要搜索的关键词（例如：copolymers of cycloolefin）: ").strip()
    while not search_keyword:
        print("❌ 搜索关键词不能为空！")
        search_keyword = input("请重新输入有效的搜索关键词: ").strip()
    
    # 下载数量控制
    max_downloads = 0
    while True:
        try:
            max_downloads = int(input("请输入最大下载数量（0表示无限制）: "))
            if max_downloads >= 0:
                break
            print("❌ 请输入非负整数！")
        except ValueError:
            print("❌ 请输入有效的数字！")
    
    # 初始搜索操作
    page1.get_by_role("searchbox", name="Search text, DOI, authors,").fill(search_keyword)
    page1.locator("form[name=\"defaultQuickSearch\"]").get_by_role("button", name="").click()
    page1.get_by_role("link", name="Journal Article").click()
    
    # 初始化变量
    downloaded_urls = set()
    count = 0
    
    def download_pdf(link_element):
        nonlocal count
        if max_downloads > 0 and count >= max_downloads:
            return False
            
        href = link_element.get_attribute("href")
        if href in downloaded_urls:
            return False
        
        downloaded_urls.add(href)
        link_element.click()

        try:
            page1.wait_for_selector('a[data-download-files-key="pdf"]', state="attached",timeout=30000)
            page1.locator('a[data-download-files-key="pdf"]').click()
            page1.wait_for_timeout(2000)
        except Exception as e:
            print(f"等待下载按钮超时或出错: {e}")
        page1.go_back(timeout=30000, wait_until="domcontentloaded")
        
        count += 1
        print(f"已处理第 {count} 篇文献")
        page1.wait_for_timeout(random.randint(1000, 3000))
        return True
    
    while True:
        if max_downloads > 0 and count >= max_downloads:
            print(f"已达到设定的最大下载数量 {max_downloads}")
            break
            
        page1.wait_for_timeout(3000)
        page1.wait_for_selector('li a[title="PDF"]', state="attached")
        pdf_links = page1.locator('li a[title="PDF"]').all()
        
        if not pdf_links:
            print("没有找到更多PDF链接")
            break
            
        for link in pdf_links:
            try:
                if max_downloads > 0 and count >= max_downloads:
                    break
                download_pdf(link)
            except Exception as e:
                print(f"下载时出现错误: {e}")
                continue
        
        if max_downloads > 0 and count >= max_downloads:
            break
            
        next_page_buttons = page1.get_by_role("link", name="Next Page").all()
        if not next_page_buttons:
            break
            
        try:
            next_page_buttons[0].click()
            page1.wait_for_timeout(3000)
            page1.reload
            page1.wait_for_timeout(3000)
        except Exception as e:
            print(f"翻页时出现错误: {e}")
            break

    print(f"总共下载了 {count} 篇文献")
    context.close()
    browser.close()

def run_wiley(playwright: Playwright) -> None:
    browser = playwright.chromium.launch(
        headless=False,
        #executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
        )
    context = browser.new_context()
    context.set_default_timeout(600000)
    page = context.new_page()
  
    # 登录流程
    page.goto("https://libziyuan.bjut.edu.cn/portal/#!/login")
    page.wait_for_timeout(1000)
    page.locator("#Calc input[type=\"text\"]").fill("S202482141")
    page.locator("#loginPwd").fill("ImissYou2025!")
    page.locator("span").filter(has_text="我已阅读并同意").click()
    page.get_by_role("button", name="登录").click()
  
    with page.expect_popup() as page1_info:
        page.get_by_role("link", name=" Wiley online library数据库").click()
    page1 = page1_info.value
    page1.wait_for_timeout(1000)
  
    # 搜索词输入接口
    search_keyword = input("请输入要搜索的关键词（例如：copolymers of cycloolefin）: ").strip()
    while not search_keyword:
        print("❌ 搜索关键词不能为空！")
        search_keyword = input("请重新输入有效的搜索关键词: ").strip()

    # 初始搜索操作
    page1.get_by_role("combobox", name="search text").fill(search_keyword)
    page1.get_by_role("button", name="Submit Search").click()
    page1.locator("#Journals").check()
    page1.wait_for_timeout(8000)

    total_count = 0
    current_page = 1
    
    # 用户输入下载文献数量接口
    max_downloads = int(input("请输入需要下载的最大文献数量（输入0表示全部下载）: "))

    while True:
        print(f"\n=== 正在处理第 {current_page} 页 ===")
      
        # 打开下载面板
        page1.get_by_role("link", name=" Download PDF(s)").click()
        page1.wait_for_timeout(3000)
      
        # 定位可用复选框
        enabled_checkboxes = page1.locator(
            'div.bulkDownloadCheckbox:not(.disabled-content) span.label-txt:has(div.bulk-content__title)'
        )
        current_count = enabled_checkboxes.count()
        total_count += current_count
      
        # 勾选所有可用项
        for index in range(current_count):
            enabled_checkboxes.nth(index).click()
      
        print(f"✅ 本页找到 {current_count} 个可下载项，累计总数：{total_count} (上限：{'无限制' if max_downloads==0 else max_downloads})")

        # 执行下载
        with page1.expect_download() as download_info:
            page1.get_by_role("link", name="Download (.zip)").click()
        download = download_info.value
        page1.wait_for_timeout(5000)
      
        # 关闭下载面板
        page1.get_by_role("button", name="Close modal").click()
        page1.wait_for_timeout(3000)
      
        if max_downloads > 0 and total_count >= max_downloads:
            print(f"🎯 已达到或超过设定的最大下载量 {max_downloads} 篇，停止翻页")
            break
      
        # 检查是否存在下一页
        next_page_btn = page1.get_by_role("link", name="Next page")
        if not next_page_btn.is_enabled():
            print("🚩 已到达最后一页")
            break
          
        # 跳转下一页
        print("➡️ 正在进入下一页...")
        next_page_btn.click()
        page1.wait_for_timeout(10000)
        current_page += 1
      
        # 新增页面刷新后的稳定性处理
        page1.reload()
        page1.wait_for_selector("#Journals", state="attached")
        page1.wait_for_timeout(5000)

    print(f"\n🎉 全部操作完成！共处理 {current_page} 页，成功下载 {total_count} 篇文献" +
          f"{'' if max_downloads ==0 else f'（设置上限：{max_downloads} 篇）'}")
  
    context.close()
    browser.close()

def run_sciencedirect(playwright: Playwright) -> None:
    browser = playwright.chromium.launch(
        headless=False,
        #executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
        )
    context = browser.new_context()
    context.set_default_timeout(30000)
    page = context.new_page()
  
    # 登录流程
    page.goto("https://libziyuan.bjut.edu.cn/portal/#!/login")
    page.wait_for_timeout(1000)
    page.wait_for_selector("#Calc input[type=\"text\"]", state="attached")
    page.locator("#Calc input[type=\"text\"]").fill("S202482141")
    page.locator("#loginPwd").fill("ImissYou2025!")
    page.locator("span").filter(has_text="我已阅读并同意").click()
    page.get_by_role("button", name="登录").click()
    
    with page.expect_popup() as page1_info:
        page.get_by_role("link", name=" ScienceDirect数据库 https://").click()
    page1 = page1_info.value

    # 用户输入接口
    search_keyword = input("请输入要搜索的关键词（例如：copolymers of cycloolefin）: ").strip()
    while not search_keyword:
        print("❌ 搜索关键词不能为空！")
        search_keyword = input("请重新输入有效的搜索关键词: ").strip()
    
    # 下载数量控制
    max_downloads = 0
    while True:
        try:
            max_downloads = int(input("请输入最大下载数量（0表示无限制）: "))
            if max_downloads >= 0:
                break
            print("❌ 请输入非负整数！")
        except ValueError:
            print("❌ 请输入有效的数字！")
    
    # 初始搜索操作
    page1.wait_for_timeout(5000)
    page1.get_by_role("textbox", name="Find articles with these terms").fill(search_keyword)
    page1.get_by_role("button", name="Submit quick search").click()
    page.wait_for_timeout(5000)
    page1.locator('input#articleTypes-REV.checkbox-input').click()
    page.wait_for_timeout(5000)
    
    downloaded_urls = set()
    count = 0
    
    def download_pdf(link_element):
        nonlocal count
        if max_downloads > 0 and count >= max_downloads:
            return False
            
        href = link_element.get_attribute("href")
        if href in downloaded_urls:
            return False
        
        downloaded_urls.add(href)
        link_element.click()
        page1.wait_for_timeout(10000)

        try:
            page1.wait_for_selector("[data-test=\"download-article-link-wrapper\"] [data-test=\"pdf-link\"]", state="attached",timeout=30000)
            page1.locator("[data-test=\"download-article-link-wrapper\"] [data-test=\"pdf-link\"]").click()
            page1.wait_for_timeout(2000)
        except Exception as e:
            print(f"等待下载按钮超时或出错: {e}")
        page1.go_back(timeout=30000, wait_until="domcontentloaded")
        
        count += 1
        print(f"已处理第 {count} 篇文献")
        page1.wait_for_timeout(random.randint(1000, 3000))
        return True
    
    while True:
        if max_downloads > 0 and count >= max_downloads:
            print(f"已达到设定的最大下载数量 {max_downloads}")
            break
            
        page1.wait_for_timeout(3000)
        page1.wait_for_selector('a.app-card-open__link', state="attached")
        pdf_links = page1.locator('a.app-card-open__link').all()
        
        if not pdf_links:
            print("没有找到更多PDF链接")
            break
            
        for link in pdf_links:
            try:
                if max_downloads > 0 and count >= max_downloads:
                    break
                download_pdf(link)
            except Exception as e:
                print(f"下载时出现错误: {e}")
                continue
        
        if max_downloads > 0 and count >= max_downloads:
            break
            
        next_page_buttons = page1.locator("[data-test=\"next-page\"]").all()
        if not next_page_buttons:
            break
            
        try:
            next_page_buttons[0].click()
            page1.wait_for_timeout(3000)
            page1.reload
            page1.wait_for_timeout(3000)
        except Exception as e:
            print(f"翻页时出现错误: {e}")
            break

    print(f"总共下载了 {count} 篇文献")
    context.close()
    browser.close()

def run_springer(playwright: Playwright) -> None:
    browser = playwright.chromium.launch(
        headless=False,
        #executable_path='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
        )
    context = browser.new_context()
    context.set_default_timeout(30000)
    page = context.new_page()
  
    # 登录流程
    page.goto("https://libziyuan.bjut.edu.cn/portal/#!/login")
    page.wait_for_timeout(1000)
    page.wait_for_selector("#Calc input[type=\"text\"]", state="attached")
    page.locator("#Calc input[type=\"text\"]").fill("S202482141")
    page.locator("#loginPwd").fill("ImissYou2025!")
    page.locator("span").filter(has_text="我已阅读并同意").click()
    page.get_by_role("button", name="登录").click()
    
    with page.expect_popup() as page1_info:
        page.get_by_role("link", name="Springer link 数据库").click()
    page1 = page1_info.value

    # 用户输入接口
    search_keyword = input("请输入要搜索的关键词（例如：copolymers of cycloolefin）: ").strip()
    while not search_keyword:
        print("❌ 搜索关键词不能为空！")
        search_keyword = input("请重新输入有效的搜索关键词: ").strip()
    
    # 下载数量控制
    max_downloads = 0
    while True:
        try:
            max_downloads = int(input("请输入最大下载数量（0表示无限制）: "))
            if max_downloads >= 0:
                break
            print("❌ 请输入非负整数！")
        except ValueError:
            print("❌ 请输入有效的数字！")
    
    # 初始搜索操作
    page.wait_for_timeout(3000)
    page1.get_by_role("searchbox", name="Search for research articles").fill(search_keyword)
    page1.get_by_label("Search from body").get_by_role("button", name="Search").click()
    page.wait_for_timeout(3000)
    page1.locator("[data-test=\"content-types\"]").get_by_text("Article", exact=True).click()
    page1.get_by_role("button", name="Update results").click()
    page.wait_for_timeout(3000)
    
    downloaded_urls = set()
    count = 0
    
    def download_pdf(link_element):
        nonlocal count
        if max_downloads > 0 and count >= max_downloads:
            return False
            
        href = link_element.get_attribute("href")
        if href in downloaded_urls:
            return False
        
        downloaded_urls.add(href)
        link_element.click()
        page1.wait_for_timeout(10000)

        try:
            page1.wait_for_selector("[data-test=\"download-article-link-wrapper\"] [data-test=\"pdf-link\"]", state="attached",timeout=30000)
            page1.locator("[data-test=\"download-article-link-wrapper\"] [data-test=\"pdf-link\"]").click()
            page1.wait_for_timeout(2000)
        except Exception as e:
            print(f"等待下载按钮超时或出错: {e}")
        page1.go_back(timeout=30000, wait_until="domcontentloaded")
        
        count += 1
        print(f"已处理第 {count} 篇文献")
        page1.wait_for_timeout(random.randint(1000, 3000))
        return True
    
    while True:
        if max_downloads > 0 and count >= max_downloads:
            print(f"已达到设定的最大下载数量 {max_downloads}")
            break
            
        page1.wait_for_timeout(3000)
        page1.wait_for_selector('a.app-card-open__link', state="attached")
        pdf_links = page1.locator('a.app-card-open__link').all()
        
        if not pdf_links:
            print("没有找到更多PDF链接")
            break
            
        for link in pdf_links:
            try:
                if max_downloads > 0 and count >= max_downloads:
                    break
                download_pdf(link)
            except Exception as e:
                print(f"下载时出现错误: {e}")
                continue
        
        if max_downloads > 0 and count >= max_downloads:
            break
            
        next_page_buttons = page1.locator("[data-test=\"next-page\"]").all()
        if not next_page_buttons:
            break
            
        try:
            next_page_buttons[0].click()
            page1.wait_for_timeout(3000)
            page1.reload
            page1.wait_for_timeout(3000)
        except Exception as e:
            print(f"翻页时出现错误: {e}")
            break

    print(f"总共下载了 {count} 篇文献")
    context.close()
    browser.close()

def main():
    print("请选择要使用的出版社：")
    print("1. ACS (美国化学学会)")
    print("2. Wiley")
    print("3. ScienceDirect")
    print("4. Springer")
    
    while True:
        try:
            choice = int(input("请输入选项编号（1-4）: "))
            if 1 <= choice <= 4:
                break
            print("❌ 请输入有效的选项编号（1-4）！")
        except ValueError:
            print("❌ 请输入有效的数字！")
    
    with sync_playwright() as playwright:
        if choice == 1:
            run_acs(playwright)
        elif choice == 2:
            run_wiley(playwright)
        elif choice == 3:
            run_sciencedirect(playwright)
        elif choice == 4:
            run_springer(playwright)

if __name__ == "__main__":
    main()
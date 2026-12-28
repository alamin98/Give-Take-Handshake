"""Clicks through every main flow in a phone-sized browser. Usage: flows.py [width] [url] [shots-folder]
Needs: pip install playwright, and Chrome. The web build must be served first (tests/serve.py)."""
import os, re, sys, traceback
from playwright.sync_api import sync_playwright

W = int(sys.argv[1]) if len(sys.argv) > 1 else 390
URL = (sys.argv[2] if len(sys.argv) > 2 else 'http://127.0.0.1:8099').rstrip('/')
SHOTS = sys.argv[3] if len(sys.argv) > 3 else None
errors, results, FLOWS = [], [], []
def flow(f): FLOWS.append(f); return f

class App:
    def __init__(self, page, name): self.p, self.name, self.n = page, name, 0
    def loc(self, text, exact=True):
        return self.p.get_by_text(text, exact=exact).locator('visible=true')
    def go(self, path): self.p.goto(URL + path); self.p.wait_for_timeout(900)
    def shot(self):
        # nothing may be wider than the phone, apart from sideways lists
        wide = self.p.evaluate("()=>document.scrollingElement.scrollWidth>innerWidth")
        if wide: errors.append(f'{self.name}: page wider than screen at {self.p.url}')
        if SHOTS: self.n += 1; self.p.screenshot(path=f'{SHOTS}/{self.name}-{self.n:02d}.png')
    def see(self, text, exact=False):
        self.loc(text, exact).last.wait_for(timeout=7000); self.p.wait_for_timeout(350); self.shot()
    def gone(self, text): self.p.wait_for_timeout(300); assert self.loc(text, False).count() == 0, f'still shows {text}'
    def tap(self, text, exact=True, first=False):
        l = self.loc(text, exact); l.last.wait_for(timeout=7000); (l.first if first else l.last).click(timeout=5000); self.p.wait_for_timeout(450)
    def label(self, text): l = self.p.get_by_label(text, exact=False).locator('visible=true'); l.last.wait_for(timeout=7000); l.last.click(); self.p.wait_for_timeout(400)
    def fill(self, ph, v): self.p.get_by_placeholder(ph).locator('visible=true').last.fill(v)
    def demo(self, *taps): self.go('/demo'); [self.tap(t) for t in taps]
    def role(self, r): self.demo({'guest': 'গেস্ট', 'receiver': 'গ্রহীতা (সাবিনা)', 'donor': 'দাতা (রহিম)'}[r]); self.p.wait_for_timeout(700)

@flow
def first_time_receiver(a):
    a.go('/'); a.see('দরকার নেই এমন জিনিস'); a.tap('জিনিস দেখি'); a.see('সব জিনিস')
    a.go('/item/p-novel'); a.tap('আমি নিতে চাই'); a.see('জিনিসটি চাইতে লগইন করুন')
    a.tap('আমার বয়স ১৮', False); a.tap('Google দিয়ে চালিয়ে যান'); a.see('অ্যাকাউন্ট বেছে নিন'); a.tap('তানজিলা ইসলাম')
    a.see('আপনার মোবাইল নম্বর দিন'); a.fill('০১৭XXXXXXXX', '০১৭১২৩৪৫৬৭৮'); a.tap('নম্বর ঠিক আছে')
    a.see('একবার আইডি যাচাই করুন'); a.tap('আইডির ছবি শুধু যাচাইয়ের', False); a.tap('ছবি তুলুন'); a.see('ছবিটা দেখে নিন'); a.tap('জমা দিন')
    a.see('যাচাই হয়ে গেছে!'); a.tap('অনুরোধ লিখুন'); a.see('অনুরোধ পাঠান')
    request(a)

def request(a):
    for t in ('আমার জন্য', 'শিক্ষার্থী', 'পড়াশোনা'):
        if a.loc(t).count(): a.tap(t)
    a.fill('যেমন: অনলাইন ক্লাস', 'স্কুলের পাঠাগারে কম বই, ছোটদের পড়াতে চাই')
    a.tap('দিনের মধ্যে নিজে গিয়ে', False); a.tap('অনুরোধ পাঠান'); a.see('অনুরোধ পাঠানো হয়েছে'); a.tap('আমার অনুরোধ দেখুন'); a.see('চলমান (', False)

@flow
def donor_ai_post(a):
    a.role('donor'); a.see('নতুন কিছু দিতে চান?'); a.label('বার্তাটি বন্ধ করুন'); a.gone('নতুন হাতে পৌঁছেছে'); a.tap('ছবি তুলে পোস্ট করুন'); a.see('জিনিসটির ছবি তুলুন'); a.tap('ছবি যোগ'); a.label('ডেমো ছবি table1'); a.label('ডেমো ছবি table2'); a.shot(); a.tap('২টি ছবি নিন')
    a.tap('AI দিয়ে বিবরণ লিখুন'); a.see('ছবি দেখে লিখছে'); a.see('ছবিতে বোঝা যায় না'); a.tap('আরও ছোট করুন'); a.p.wait_for_timeout(1200); a.tap('বলে লিখুন'); a.see('AI ছোট আর সহজ করেছে'); a.tap('আগের লেখাই রাখুন')
    a.tap('১-৩ বছর'); a.tap('সমস্যা নেই')
    a.shot(); a.tap('পরের ধাপ'); a.see('কোথা থেকে নিতে আসবে?'); a.tap('পোস্টটা দেখে নিন'); a.see('সব ঠিক আছে?')
    a.tap('আমি এর বদলে কোনো টাকা', False); a.tap('পোস্ট করুন'); a.see('পোস্ট চালু হয়েছে!'); a.tap('ফেসবুক গ্রুপে শেয়ার করুন'); a.p.wait_for_timeout(500); a.shot(); a.p.keyboard.press('Escape')
    a.go('/home'); a.see('আমার দান')

def choose(a, n='২'):
    a.role('donor'); a.tap('অনুরোধ দেখে বাছাই করুন'); a.see('AI সারাংশ'); a.see('একাধিক ল্যাপটপ থাকলে'); a.label(f'অনুরোধ {n}'); a.tap(f'অনুরোধ {n} কে বেছে নিন'); a.see('বেছে নেবেন?'); a.tap('হ্যাঁ, বেছে নিন'); a.see('AI মেসেজ লিখে রেখেছে')

@flow
def choose_give_receive(a):
    choose(a); a.tap('সময় বদলে পাঠান'); a.see('সময় ঠিক করার মেসেজ'); a.tap('সকাল ১০টা'); a.see('সকাল ১০টা', False); a.tap('SMS-এ পাঠান')
    a.role('receiver'); a.see('আপনি বাছাই হয়েছেন!'); a.tap('বিস্তারিত দেখুন'); a.see('নিতে পারব না')
    a.role('donor'); a.tap('দেখা করার কাজ'); a.tap('দিয়েছি'); a.see('দিয়েছেন?'); a.tap('হ্যাঁ, দিয়েছি'); a.see('দিয়েছেন বলে জানিয়েছেন')
    a.role('receiver'); a.see('হাতে পেয়েছেন?'); a.tap('জানান'); a.see('হ্যাঁ, পেয়েছি'); a.fill('নিজের ভাষায় এক লাইন', 'অনেক ধন্যবাদ ভাই'); a.tap('হ্যাঁ, পেয়েছি'); a.see('জিনিসটি আপনার হলো!')
    a.role('donor'); a.go('/given-status/p-laptop'); a.see('নতুন হাতে পৌঁছেছে!'); a.see('অনেক ধন্যবাদ ভাই'); a.see('৫টি জিনিস দিয়েছেন')
    a.role('receiver'); a.go('/item/p-hp'); a.see('থেকে অনুরোধ করা যাবে')  # same category within 3 months

@flow
def undo_given(a):
    choose(a); a.tap('দিয়েছি'); a.tap('হ্যাঁ, দিয়েছি'); a.see('ভুলে চেপেছি, ফেরান'); a.tap('ভুলে চেপেছি, ফেরান'); a.see('AI মেসেজ লিখে রেখেছে')

@flow
def auto_complete(a):
    choose(a); a.tap('দিয়েছি'); a.tap('হ্যাঁ, দিয়েছি'); a.see('দিয়েছেন বলে'); a.demo('৩ দিন'); a.go('/given-status/p-laptop'); a.see('দান সম্পন্ন হয়েছে')

@flow
def not_received(a):
    choose(a); a.tap('দিয়েছি'); a.tap('হ্যাঁ, দিয়েছি'); a.see('দিয়েছেন বলে'); a.role('receiver'); a.see('হাতে পেয়েছেন?'); a.tap('জানান'); a.tap('পাইনি'); a.see('জানিয়ে দিন'); a.tap('এখনো দেখা হয়নি'); a.tap('জানিয়ে দিন'); a.p.wait_for_timeout(900); a.shot()
    a.role('donor'); a.go('/given-status/p-laptop'); a.see('বলছেন পাননি')

@flow
def no_show(a):
    choose(a); assert a.loc('পর চাপা যাবে', False).count(); a.demo('৩ দিন'); a.go('/handover/p-laptop'); a.tap('আসেননি'); a.see('আসেননি?'); a.tap('হ্যাঁ, আসেননি'); a.see('অনুরোধ (৪)')
    a.role('receiver'); a.go('/requests'); a.shot(); a.tap('উত্তর দিন', False); a.see('উত্তর পাঠান'); a.tap('সময় বদলেছিলাম'); a.tap('উত্তর পাঠান'); a.see('আমার অনুরোধ')

@flow
def wrong_number(a):
    choose(a); a.tap('নম্বর ভুল?'); a.see('ফোনে পাচ্ছেন না?'); a.tap('তাকে জানান'); a.see('নম্বর মিলিয়ে নিতে বলা হয়েছে')
    a.role('receiver'); a.see('ফোনে পাচ্ছেন না'); a.tap('নম্বর দেখুন'); a.shot(); a.p.locator('input:visible').last.fill('01812345678'); a.tap('নতুন নম্বর পাঠান'); a.p.wait_for_timeout(800)
    a.role('donor'); a.go('/handover/p-laptop'); a.see('০১৮১২')

@flow
def receiver_declines(a):
    choose(a); a.role('receiver'); a.see('আপনি বাছাই হয়েছেন!'); a.tap('বিস্তারিত দেখুন'); a.tap('নিতে পারব না'); a.see('হ্যাঁ, নিতে পারব না'); a.tap('হ্যাঁ, নিতে পারব না'); a.p.wait_for_timeout(700); a.role('donor'); a.see('অনুরোধ দেখে বাছাই করুন')

@flow
def donor_cancels(a):
    choose(a); a.tap('দান বাতিল করুন'); a.tap('মত বদলেছি'); a.tap('হ্যাঁ, বাতিল করুন'); a.p.wait_for_timeout(800); a.shot(); a.role('receiver'); a.go('/requests'); a.shot()

def write_post(a, text, title='পড়ার ল্যাম্প'):
    a.go('/home'); a.tap('ছবি তুলে পোস্ট করুন'); a.tap('ছবি যোগ'); a.label('ডেমো ছবি table1'); a.tap('১টি ছবি নিন'); a.tap('নিজে লিখব'); a.fill('যেমন: ল্যাপটপ, Dell', title); a.tap('অন্যান্য'); a.tap('ভালো'); a.fill('কত দিন ব্যবহার', text); a.tap('পরের ধাপ'); a.tap('পোস্টটা দেখে নিন'); a.tap('আমি এর বদলে কোনো টাকা', False); a.tap('পোস্ট করুন')

@flow
def phone_in_text(a):
    a.role('donor'); write_post(a, 'এক বছর ব্যবহার করা। ফোন করুন ০১৭১২৩৪৫৬৭৮'); a.see('একটু বদলাতে হবে'); a.tap('ঠিক করুন'); a.see('নিজে লিখে ফেলুন'); a.fill('কত দিন ব্যবহার', 'এক বছর ব্যবহার করা, ভালো আছে।'); a.tap('পরের ধাপ'); a.tap('পোস্টটা দেখে নিন'); a.tap('আমি এর বদলে কোনো টাকা', False); a.tap('পোস্ট করুন'); a.see('পোস্ট চালু হয়েছে!')

@flow
def held_then_rejected(a):
    a.role('donor'); write_post(a, 'মেয়াদ আছে, খোলা হয়নি', 'ওষুধ'); a.see('পোস্টটি আমরা একবার দেখব'); a.demo('বাতিল'); a.go('/home'); a.tap('ওষুধ'); a.see('প্রকাশ করা গেল না'); a.tap('ভুল মনে হলে জানান'); a.see('পোস্টটি কেন ঠিক আছে?')

@flow
def ai_busy_and_offline(a):
    a.role('donor'); a.demo('ব্যস্ত'); a.go('/home'); a.tap('ছবি তুলে পোস্ট করুন'); a.tap('ছবি যোগ'); a.label('ডেমো ছবি books'); a.tap('১টি ছবি নিন'); a.tap('AI দিয়ে বিবরণ লিখুন'); a.see('AI এখন ব্যস্ত')
    a.demo('ইন্টারনেট নেই'); a.go('/home'); a.see('ইন্টারনেট'); a.demo('ইন্টারনেট নেই'); a.go('/home'); a.see('নতুন কিছু দিতে চান?')

@flow
def manage_posts(a):
    a.role('donor'); a.go('/my-post/p-hsc'); a.tap('কিছুদিন থামিয়ে রাখুন'); a.see('থামানো আছে'); a.tap('আবার চালু করুন'); a.see('চালু আছে'); a.tap('পোস্ট মুছে ফেলুন'); a.see('পোস্টটি মুছে ফেলবেন?'); a.tap('হ্যাঁ, মুছে ফেলুন'); a.p.wait_for_timeout(700); a.go('/home'); a.gone('HSC বই ও গাইড')
    a.go('/my-post/p-old'); a.see('কোনো অনুরোধ আসেনি'); a.tap('আবার চালু করুন'); a.see('চালু আছে')

@flow
def search_filter_block_report(a):
    a.role('receiver'); a.fill('কী খুঁজছেন', 'টেবিল'); a.see('পড়ার টেবিল'); a.fill('কী খুঁজছেন', 'সাইকেল'); a.see('এখন নেই'); a.tap('এলে জানান'); a.label('মুছুন'); a.label('ফিল্টার'); a.see('জিনিসের অবস্থা'); a.tap('নতুনের মতো'); a.shot(); a.tap('টি জিনিস দেখুন', False); a.see('গল্পের বই')
    a.go('/report?user=u-kamal&name=%E0%A6%95%E0%A6%BE%E0%A6%AE%E0%A6%BE%E0%A6%B2'); a.tap('টাকা চেয়েছেন'); a.tap('ব্লকও করুন', False); a.tap('রিপোর্ট পাঠান'); a.see('রিপোর্ট পেয়েছি'); a.tap('হোমে যান'); a.go('/home'); a.gone('শীতের কাপড়'); a.go('/blocked'); a.see('কামাল'); a.tap('ফেরান'); a.see('ব্লক করেননি')

@flow
def limits_and_withdraw(a):
    a.role('receiver'); a.go('/item/p-table'); a.tap('আমি নিতে চাই'); a.see('অনুরোধ পাঠান'); request(a); a.go('/item/p-table'); a.tap('অনুরোধ তুলে নিন'); a.p.wait_for_timeout(600); a.shot()

@flow
def id_outcomes(a):
    for r, t in (('ঝাপসা', 'ছবিটা পড়া যায়নি'), ('মেলেনি', 'আইডি মেলানো গেল না'), ('অপেক্ষায়', 'যাচাই চলছে')):
        a.role('donor'); a.demo(r); a.go('/id'); a.tap('আইডির ছবি শুধু যাচাইয়ের', False); a.tap('ছবি তুলুন'); a.tap('জমা দিন'); a.p.wait_for_timeout(2500); a.see(t)

@flow
def account(a):
    a.role('receiver'); a.demo('অ্যাকাউন্ট স্থগিত'); a.go('/home'); a.see('অ্যাকাউন্ট এখন স্থগিত'); a.demo('অ্যাকাউন্ট স্থগিত'); a.go('/profile'); a.tap('English'); a.see('শীঘ্রই আসছে'); a.tap('লগআউট'); a.p.wait_for_timeout(600); a.go('/requests'); a.see('লগইন করলে')
    a.role('receiver'); a.go('/delete-account'); a.tap('আমি বুঝেছি', False); a.tap('অ্যাকাউন্ট মুছে ফেলুন'); a.see('লগইন'); a.demo('সব ডেমো তথ্য আগের মতো করুন'); a.see('সব জিনিস')

@flow
def secret_menu_and_back(a):
    a.go('/profile'); box = a.p.get_by_label('প্রোফাইল শিরোনাম').locator('visible=true').first
    for _ in range(5): box.click(delay=10)
    a.see('ডেমো মেনু'); a.go('/home'); a.tap('HSC বই ও গাইড'); a.see('জিনিসের বিবরণ'); a.p.go_back(); a.see('সব জিনিস')

@flow
def switch_mode_asks_first(a):
    a.role('receiver'); a.go('/profile'); a.see('এখন আছেন'); a.label('দাতা হিসেবে'); a.see('আপনি গ্রহীতা থেকে দাতা হচ্ছেন'); a.tap('এখন না'); a.gone('দাতা হিসেবে যাবেন?')
    a.label('দাতা হিসেবে'); a.tap('হ্যাঁ, দাতা হিসেবে যাব'); a.see('প্রথম জিনিসটি দিন'); a.go('/home'); a.see('প্রথম জিনিসটি দিন')  # remembered after reopening
    a.label('অ্যাকাউন্ট মেনু'); a.see('আসা অনুরোধ'); a.tap('গ্রহীতা হিসেবে যান'); a.tap('হ্যাঁ, গ্রহীতা হিসেবে যাব'); a.see('সব জিনিস')

@flow
def area_on_map(a):
    a.go('/home'); a.label('মানচিত্রে বদলান'); a.see('আপনার এলাকা'); a.label('মানচিত্রে কাফরুল'); a.see('কাফরুল, ঢাকা')
    b = a.p.get_by_label('এলাকার মানচিত্র').bounding_box(); x, y = b['x'] + b['width'] / 2, b['y'] + 60
    a.p.mouse.move(x, y); a.p.mouse.down(); a.p.mouse.move(x + 60, y + 250, steps=8); a.p.mouse.up(); a.p.wait_for_timeout(300); a.shot(); a.gone('কাফরুল, ঢাকা')
    a.tap('মিরপুর ১'); a.tap('এই এলাকা বেছে নিন'); a.see('মিরপুর ১, ঢাকা'); a.go('/home'); a.see('মিরপুর ১, ঢাকা')

@flow
def home_messages_close(a):
    choose(a); a.role('receiver'); a.see('আপনি বাছাই হয়েছেন!'); a.tap('পরে দেখব'); a.gone('আপনি বাছাই হয়েছেন!'); a.go('/home'); a.see('সব জিনিস'); a.gone('আপনি বাছাই হয়েছেন!')
    a.demo('৫ দিন'); a.go('/home'); a.see('দিন বাকি'); a.see('নিতে আর'); a.label('বার্তাটি বন্ধ করুন'); a.gone('নিতে আর'); a.go('/requests'); a.see('বাছাই হয়েছেন')

with sync_playwright() as pw:
    webkit = os.environ.get('BROWSER') == 'webkit'  # the engine Safari uses
    b = pw.webkit.launch() if webkit else pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--disable-background-networking'])
    only = os.environ.get('ONLY')
    for f in FLOWS:
        if only and f.__name__ not in only.split(','): continue
        c = b.new_context(**{**pw.devices['iPhone 13'], 'viewport': {'width': W, 'height': 740}}) if webkit else b.new_context(viewport={'width': W, 'height': 740}, has_touch=True); page = c.new_page(); page.set_default_timeout(7000)
        page.on('pageerror', lambda e, n=f.__name__: errors.append(f'{n}: {str(e)[:200]}'))
        page.on('console', lambda m, n=f.__name__: errors.append(f'{n}: console {m.text[:200]}') if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        page.route('**/tile.openstreetmap.org/**', lambda r: r.fulfill(status=200, content_type='image/svg+xml', body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eef2ee" stroke="#d5dcd5"/></svg>'))  # be kind to the free map server
        try: f(App(page, f.__name__)); results.append((f.__name__, 'PASS'))
        except Exception as e:
            line = [l for l in traceback.extract_tb(e.__traceback__) if l.filename == __file__]
            results.append((f.__name__, f'FAIL {str(e).splitlines()[0][:120]} | {" ".join(re.findall(r"waiting for (.*)", str(e))[:1])[:140]} @ {page.url[len(URL):]}'))
            page.screenshot(path=f'/tmp/fail-{f.__name__}.png')
        print(*results[-1], flush=True); c.close()
    b.close()
if SHOTS: print('screens in', SHOTS)
print(f'{sum(r[1] == "PASS" for r in results)}/{len(results)} flows passed at {W}px'); [print('ERROR', e) for e in dict.fromkeys(errors)]
sys.exit(1 if errors or any(r[1] != 'PASS' for r in results) else 0)

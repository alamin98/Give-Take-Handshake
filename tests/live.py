"""Three people use the real app against the real server on this computer. Start server/test/dev-server.ts and serve dist-live first."""
import json, os, sys, urllib.request
from playwright.sync_api import sync_playwright
URL, API, SHOTS = 'http://127.0.0.1:8097', 'http://127.0.0.1:8787', sys.argv[1] if len(sys.argv) > 1 else None
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def post(path, text): return urllib.request.urlopen(urllib.request.Request(API + path, data=text.encode(), method='POST')).read().decode()
errors, count = [], 0
class Person:
    def __init__(s, b, name):
        s.name = name; s.c = b.new_context(viewport={'width': 390, 'height': 780}, has_touch=True); s.p = s.c.new_page(); s.p.set_default_timeout(9000)
        s.p.on('pageerror', lambda e: errors.append(f'{name}: {str(e)[:200]}')); s.p.on('console', lambda m: errors.append(f'{name}: {m.text[:200]}') if m.type == 'error' and 'Failed to load' not in m.text else None)
        s.go('/home'); s.p.evaluate(f"localStorage.setItem('fake-user','{name}')")
    def loc(s, t, exact=True): return s.p.get_by_text(t, exact=exact).locator('visible=true')
    def go(s, u): s.p.goto(URL + u); s.p.wait_for_timeout(900)
    def tap(s, t, exact=True): l = s.loc(t, exact); l.last.wait_for(); l.last.click(); s.p.wait_for_timeout(400)
    def see(s, t):
        global count
        s.loc(t, False).last.wait_for(); s.p.wait_for_timeout(300); count += 1
        if SHOTS: s.p.screenshot(path=f'{SHOTS}/{count:02d}-{s.name}.png')
    def fill(s, ph, v): s.p.get_by_placeholder(ph).locator('visible=true').last.fill(v)
    def choose_file(s, tap, f):
        with s.p.expect_file_chooser() as fc: s.tap(tap)
        fc.value.set_files(f); s.p.wait_for_timeout(800)
    def login(s, path, phone):
        s.go(path); s.tap('আমার বয়স ১৮', False); s.tap('Google দিয়ে চালিয়ে যান'); s.see('আপনার মোবাইল নম্বর দিন'); s.fill('০১৭XXXXXXXX', phone); s.tap('নম্বর ঠিক আছে')
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    d, r, boss = Person(b, 'Karim'), Person(b, 'Mitu'), Person(b, 'Boss')
    d.see('এখন নেই'); photo = f'{ROOT}/assets/photos/books.jpg'
    d.login('/login?intent=give', '০১৭১১১১১১১১'); d.see('জিনিসটির ছবি তুলুন'); d.tap('ছবি যোগ'); assert d.loc('ডেমো', False).count() == 0; d.choose_file('গ্যালারি', photo); d.tap('AI দিয়ে বিবরণ লিখুন'); d.see('AI এখন ব্যস্ত')
    d.fill('যেমন: ল্যাপটপ, Dell', 'গল্পের বই'); d.tap('বই'); d.tap('ভালো'); d.fill('কত দিন ব্যবহার', 'দশটা গল্পের বই, সব পাতা আছে।'); d.tap('পরের ধাপ'); d.tap('পোস্টটা দেখে নিন'); d.tap('আমি এর বদলে কোনো টাকা', False); d.tap('পোস্ট করুন'); d.see('পোস্টটি আমরা একবার দেখব')
    sizes = json.loads(urllib.request.urlopen(API + '/test/files').read()); assert len(sizes) == 2 and all(0 < n < 400_000 for _, n in sizes), sizes
    boss.login('/login?intent=give', '০১৭৩৩৩৩৩৩৩৩'); boss.see('জিনিসটির ছবি তুলুন'); post('/test/sql', "update users set role = 'admin' where name = 'Boss'"); boss.go('/profile'); boss.tap('রিভিউ করুন'); boss.tap('পোস্ট (১)'); boss.see('AI নিশ্চিত নয়'); boss.tap('প্রকাশ করুন'); boss.see('কোনো কাজ বাকি নেই')
    r.go('/home'); r.see('গল্পের বই'); r.tap('গল্পের বই'); r.tap('আমি নিতে চাই'); r.see('জিনিসটি চাইতে লগইন করুন'); r.tap('আমার বয়স ১৮', False); r.tap('Google দিয়ে চালিয়ে যান'); r.fill('০১৭XXXXXXXX', '০১৭২২২২২২২২'); r.tap('নম্বর ঠিক আছে')
    r.see('একবার আইডি যাচাই করুন'); r.tap('আইডির ছবি শুধু যাচাইয়ের', False); r.choose_file('গ্যালারি থেকে দিন', photo); r.see('পাঠানোর আগে মিলিয়ে নিন'); r.tap('জমা দিন'); r.see('যাচাই চলছে')
    boss.go('/admin'); boss.see('মিলেছে, অনুমোদন দিন'); boss.fill('কার্ডের নম্বর', '১২৩৪৫৬৭৮৯০'); boss.tap('মিলেছে, অনুমোদন দিন'); boss.see('কোনো কাজ বাকি নেই'); assert not [k for k, _ in json.loads(urllib.request.urlopen(API + '/test/files').read()) if k.startswith('ids/')]
    r.go('/notifications'); r.see('আইডি যাচাই হয়েছে'); r.go('/home'); r.tap('গল্পের বই'); r.tap('আমি নিতে চাই'); r.see('অনুরোধ পাঠান'); r.tap('আমার জন্য'); r.tap('শিক্ষার্থী'); r.tap('পড়াশোনা'); r.fill('যেমন: অনলাইন ক্লাস', 'ছোট ভাইকে পড়াতে চাই'); r.tap('দিনের মধ্যে নিজে গিয়ে', False); r.tap('অনুরোধ পাঠান'); r.see('অনুরোধ পাঠানো হয়েছে')
    post_id = json.loads(post('/test/sql', 'select id from posts'))[0]['id']; d.go(f'/choose/{post_id}'); d.see('ছোট ভাইকে পড়াতে চাই'); assert d.loc('Mitu', False).count() == 0; post('/test/sql', "update posts set select_opens_at = now() - interval '1 minute'"); d.go(f'/choose/{post_id}')
    d.p.get_by_label('অনুরোধ ১').locator('visible=true').last.click(); d.tap('অনুরোধ ১ কে বেছে নিন'); d.tap('হ্যাঁ, বেছে নিন'); d.see('০১৭২২-২২২২২২'); r.go('/home'); r.see('আপনি বাছাই হয়েছেন!'); r.tap('বিস্তারিত দেখুন'); r.see('০১৭১১-১১১১১১')
    d.tap('দিয়েছি'); d.tap('হ্যাঁ, দিয়েছি'); d.see('দিয়েছেন বলে জানিয়েছেন'); r.go('/home'); r.see('হাতে পেয়েছেন?'); r.tap('জানান'); r.tap('হ্যাঁ, পেয়েছি'); r.see('জিনিসটি আপনার হলো!'); d.go(f'/given-status/{post_id}'); d.see('নতুন হাতে পৌঁছেছে!')
    r.go('/delete-account'); r.tap('আমি বুঝেছি', False); r.tap('অ্যাকাউন্ট মুছে ফেলুন'); r.see('লগইন'); assert json.loads(post('/test/sql', "select count(*)::int n from users where phone = '01722222222'"))[0]['n'] == 0
    b.close()
print('live flow passed,', count, 'screens checked'); [print('ERROR', e) for e in dict.fromkeys(errors)]; sys.exit(1 if errors else 0)

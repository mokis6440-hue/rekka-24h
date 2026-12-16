import os,sys
p='verify_v723_quick.py'; s=open(p).read()
s=s.replace('''    tap("talk"); pg.wait_for_timeout(2600); dump("23_tap3")''','''    pg.click("#rkmv-one"); pg.wait_for_timeout(1400); dump("23_tap3_btn")
    try:
        pg.locator("#rkmv-t2 .rkmv-pickb").first.click(); pg.wait_for_timeout(2600); dump("24_tap3_pick")
    except Exception as e:
        print("pick fail", str(e)[:160])
    pg.click("#rkmv-grid"); pg.wait_for_timeout(1200); dump("25_grid")''')
open(p,'w').write(s)

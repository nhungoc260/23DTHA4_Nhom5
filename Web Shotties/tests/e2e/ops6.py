"""E2E đợt 3: các mục trang chủ, đăng ký nhận tin, tab và màn hình vé, PWA và máy quét của Staff. Chạy sau smoke.py trên database sạch (cần sự kiện 'Sự kiện thử nghiệm' và TT_HUE). Cần psql, PGPASSWORD, Pillow."""
import os, subprocess, base64, io, tempfile, re
from PIL import Image
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:150] if i else ""))
def sql(q): return subprocess.run(["psql","-h","localhost","-U","app","shotties_test","-Atq","-c",q],capture_output=True,text=True,env=os.environ).stdout.strip()
def y4m(png,path):
    qr=Image.open(io.BytesIO(png)).convert("RGB").resize((400,400),Image.NEAREST); im=Image.new("RGB",(640,480),"white"); im.paste(qr,(120,40))
    y,cb,cr=im.convert("YCbCr").split(); frame=y.tobytes()+cb.resize((320,240)).tobytes()+cr.resize((320,240)).tobytes()
    with open(path,"wb") as f: f.write(b"YUV4MPEG2 W640 H480 F10:1 Ip A1:1 C420jpeg\n"); [f.write(b"FRAME\n"+frame) for _ in range(20)]
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    def ctx(t=None,w=1440,h=900):
        c=br.new_context(viewport={"width":w,"height":h}); c.on("page",lambda pg: pg.on("pageerror",lambda e: errs.append(str(e))))
        if t: c.add_cookies([{"name":"shotties_session","value":t,"url":B}])
        return c
    cs={k:ctx(os.environ["TOK_"+k]) for k in ("ADMIN","ORG","CUST","STAFF")}; A,O,C,S=[cs[k].request for k in ("ADMIN","ORG","CUST","STAFF")]; anon=br.new_context().request
    def open_(c,path,wait=1500): pg=c.new_page(); pg.goto(B+path,wait_until="load"); pg.wait_for_timeout(wait); return pg
    def nooverflow(c,path,name):
        pg=open_(c,path); sw=pg.evaluate("document.documentElement.scrollWidth"); ck(f"mobile 390px {name} không tràn ngang",sw<=390,sw); pg.screenshot(path=f"/tmp/w3_{name}_m.png",full_page=True); pg.close()
    # ---------- trang chủ
    pg=open_(br.new_context(viewport={"width":1440,"height":900}),"/"); body=pg.inner_text("body")
    ck("trang chủ có mục thể loại, Vì sao chọn, đăng ký nhận tin",all(x in body for x in ("Khám phá theo thể loại","Vì sao chọn SHOTTIES","Đăng ký nhận tin")))
    ck("chưa có nghệ sĩ: ẩn mục Nghệ sĩ nổi bật",pg.get_by_role("region",name="Nghệ sĩ nổi bật").count()==0)
    ck("đủ 8 thể loại, liên kết sang bộ lọc",pg.locator("a[href^='/events?genre=']").count()==8)
    A.post(B+"/api/admin/artists",data={"name":"Ban Nhạc Thử","genre":"Indie","bio":"Nghệ sĩ dùng cho kiểm thử tự động."})
    A.post(B+"/api/admin/artists",data={"name":"Chưa Có Lịch","genre":"Pop","bio":"Nghệ sĩ chưa gắn sự kiện nào."})
    art=sql("select id from \"Artist\" where name='Ban Nhạc Thử'"); neon=sql("select id from \"Event\" where slug='neon-nights-hcm'"); A.post(B+"/api/admin/artists/link",data={"eventId":neon,"artistId":art})
    sql(f"update \"Event\" set \"genreId\"=(select id from \"Genre\" where name='Indie') where id='{neon}'")
    pg.reload(wait_until="load"); sec=pg.get_by_role("region",name="Nghệ sĩ nổi bật")
    try: sec.wait_for(timeout=10000)  # trang tải dần: đợi nội dung được hiện ra rồi mới kiểm tra
    except Exception: pass
    ck("nghệ sĩ có sự kiện sắp diễn ra thì hiện, nghệ sĩ chưa có lịch thì không",sec.count()==1 and "Ban Nhạc Thử" in sec.inner_text() and "Chưa Có Lịch" not in sec.inner_text())
    g=pg.locator("a[href^='/events?genre=']").first; ck("thể loại có sự kiện đứng đầu và đếm đúng","Indie" in g.inner_text() and "1 sự kiện" in g.inner_text(),g.inner_text())
    pg.screenshot(path="/tmp/w3_home_d.png",full_page=True)
    g.click(); pg.wait_for_url("**/events?genre=*"); pg.wait_for_timeout(1200); ck("bấm thể loại ra đúng sự kiện đã lọc",pg.locator("a[href^='/events/']").count()==1)
    # ---------- nhận tin
    N=B+"/api/newsletter"; ck("thiếu đồng ý bị từ chối",anon.post(N,data={"email":"a@test.local","consent":False}).status==400 and sql("select count(*) from \"NewsletterSubscriber\"")=="0")
    pg=open_(br.new_context(),"/"); f=pg.get_by_role("region",name="Đăng ký nhận tin"); btn=f.get_by_role("button",name="Đăng ký nhận tin")
    ck("chưa tích đồng ý: nút đăng ký bị khóa",btn.is_disabled()); f.get_by_label("Email nhận tin").fill("Fan@Test.local"); f.get_by_role("checkbox").check(); btn.click(); f.get_by_role("status").wait_for()
    ck("đăng ký từ giao diện được lưu (email chữ thường)",sql("select email from \"NewsletterSubscriber\"")=="fan@test.local")
    d=anon.post(N,data={"email":"fan@test.local","consent":True}).json(); ck("đăng ký trùng trả cùng thông báo, không tạo thêm",d.get("message")=="Đã ghi nhận đăng ký nhận tin." and sql("select count(*) from \"NewsletterSubscriber\"")=="1")
    ck("khách không xem được danh sách (403), chưa đăng nhập 401",C.get(B+"/api/admin/newsletter").status==403 and anon.get(B+"/api/admin/newsletter?format=csv").status==401)
    tok=sql("select token from \"NewsletterSubscriber\""); body=A.get(B+"/api/admin/newsletter?format=csv").text(); ck("Admin xuất CSV có liên kết hủy",("fan@test.local" in body) and (B+"/unsubscribe?token="+tok) in body)
    pg=open_(br.new_context(),"/unsubscribe?token="+tok); ck("chỉ mở liên kết (GET) chưa hủy",sql("select count(*) from \"NewsletterSubscriber\" where \"unsubscribedAt\" is null")=="1")
    pg.get_by_role("button",name="Xác nhận hủy đăng ký").click(); pg.get_by_role("status").wait_for(); ck("bấm xác nhận thì hủy",sql("select count(*) from \"NewsletterSubscriber\" where \"unsubscribedAt\" is null")=="0")
    ck("CSV không còn người đã hủy","fan@test.local" not in A.get(B+"/api/admin/newsletter?format=csv").text())
    ck("token sai -> 404",anon.post(N+"/unsubscribe",data={"token":"0"*48}).status==404)
    pg=open_(cs["ADMIN"],"/admin/newsletter"); ck("trang Admin nhận tin hiện danh sách",pg.get_by_text("fan@test.local").count()==1 and pg.get_by_text("Đã hủy").count()>=1)
    codes=[anon.post(N,data={"email":f"x{i}@test.local","consent":True}).status for i in range(8)]; ck("đăng ký nhận tin có giới hạn tần suất",429 in codes,codes)
    # ---------- vé của khách (smoke.py để lại 1 vé neon đã check-in)
    def buy(qty=1):
        code=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":os.environ["TT_HUE"],"quantity":qty}).json()["code"]; C.post(B+"/api/payments/demo",data={"code":code,"outcome":"success"})
    buy(2); ts=C.get(B+"/api/tickets").json(); up=[t for t in ts if t["group"]=="upcoming"]; used=[t for t in ts if t["group"]=="past"]
    ck("API phân nhóm đúng: 2 vé sắp diễn ra, 1 vé đã dùng",len(up)==2 and len(used)==1,[t["group"] for t in ts])
    ck("chỉ vé còn dùng được mới trả QR",all(t["qr"] for t in up) and used[0]["qr"] is None)
    code=up[0]["code"]; API=B+"/api/tickets/"+code
    ck("chủ vé xem được chi tiết",C.get(API).status==200 and C.get(API).json()["qr"].startswith("data:image/png"))
    ck("người khác 404 (kể cả Admin), chưa đăng nhập 401",O.get(API).status==404 and A.get(API).status==404 and anon.get(API).status==401)
    mob=ctx(os.environ["TOK_CUST"],390,844); pg=open_(mob,"/tickets")
    tabs=pg.get_by_role("tab"); ck("có 3 tab kèm số lượng",tabs.count()==3 and "(2)" in tabs.nth(0).inner_text() and "(1)" in tabs.nth(1).inner_text() and "(0)" in tabs.nth(2).inner_text(),tabs.all_inner_texts())
    ck("mặc định mở tab Sắp diễn ra",tabs.nth(0).get_attribute("aria-selected")=="true" and pg.get_by_text("Mở vé để vào cổng").count()==2); pg.screenshot(path="/tmp/w3_tickets_m.png",full_page=True)
    tabs.nth(1).click(); ck("tab đã dùng hiện vé đã check-in",pg.get_by_role("tabpanel").inner_text().count("Đã check-in")==1)
    tabs.nth(2).click(); ck("tab trống có thông báo",pg.get_by_text("Không có vé trong mục này").count()==1)
    tabs.nth(0).click(); pg.get_by_text("Mở vé để vào cổng").first.click(); pg.wait_for_url("**/tickets/TK*"); code=pg.url.split("/tickets/")[1]; img=pg.get_by_role("img",name="QR vé "+code); img.wait_for()
    box=img.bounding_box(); ck("QR lớn trên điện thoại (>= 300px, vuông, nằm trong màn hình đầu)",box["width"]>=300 and abs(box["width"]-box["height"])<2 and box["y"]+box["height"]<=844,box)
    ck("màn hình vé không bị nút chat che",pg.get_by_role("button",name=re.compile("Chat")).count()==0)
    ck("chuyển giữa 2 vé cùng sự kiện",pg.get_by_text(re.compile(r"Vé [12]/2")).count()==1); pg.screenshot(path="/tmp/w3_ticket_m.png",full_page=True)
    sw=pg.evaluate("document.documentElement.scrollWidth"); ck("mobile 390px màn hình vé không tràn ngang",sw<=390,sw)
    mob.set_offline(True); pg.wait_for_timeout(6500); ck("mất mạng: giữ nguyên QR và báo chưa cập nhật",img.is_visible() and pg.get_by_text("Đang mất kết nối").count()==1); mob.set_offline(False)
    S2=A.post(B+"/api/staff/checkin",data={"code":code}).json(); pg.get_by_role("img",name="QR vé "+code).wait_for(state="detached",timeout=15000)
    ck("quét xong, màn hình vé đang mở tự chuyển sang Đã check-in",S2.get("ok") is True and "Đã check-in" in pg.inner_text("main"))
    other=[t for t in up if t["code"]!=code][0]["code"]; sql(f"update \"Ticket\" set status='CANCELLED' where code='{other}'")
    t=C.get(B+"/api/tickets/"+other).json(); ck("vé đã hủy: không trả QR, thuộc nhóm đã hủy",t["qr"] is None and t["group"]=="void")
    pg=open_(mob,"/tickets#void"); ck("mở thẳng tab bằng liên kết #void",pg.get_by_role("tab").nth(2).get_attribute("aria-selected")=="true" and pg.get_by_text(other).count()==1)
    # ---------- đăng nhập quay lại đúng trang
    anon.post(B+"/api/auth/register",data={"name":"Người Quét","email":"quet@test.local","password":"matkhau123"})
    for nxt,want in (("/staff",B+"/staff"),("//evil.example",B+"/")):
        c=br.new_context(); pg=open_(c,"/login?next="+nxt); pg.get_by_label("Email").fill("quet@test.local"); pg.get_by_label("Mật khẩu").fill("matkhau123"); pg.get_by_role("button",name="Đăng nhập",exact=True).click(); pg.wait_for_timeout(2500); ck(f"đăng nhập với next={nxt} về {want}",pg.url==want,pg.url); c.close()
    # ---------- PWA
    pg=open_(br.new_context(),"/"); ck("trang chủ không gắn manifest Check-in",pg.locator("link[rel=manifest]").count()==0)
    pg=open_(br.new_context(),"/staff"); ck("/staff khi chưa đăng nhập có liên kết đăng nhập quay lại",pg.locator("a[href='/login?next=/staff']").count()==1)
    st=ctx(os.environ["TOK_STAFF"],390,844); pg=open_(st,"/staff",2500)
    href=pg.locator("link[rel=manifest]").get_attribute("href"); m=anon.get(B+href).json(); ck("manifest: mở /staff dạng app riêng",m["start_url"]=="/staff" and m["display"]=="standalone")
    for i in m["icons"]:
        r=anon.get(B+i["src"]); im=Image.open(io.BytesIO(r.body())); ck("icon "+i["src"]+" đúng kích thước",r.status==200 and f"{im.width}x{im.height}"==i["sizes"])
    ck("có apple-touch-icon",pg.locator("link[rel=apple-touch-icon]").count()==1)
    scope=pg.evaluate("navigator.serviceWorker.ready.then(r=>r.scope)"); ck("service worker chỉ phủ /staff",scope==B+"/staff",scope)
    cdp=st.new_cdp_session(pg); e=cdp.send("Page.getInstallabilityErrors")["installabilityErrors"]; ck("Chromium không báo lỗi khả năng cài đặt",[x for x in e if x["errorId"]!="in-incognito"]==[],e)
    pg.reload(wait_until="load"); pg.wait_for_timeout(1000)
    cached=pg.evaluate("caches.keys().then(async ks=>(await Promise.all(ks.map(async k=>(await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat())")
    ck("bộ nhớ đệm chỉ có trang báo mất mạng",cached==["/staff-offline.html"],cached)
    st.set_offline(True); pg.wait_for_timeout(500); ck("mất mạng: hiện cảnh báo",pg.get_by_text("Mất kết nối mạng: chưa thể check-in.").count()==1)
    pg.get_by_label("Mã vé").fill("TKBATKY123"); pg.get_by_role("button",name="Kiểm tra").click(); pg.get_by_role("status").wait_for(); t=pg.get_by_role("status").inner_text()
    ck("mất mạng: check-in báo Chưa xác nhận, không báo hợp lệ","Chưa xác nhận" in t and "Vé hợp lệ" not in t,t.replace("\n"," ")); pg.screenshot(path="/tmp/w3_staff_offline_m.png",full_page=True); st.set_offline(False)
    nooverflow(st,"/staff","staff"); nooverflow(mob,"/tickets","tickets"); nooverflow(br.new_context(viewport={"width":390,"height":844}),"/","home"); nooverflow(br.new_context(viewport={"width":390,"height":844}),"/unsubscribe?token="+tok,"unsubscribe")
    ad=ctx(os.environ["TOK_ADMIN"],390,844); nooverflow(ad,"/admin/newsletter","admin_newsletter")
    # ---------- máy quét: một mã đứng yên trước camera chỉ được gửi một lần
    buy(1); tk=[t for t in C.get(B+"/api/tickets").json() if t["group"]=="upcoming"][0]; tmp=os.path.join(tempfile.gettempdir(),"qr3.y4m"); y4m(base64.b64decode(tk["qr"].split(",")[1]),tmp)
    ev=sql("select id from \"Event\" where title='Sự kiện thử nghiệm'"); A.post(B+"/api/admin/assign",data={"email":"staff@test.local","eventId":ev})
    b2=p.chromium.launch(args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream","--use-file-for-fake-video-capture="+tmp]); c=b2.new_context(viewport={"width":390,"height":844}); c.grant_permissions(["camera"],origin=B); c.add_cookies([{"name":"shotties_session","value":os.environ["TOK_STAFF"],"url":B}])
    sp=c.new_page(); sp.on("pageerror",lambda e: errs.append(str(e))); sp.add_init_script("Object.defineProperty(window,'BarcodeDetector',{value:undefined,configurable:true})"); sp.goto(B+"/staff",wait_until="load"); sp.wait_for_timeout(1500)
    sp.get_by_role("button",name="Quét QR bằng camera").click(); sp.get_by_role("status").wait_for(timeout=20000); sp.wait_for_timeout(9000)
    t=sp.get_by_role("status").inner_text(); n=sql(f"select count(*) from \"CheckIn\" c join \"Ticket\" t on t.id=c.\"ticketId\" where t.code='{tk['code']}'")
    ck("sau 9 giây giữ nguyên mã: vẫn xanh Vé hợp lệ","Vé hợp lệ" in t,t.replace("\n"," ")); ck("chỉ ghi đúng 1 lượt quét",n=="1",n); sp.screenshot(path="/tmp/w3_scan_m.png")
    sp.get_by_role("button",name="Dừng quét").click(); sp.get_by_role("button",name="Quét QR bằng camera").click(); sp.wait_for_function("document.body.innerText.includes('Từ chối')",timeout=20000)
    ck("quét lại sau khi dừng: báo vé đã được sử dụng","Vé đã được sử dụng" in sp.inner_text("body"))
    b2.close()
    ck("không có lỗi JS",errs==[],errs); br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
